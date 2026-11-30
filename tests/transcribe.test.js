import assert from 'node:assert/strict';
import test from 'node:test';
import transcribe from '../api/transcribe.js';

const userId = 'cd8f414b-f448-418f-8e27-0556853e6233';

function setup(t) {
  const config = {
    GEMINI_API_KEY:'google-test-key',
    SUPABASE_URL:'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY:'supabase-test-key',
    AI_ALLOWED_USER_IDS:userId,
  };
  for (const [name,value] of Object.entries(config)) {
    const previous = process.env[name];
    process.env[name] = value;
    t.after(() => previous === undefined ? delete process.env[name] : (process.env[name] = previous));
  }
}

async function run({headers = {},body,url = '/api/transcribe',method = 'POST'} = {}) {
  const req = {
    method,url,
    headers:{
      authorization:'Bearer test-token',
      'content-type':'application/octet-stream',
      'x-audio-type':'audio/webm',
      ...headers,
    },
    body,
  };
  const res = {
    headers:{},
    setHeader(name,value) { this.headers[name] = value; },
    end(payload) { this.body = JSON.parse(payload); },
  };
  await transcribe(req,res);
  return res;
}

test('Gemini request uses inline bilingual audio and disables interaction storage',async t => {
  setup(t);
  const body = Buffer.alloc(64);
  body.writeUInt32BE(0x1a45dfa3);
  const fetchMock = t.mock.method(globalThis,'fetch',async (input,init) => {
    const request = new Request(input,init);
    const url = new URL(request.url);
    if (url.pathname === '/auth/v1/user') return Response.json({id:userId});
    if (url.pathname === '/rest/v1/rpc/claim_ruang_periksa_ai_quota') {
      assert.deepEqual(await request.json(),{p_user_id:userId,p_endpoint:'transcribe'});
      return Response.json(true);
    }
    assert.equal(url.hostname,'generativelanguage.googleapis.com');
    assert.equal(url.pathname,'/v1beta/interactions');
    assert.equal(request.headers.get('x-goog-api-key'),'google-test-key');
    const payload = await request.json();
    assert.equal(payload.model.replace('models/',''),'gemini-3.5-transcribe');
    assert.equal(payload.store,false);
    assert.deepEqual(payload.input,[{type:'audio',data:body.toString('base64'),mime_type:'audio/webm'}]);
    assert.deepEqual(payload.generation_config.transcription_config,{language_codes:[],mode:{type:'verbatim'}});
    return Response.json({
      id:'i-test',
      status:'completed',
      steps:[{type:'model_output',content:[{type:'text',text:'Sejak kapan terasa weak?'}]}],
    });
  });
  const result = await run({body});
  assert.equal(result.statusCode,200);
  assert.equal(result.headers['Cache-Control'],'no-store');
  assert.deepEqual(result.body,{text:'Sejak kapan terasa weak?'});
  assert.equal(fetchMock.mock.callCount(),3);
});

test('rejects an unauthenticated request without reaching either service',async t => {
  setup(t);
  const fetchMock = t.mock.method(globalThis,'fetch',async () => {throw Error('Unexpected call');});
  const result = await run({headers:{authorization:''},body:Buffer.alloc(64)});
  assert.equal(result.statusCode,401);
  assert.equal(result.body.code,'AUTH_REQUIRED');
  assert.equal(fetchMock.mock.callCount(),0);
});

test('rejects mislabeled or oversized audio before claiming quota',async t => {
  setup(t);
  const fetchMock = t.mock.method(globalThis,'fetch',async (input,init) => {
    assert.equal(new URL(new Request(input,init).url).pathname,'/auth/v1/user');
    return Response.json({id:userId});
  });
  const mislabeled = await run({body:Buffer.alloc(64)});
  assert.equal(mislabeled.statusCode,400);
  assert.equal(mislabeled.body.code,'invalid_audio');
  const oversized = await run({body:Buffer.alloc(512 * 1024 + 1)});
  assert.equal(oversized.statusCode,413);
  assert.equal(oversized.body.code,'audio_too_large');
  assert.equal(fetchMock.mock.callCount(),2);
});

test('quota denial blocks the Gemini call',async t => {
  setup(t);
  const fetchMock = t.mock.method(globalThis,'fetch',async (input,init) => {
    const url = new URL(new Request(input,init).url);
    if (url.pathname === '/auth/v1/user') return Response.json({id:userId});
    assert.equal(url.pathname,'/rest/v1/rpc/claim_ruang_periksa_ai_quota');
    return Response.json(false);
  });
  const body = Buffer.alloc(64);
  body.writeUInt32BE(0x1a45dfa3);
  const result = await run({body});
  assert.equal(result.statusCode,429);
  assert.equal(result.body.code,'QUOTA_EXHAUSTED');
  assert.equal(fetchMock.mock.callCount(),2);
});
