import { normalizePromptData } from '../src/utils/promptData.js';

export const SYNC_PROTOCOL = 1;
export const SYNC_LIMIT = 3_800_000; // Conservative margin under the platform's 4.5 MB limit.
const enc = new TextEncoder();
const own = (x, k) => Object.prototype.hasOwnProperty.call(x, k);
const clone = x => JSON.parse(JSON.stringify(x));
const canonical = x => Array.isArray(x) ? '[' + x.map(canonical).join(',') + ']' :
  x !== null && typeof x === 'object' ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canonical(x[k])).join(',') + '}' : JSON.stringify(x);
const same = (a,b) => canonical(a) === canonical(b);
export const byteLength = text => enc.encode(text).length;
export const validHash = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const id = v => typeof v === 'string' && v.length > 0 && v.length <= 512;
const assert = (ok, message = 'Invalid catalog or delta') => { if (!ok) throw new Error(message); };
function unique(items, label) {
  const map = new Map();
  for (const item of items) {
    assert(item && id(item.id) && !map.has(item.id), 'Invalid or duplicate ' + label + ' ID');
    map.set(item.id, item);
  }
  return map;
}
const meta = ({prompts, ...rest}) => rest;
export function catalog(data) {
  assert(data && Array.isArray(data.sections) && Array.isArray(data.commonTags) && typeof data.siteNotes === 'string');
  const result = clone({ sections: normalizePromptData(data.sections), commonTags: data.commonTags, siteNotes: data.siteNotes });
  unique(result.sections, 'section');
  for (const s of result.sections) { assert(Array.isArray(s.prompts)); unique(s.prompts, 'prompt within section'); }
  return result;
}
export async function catalogHash(data) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', enc.encode(canonical(catalog(data))));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2,'0')).join('');
}
function sectionOrder(sections) { return sections.map(s => s.id); }
function promptOrder(prompts) { return prompts.map(p => p.id); }
export async function makeDelta(baseData, targetData) {
  const base = catalog(baseData), target = catalog(targetData);
  const old = unique(base.sections, 'section'), next = unique(target.sections, 'section');
  const edits = [];
  for (const [id, s] of old) if (!next.has(id)) edits.push({id, deleteSection: true});
  for (const [id,s] of next) {
    const prev = old.get(id), a = unique(prev?.prompts || [],'prompt'), b = unique(s.prompts,'prompt');
    const change = {id};
    if (!prev || !same(meta(prev), meta(s))) change.meta = meta(s);
    const remove = [...a.keys()].filter(k => !b.has(k));
    const upsert = [...b.values()].filter(p => !a.has(p.id) || !same(a.get(p.id),p));
    if (remove.length) change.remove = remove;
    if (upsert.length) change.upsert = upsert;
    if (!prev || !same(promptOrder(prev.prompts), promptOrder(s.prompts))) change.order = promptOrder(s.prompts);
    if (Object.keys(change).length > 1) edits.push(change);
  }
  const delta = {protocol:SYNC_PROTOCOL, baseHash:await catalogHash(base), targetHash:await catalogHash(target), edits};
  if (!same(sectionOrder(base.sections),sectionOrder(target.sections))) delta.sectionOrder = sectionOrder(target.sections);
  if (!same(base.commonTags,target.commonTags)) delta.commonTags = target.commonTags;
  if (!same(base.siteNotes,target.siteNotes)) delta.siteNotes = target.siteNotes;
  return delta;
}
function reordered(map, order, label) {
  assert(Array.isArray(order) && order.length === map.size && new Set(order).size === order.length && order.every(k => map.has(k)), 'Invalid ' + label + ' order');
  return order.map(k => map.get(k));
}
export function applyDelta(baseData, delta) {
  const base = catalog(baseData);
  assert(delta?.protocol === SYNC_PROTOCOL && validHash(delta.baseHash) && validHash(delta.targetHash) && Array.isArray(delta.edits));
  const sections = unique(base.sections,'section'), seen = new Set();
  for (const e of delta.edits) {
    assert(e && id(e.id) && !seen.has(e.id)); seen.add(e.id);
    const original = sections.get(e.id);
    if (e.deleteSection === true) { assert(original && Object.keys(e).length===2); sections.delete(e.id); continue; }
    const metadata = own(e,'meta') ? e.meta : original && meta(original);
    assert(metadata && typeof metadata === 'object' && metadata.id === e.id && !own(metadata,'prompts'));
    const prompts = unique(original?.prompts || [],'prompt');
    if (own(e,'remove')) { assert(Array.isArray(e.remove) && new Set(e.remove).size===e.remove.length); for (const k of e.remove) assert(prompts.delete(k),'Missing deleted prompt'); }
    if (own(e,'upsert')) { assert(Array.isArray(e.upsert)); const values=unique(e.upsert,'upsert');for (const [k,p] of values) prompts.set(k,p); }
    const ordered = own(e,'order') ? reordered(prompts,e.order,'prompt') : [...prompts.values()];
    sections.set(e.id,{...metadata,prompts:ordered});
  }
  return catalog({
    sections: own(delta,'sectionOrder') ? reordered(sections,delta.sectionOrder,'section') : [...sections.values()],
    commonTags: own(delta,'commonTags') ? delta.commonTags : base.commonTags,
    siteNotes: own(delta,'siteNotes') ? delta.siteNotes : base.siteNotes
  });
}
export async function readSyncResponse(response) {
  const raw=await response.text();
  let data; try { data=JSON.parse(raw); } catch { throw new Error(response.status===413 ? '\u540c\u6b65\u6539\u52a8\u592a\u5927\uff08HTTP 413\uff09\uff0c\u8349\u7a3f\u4fdd\u7559\u5728\u672c\u5730' : 'HTTP '+response.status+' returned a non-JSON response'); }
  if (!response.ok || !data?.success) throw new Error(data?.error || 'HTTP '+response.status);
  return data;
}
