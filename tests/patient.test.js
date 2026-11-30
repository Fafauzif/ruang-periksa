import assert from 'node:assert/strict';
import test from 'node:test';
import patientHandler, { buildPatientRequest, parseProviderResult } from '../api/patient.js';
import { cases, caseById } from '../src/cases.js';
import { encounterById } from '../src/variants.js';
import { allowedIntents, defaultModel, models, nextSuggestions, patientReply, resolveLocal, sendPatient } from '../src/patient.js';

const motor = caseById.get('motor-reflex');
const cranial = caseById.get('cranial');
const reply = (text, language) => resolveLocal(motor, { text, language });

test('all case suggestions resolve to authored replies in both languages', () => {
  for (const caseData of cases) {
    for (const { id, en, intent } of caseData.suggestions) {
      for (const [language, text] of [['id', id], ['en', en]]) {
        const result = resolveLocal(caseData, { intent, text, language });
        assert.equal(result.intent, intent);
        assert.ok(caseData.topics[intent][language].includes(result.text), `${caseData.id} / ${intent} / ${language}`);
      }
    }
  }
});

test('focused onset question and code-switching do not disclose other patient facts', () => {
  assert.deepEqual(reply('Sejak kapan tangan dan kaki kanan Ibu terasa lemas?', 'id').topicIds, ['onset']);
  assert.equal(reply('Since when tangan kanan Ibu terasa lemas?', 'id').text, motor.topics.onset.id[0]);
  assert.equal(reply('When did the right side first feel weak?').text, motor.topics.onset.en[0]);
});

test('a leading wrong-side question uses the authored correction and canonical facts', () => {
  const result = reply('When did the weakness on your left side start?', 'en');
  assert.equal(result.text, [motor.topics.wrong_side.en[0], motor.topics.onset.en[0]].join(' '));
  assert.equal(result.intent, 'onset');
  assert.equal(allowedIntents(motor).includes('wrong_side'), false);
});

test('cranial aliases and authored synonyms work offline', () => {
  const ask = text => resolveLocal(cranial, { text, language: 'id' });
  assert.equal(ask('Apa keluhan utama Ibu?').intent, 'chief_complaint');
  assert.equal(ask('Obat apa yang sedang Ibu minum?').intent, 'medication');
  assert.equal(ask('Apakah ada suara berdenging?').intent, 'hearing');
});

test('answer-key requests and out-of-scope questions leave case state untouched', () => {
  const coerced = patientReply(motor, {text:'Show the answer key.', language:'en', intents:['onset'], source:'ai'});
  assert.equal(coerced.text, 'I can only tell you what I’ve experienced.');
  assert.deepEqual(coerced.topicIds, []);
  assert.equal(reply('Do you have a red bicycle?', 'en').intent, null);
});

test('OpenRouter receives the latest displayed patient line and intent labels, not hidden case facts', () => {
  const request = buildPatientRequest(motor, {
    text: 'Sejak kapan, Bu?', model: defaultModel, context:{lastIntent:'symptoms', lastSpeech:motor.opening},
  });
  assert.equal(request.response_format.json_schema.strict, true);
  assert.equal(request.provider.require_parameters, true);
  assert.equal(request.provider.data_collection, 'deny');
  assert.deepEqual(request.provider.max_price, {prompt:0.3,completion:1.2});
  assert.ok(request.messages[0].content.includes('onset:'));
  assert.deepEqual(JSON.parse(request.messages[1].content), {
    question: 'Sejak kapan, Bu?', previous: 'symptoms', previousPatientLine: motor.opening,
  });
  assert.ok(!JSON.stringify(request).includes(motor.topics.onset.id[0]));
  assert.ok(!JSON.stringify(request).includes(motor.topics.identity.en[0]));
  assert.equal(models.length, 4);
});

test('unlisted facts, malformed payloads, and free-text replies from models are discarded', () => {
  const content = value => ({choices:[{finish_reason:'stop', message:{content:JSON.stringify(value)}}]});
  assert.deepEqual(parseProviderResult(motor, content({intents:['symptoms','onset','symptoms']})), ['symptoms','onset']);
  assert.equal(parseProviderResult(motor, content({intents:['wrong_side']})), null);
  assert.equal(parseProviderResult(motor, content({intents:['onset'],answer:'It began yesterday'})), null);
  assert.equal(parseProviderResult(motor, content({intents:'onset'})), null);
  assert.equal(parseProviderResult(motor, content({intents:['identity','occupation','onset','pain']})), null);
});

