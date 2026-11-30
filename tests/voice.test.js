import assert from 'node:assert/strict';
import test from 'node:test';
import { canRecordVoice, createVoiceRecorder } from '../src/voice.js';

function setupBrowser(t,getUserMedia) {
  const original = Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{ configurable:true,value:{mediaDevices:{getUserMedia}} });
  t.after(() => original
    ? Object.defineProperty(globalThis,'navigator',original)
    : Reflect.deleteProperty(globalThis,'navigator'));
  class Recorder extends EventTarget {
    static isTypeSupported(type) { return type === 'audio/webm;codecs=opus'; }
    mimeType = 'audio/webm;codecs=opus';
    state = 'inactive';
    start() { this.state = 'recording'; }
    stop() {
      this.state = 'inactive';
      this.dispatchEvent(new MessageEvent('dataavailable',{ data:new Blob(['a test recording']) }));
      this.dispatchEvent(new Event('stop'));
    }
  }
  globalThis.MediaRecorder = Recorder;
  t.after(() => Reflect.deleteProperty(globalThis,'MediaRecorder'));
}

test('recording releases tracks and returns the bilingual draft for explicit send',async t => {
  const stopTrack = t.mock.fn();
  setupBrowser(t,async () => ({getTracks:() => [{stop:stopTrack}]}));
  assert.equal(canRecordVoice(),true);
  const sendRequest = t.mock.method(globalThis,'fetch',async (url,request) => {
    assert.equal(url,'/api/transcribe?language=auto');
    assert.equal(request.method,'POST');
    assert.equal(request.headers.Authorization,'Bearer access-token');
    assert.equal(request.headers['X-Audio-Type'],'audio/webm');
    assert.equal(await request.body.text(),'a test recording');
    return Response.json({text:'Sejak kapan tangan kanan Ibu terasa weak?'});
  });
  const states = [];
  let finish;
  const pending = new Promise(resolve => {finish = resolve;});
  const recorder = createVoiceRecorder({
    getAccessToken:async () => 'access-token',
    onState:state => states.push(state),
    onTranscript:finish,
  });
  await recorder.start();
  recorder.stop();
  assert.equal(await pending,'Sejak kapan tangan kanan Ibu terasa weak?');
  assert.deepEqual(states,['requesting','recording','transcribing','idle']);
  assert.equal(stopTrack.mock.callCount(),1);
  assert.equal(sendRequest.mock.callCount(),1);
});

test('cancel while permission is pending releases any stream granted later',async t => {
  const stopTrack = t.mock.fn();
  let allow;
  setupBrowser(t,() => new Promise(resolve => {allow = resolve;}));
  const onTranscript = t.mock.fn();
  const recorder = createVoiceRecorder({onTranscript});
  const start = recorder.start();
  recorder.cancel();
  allow({getTracks:() => [{stop:stopTrack}]});
  await start;
  assert.equal(recorder.state,'idle');
  assert.equal(stopTrack.mock.callCount(),1);
  assert.equal(onTranscript.mock.callCount(),0);
});

test('cancel signals an audio request and ignores any late draft',async t => {
  setupBrowser(t,async () => ({getTracks:() => [{stop() {}}]}));
  let respond, requestSignal;
  t.mock.method(globalThis,'fetch',(_url,request) => {
    requestSignal = request.signal;
    return new Promise(resolve => {respond = resolve;});
  });
  const onTranscript = t.mock.fn();
  const recorder = createVoiceRecorder({getAccessToken:async () => 'access-token',onTranscript});
  await recorder.start();
  recorder.stop();
  await new Promise(resolve => setImmediate(resolve));
  recorder.cancel();
  assert.equal(requestSignal.aborted,true);
  respond(Response.json({text:'Late text'}));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(recorder.state,'idle');
  assert.equal(onTranscript.mock.callCount(),0);
});

test('permission refusal is recoverable and does not send a request',async t => {
  setupBrowser(t,async () => {throw new DOMException('Denied','NotAllowedError');});
  const onState = t.mock.fn();
  const recorder = createVoiceRecorder({onState});
  await recorder.start();
  assert.equal(recorder.state,'error');
  assert.deepEqual(onState.mock.calls.at(-1).arguments,['error','microphone_denied']);
  recorder.cancel();
  assert.equal(recorder.state,'idle');
});
