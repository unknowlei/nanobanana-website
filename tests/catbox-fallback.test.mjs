import assert from 'node:assert/strict';
import { test } from 'node:test';
import handler from '../api/catbox.js';

const names = {
  'api.github.com':'github',
  'freeimage.host':'freeimage',
  'firebasestorage.googleapis.com':'firebase',
  'catbox.moe':'catbox',
};
const response = (data, ok = true) => ({ ok, status:ok ? 200 : 503, json:async () => data, text:async () => String(data) });

async function run({ key, github, responses }) {
  const old = Object.fromEntries(['FREEIMAGE_API_KEY','GITHUB_TOKEN'].map(k => [k,process.env[k]]));
  const nativeFetch = globalThis.fetch, calls = [];
  const assign = (k,v) => v === undefined ? delete process.env[k] : (process.env[k] = v);
  assign('FREEIMAGE_API_KEY',key); assign('GITHUB_TOKEN',github);
  globalThis.fetch = async (url,options) => {
    const provider = names[new URL(url).hostname];
    calls.push({provider,key:provider === 'freeimage' ? new URLSearchParams(options.body).get('key') : undefined});
    assert.ok(Object.hasOwn(responses,provider),'unexpected upload attempt');
    return responses[provider];
  };
  const res = { statusCode:200, value:undefined, setHeader(){}, status(n){this.statusCode=n;return this;}, json(value){this.value=value;return this;} };
  try { await handler({method:'POST',body:{image:'data:image/png;base64,c3ludGhldGlj'}},res); }
  finally { globalThis.fetch = nativeFetch; for(const [k,v] of Object.entries(old)) assign(k,v); }
  return { calls, statusCode:res.statusCode, value:res.value };
}

test('Freeimage is only used with its configured server-side key', async t => {
  await t.test('unset skips Freeimage and uses Firebase', async () => {
    const r = await run({responses:{firebase:response({name:'mock.png'})}});
    assert.deepEqual(r.calls.map(c=>c.provider),['firebase']); assert.equal(r.value.provider,'firebase');
  });
  await t.test('blank value skips Freeimage and leaves the Catbox fallback available', async () => {
    const r = await run({key:'  ',responses:{firebase:response({},false),catbox:response('https://example.invalid/mock.png')}});
    assert.deepEqual(r.calls.map(c=>c.provider),['firebase','catbox']); assert.equal(r.value.provider,'catbox');
  });
  await t.test('configured value uses Freeimage with a trimmed key', async () => {
    const r = await run({key:'  synthetic-key  ',responses:{freeimage:response({image:{url:'https://example.invalid/mock.png'}})}});
    assert.deepEqual(r.calls,[{provider:'freeimage',key:'synthetic-key'}]); assert.equal(r.value.provider,'freeimage');
  });
  await t.test('a configured Freeimage failure continues to Firebase', async () => {
    const r = await run({key:'synthetic-key',responses:{freeimage:response({},false),firebase:response({name:'mock.png'})}});
    assert.deepEqual(r.calls.map(c=>c.provider),['freeimage','firebase']); assert.equal(r.value.provider,'firebase');
  });
  await t.test('GitHub stays first when available', async () => {
    const r = await run({key:'synthetic-key',github:'synthetic-github',responses:{github:response({})}});
    assert.deepEqual(r.calls.map(c=>c.provider),['github']); assert.equal(r.value.provider,'github');
  });
});