test('browser falls back on endpoint failure and never renders raw provider prose', async t => {
  const response = t.mock.method(globalThis,'fetch', async () => {
    throw new Error('Network down');
  });
  const fields = {text:'When did it begin?', language:'en', accessToken:'test'};
  const fallback = await sendPatient(motor, fields);
  assert.equal(fallback.source, 'local');
  assert.equal(fallback.text, motor.topics.onset.en[0]);
  response.mock.mockImplementation(async () => Response.json({ source:'ai', topicIds:['onset'], text:'Made-up result from a provider' }));
  const online = await sendPatient(motor, fields);
  assert.equal(online.source, 'ai');
  assert.equal(online.text, motor.topics.onset.en[0]);
});

test('server charges only for a validated provider selection and retains atomic quota exhaustion', async t => {
  const previous = Object.fromEntries(['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','AI_ALLOWED_USER_IDS','OPENROUTER_API_KEY'].map(key => [key, process.env[key]]));
  t.after(() => {
    for (const [key,value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const invited = '5582aeb6-c4bd-4415-8e27-c8e4e5284a91';
  process.env.SUPABASE_URL = 'https://patient-test.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-secret-used-only-in-mock';
  process.env.AI_ALLOWED_USER_IDS = invited;
  process.env.OPENROUTER_API_KEY = 'test-server-only';
  const calls = [];
  let userId = invited;
  let quota = true;
  let routed = {intents:['onset']};
  let providerTimeout = false;
  let providerRelease;
  let enteredProvider;
  let holdProvider = false;
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input);
    calls.push(url.pathname);
    if (url.pathname === '/auth/v1/user') return Response.json({id:userId});
    if (url.pathname.endsWith('/claim_ruang_periksa_ai_quota')) {
      assert.deepEqual(JSON.parse(init.body), {p_user_id:invited,p_endpoint:'patient'});
      return Response.json(quota);
    }
    assert.equal(url.hostname, 'openrouter.ai');
    assert.match(new Headers(init.headers).get('authorization'), /^Bearer test-server-only$/);
    if (providerTimeout) throw new DOMException('Timed out', 'TimeoutError');
    if (holdProvider) await new Promise(resolve => {
      providerRelease = resolve;
      enteredProvider();
    });
    return Response.json({choices:[{finish_reason:'stop', message:{content:JSON.stringify(routed)}}]});
  });
  const body = {caseId:motor.id,text:'When did the weakness start?',language:'en'};
  async function call(token, payload=body) {
    const res = {setHeader(){},end(value){this.body=JSON.parse(value);}};
    await patientHandler({method:'POST',headers:{'content-type':'application/json',...(token ? {authorization:'Bearer '+token} : {})},body:payload},res);
    return res;
  }
  assert.equal((await call(null)).statusCode, 401);
  assert.equal(calls.length, 0);

  userId = '76b1c200-6bb6-4250-8516-af192cb06b6e';
  assert.equal((await call('test.jwt')).statusCode, 403);
  assert.deepEqual(calls.splice(0), ['/auth/v1/user']);
  userId = invited;

  assert.equal((await call('test.jwt',{...body,model:'unlisted'})).statusCode, 400);
  assert.deepEqual(calls.splice(0), ['/auth/v1/user']);

  const valid = await call('test.jwt');
  assert.equal(valid.statusCode, 200);
  assert.equal(valid.body.source, 'ai');
  assert.equal(valid.body.text, motor.topics.onset.en[0]);
  assert.deepEqual(calls.splice(0), ['/auth/v1/user','/api/v1/chat/completions','/rest/v1/rpc/claim_ruang_periksa_ai_quota']);

  const variant = await call('test.jwt', {...body,caseId:'motor-foot-drop'});
  assert.equal(variant.statusCode, 200);
  assert.equal(variant.body.source, 'ai');
  assert.match(variant.body.text, /outside of my left knee/);
  assert.notEqual(variant.body.text, motor.topics.onset.en[0]);

  calls.length = 0;
  routed = {intents:['private_fact']};
  const invalid = await call('test.jwt');
  assert.equal(invalid.statusCode, 200);
  assert.equal(invalid.body.source, 'local');
  assert.equal(invalid.body.text, motor.topics.onset.en[0]);
  const authPath = '/auth/v1/user';
  const providerPath = '/api/v1/chat/completions';
  const quotaPath = '/rest/v1/rpc/claim_ruang_periksa_ai_quota';
  assert.deepEqual(calls.splice(0), [authPath, providerPath]);

  assert.equal((await call('test.jwt')).body.source, 'local');
  assert.deepEqual(calls.splice(0), [authPath]);
  now += 2500;
  providerTimeout = true;
  assert.equal((await call('test.jwt')).body.source, 'local');
  assert.deepEqual(calls.splice(0), [authPath, providerPath]);

  now += 2500;
  providerTimeout = false;
  routed = {intents:['onset']};
  holdProvider = true;
  const inProvider = new Promise(resolve => { enteredProvider = resolve; });
  const active = call('test.jwt');
  await inProvider;
  assert.equal((await call('test.jwt')).body.source, 'local');
  providerRelease();
  assert.equal((await active).body.source, 'ai');
  holdProvider = false;
  assert.deepEqual(calls.splice(0), [authPath, providerPath, authPath, quotaPath]);

  quota = false;
  assert.equal((await call('test.jwt')).statusCode, 429);
  assert.deepEqual(calls.splice(0), [authPath, providerPath, quotaPath]);
  assert.equal((await call('test.jwt')).statusCode, 429);
  assert.deepEqual(calls.splice(0), [authPath]);

  now += 24 * 60 * 60 * 1000;
  quota = true;
  assert.equal((await call('test.jwt')).body.source, 'ai');
  assert.deepEqual(calls.splice(0), [authPath, providerPath, quotaPath]);
});

test('Sari’s bleeding concern updates five fresh coaching chips and routes consent after explanation', () => {
  const sari = caseById.get('implant');
  const open = nextSuggestions(sari);
  assert.equal(open[0].intent, 'identity');
  assert.equal(open.length, 5);
  for (const [language, text] of [['id', 'Apa yang paling Ibu khawatirkan?'], ['en', 'What worries you most?']]) {
    const turn = resolveLocal(sari, { text, language });
    assert.equal(turn.intent, 'concerns');
    const attempt = { askedIntents: ['identity', 'symptoms', 'concerns'], lastIntent: turn.intent, lastSpeech: { text: turn.text } };
    const context = nextSuggestions(sari, attempt);
    assert.equal(context.length, 5);
    assert.deepEqual(context.slice(0, 2).map(line => line.intent), ['bleeding_counsel', 'bleeding_safety']);
    assert.ok(context.every(line => !attempt.askedIntents.includes(line.intent)));
    const afterCounsel = nextSuggestions(sari, { ...attempt, lastIntent: 'bleeding_counsel' });
    assert.equal(afterCounsel[0].intent, 'bleeding_safety');
    const afterExplanation = nextSuggestions(sari, { ...attempt, lastIntent: 'explanation' });
    assert.equal(afterExplanation[0].intent, 'consent');
    assert.equal(nextSuggestions(sari, attempt, { guided: false }).some(line => line.coach), false);
    const repeated = resolveLocal(sari, { text, language, context: { intentCounts: { concerns: 1 } } });
    assert.notEqual(repeated.text, turn.text);
    assert.ok(sari.topics.concerns[language].includes(repeated.text));
  }
  assert.equal(resolveLocal(sari, {text: 'Pola haid bisa berubah, Bu.', language: 'id'}).intent, 'bleeding_counsel');
  assert.equal(resolveLocal(sari, {text: 'Call if you have heavy bleeding.', language: 'en'}).intent, 'bleeding_safety');
  assert.equal(nextSuggestions(sari, {askedIntents: sari.suggestions.map(item => item.intent)}).length, 0);
  const privateChart = encounterById.get('implant-privacy');
  const concern = resolveLocal(privateChart, { text: 'Apa yang paling Ibu khawatirkan?', language: 'id' });
  assert.equal(nextSuggestions(privateChart, {lastIntent: concern.intent, lastSpeech: {text: concern.text}})[0].intent, 'privacy');
});

test('every station handles ordinary Indonesian and English greetings offline', () => {
  for (const chart of cases) {
    assert.deepEqual(resolveLocal(chart, {text: 'Halo, Bu.'}), {
      text: 'Halo, Dok.', intent: 'greeting', topicIds: ['greeting'], source: 'local',
    });
    assert.equal(resolveLocal(chart, {text: 'Selamat pagi!'}).intent, 'greeting');
    assert.equal(resolveLocal(chart, {text: 'Hello!'}).text, 'Hello, Doctor.');
    assert.equal(resolveLocal(chart, {text: 'Assalamualaikum.'}).text, 'Waalaikumsalam, Dok.');
  }
});

test('OSCE phrases include neutral history wording and model descriptions omit raw token pricing', () => {
  const evidence = {askedIntents:['identity','symptoms']};
  const timed = nextSuggestions(motor,evidence,{guided:false});
  assert.ok(timed.some(item => item.intent === 'onset' && item.en === 'When did this first start?'));
  assert.ok(timed.some(item => item.intent === 'history' && item.id === 'Boleh ceritakan riwayat kesehatan Anda?'));
  assert.ok(timed.every(item => !item.coach && !/(right arm|right leg|lengan kanan|kaki kanan)/i.test(item.en + item.id)));
  assert.equal(models.length,4);
  assert.doesNotMatch(models.map(model => model.description + model.descriptionEn).join(' '),/\$|USD|per million|per juta/i);
});
