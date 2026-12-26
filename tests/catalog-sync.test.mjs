import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, catalogHash, makeDelta, applyDelta, byteLength, readSyncResponse, SYNC_LIMIT } from '../lib/catalog-sync.js';
const fixture=()=>({sections:[
  {id:'s1',title:'One',prompts:[{id:'same',content:'A',images:[],tags:[]},{id:'b',content:'B',images:[],tags:[]}]},
  {id:'s2',title:'Two',prompts:[{id:'same',content:'different section',images:[],tags:[]}]}
],commonTags:['tag'],siteNotes:'note'});
test('delta preserves cross-section duplicate IDs and supports moves, inserts, deletes, ordering and metadata',async()=>{
  const base=fixture(), next=structuredClone(base);
  next.sections[0].prompts[0].content='edited';
  const move=next.sections[0].prompts.pop();
  next.sections[1].prompts.unshift(move);
  next.sections.push({id:'s3',title:'Three',prompts:[{id:'new',content:'new',images:[],tags:[]}]});
  next.sections.reverse();next.siteNotes='changed';next.commonTags.push('more');
  const delta=await makeDelta(base,next);
  assert.deepEqual(applyDelta(base,delta),catalog(next));
  assert.equal(await catalogHash(applyDelta(base,delta)),delta.targetHash);
  assert.notEqual(delta.baseHash,delta.targetHash);
});
test('ordinary edit on catalog larger than Vercel request limit produces tiny delta',async()=>{
  const base=fixture();base.sections[0].prompts.push(...Array.from({length:1000},(_,i)=>({id:'large-'+i,content:'A'.repeat(6000),images:[],tags:[]})));
  assert.ok(byteLength(JSON.stringify(base))>4_500_000);
  const next=structuredClone(base);next.sections[0].prompts[1].content='new B';
  const delta=await makeDelta(base,next);
  assert.ok(byteLength(JSON.stringify(delta))<1000);
  assert.equal(await catalogHash(applyDelta(base,delta)),await catalogHash(next));
});
test('stale revision differs; client must export and reconcile rather than overwrite',async()=>{
  const base=fixture(), remote=structuredClone(base), local=structuredClone(base);
  remote.sections[1].prompts[0].content='remote';
  local.sections[0].prompts[0].content='local';
  const delta=await makeDelta(base,local);
  assert.notEqual(await catalogHash(remote),delta.baseHash);
});
test('invalid ordering and duplicate within one section rejected',async()=>{
  const base=fixture(), target=structuredClone(base);
  target.sections[0].prompts.reverse();
  const delta=await makeDelta(base,target);delta.edits[0].order=['b','b'];
  assert.throws(()=>applyDelta(base,delta));
  base.sections[0].prompts.push(base.sections[0].prompts[0]);assert.throws(()=>catalog(base));
});
test('response parser reports non-JSON 413 without syntax exception',async()=>{
  await assert.rejects(readSyncResponse({status:413,ok:false,text:async()=> 'Request Entity Too Large'}),/413/);
  assert.deepEqual(await readSyncResponse({status:200,ok:true,text:async()=>JSON.stringify({success:true,hash:'fixture'})}),{success:true,hash:'fixture'});
});
