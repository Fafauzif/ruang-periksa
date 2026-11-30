export const maxRecordingMs = 20_000;
const maxAudioBytes = 512 * 1024;
const recordingTypes = [
  'audio/webm;codecs=opus', 'audio/webm',
  'audio/ogg;codecs=opus', 'audio/ogg',
  'audio/mp4;codecs=mp4a.40.2', 'audio/mp4',
];
const requestTimeoutMs = 24_000;

export function canRecordVoice() {
  return Boolean(globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder);
}

function release(stream) {
  for (const track of stream?.getTracks() ?? []) track.stop();
}

function errorCode(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') return 'microphone_denied';
  if (error?.name === 'NotFoundError' || error?.name === 'NotReadableError') return 'no_microphone';
  return 'recording_failed';
}

export function createVoiceRecorder({
  onState = () => {},
  onTranscript = () => {},
  getAccessToken = async () => null,
  language = 'auto',
} = {}) {
  let state = 'idle';
  let active;

  function setState(next, code) {
    state = next;
    onState(next, code);
  }

  function dispose(session) {
    clearTimeout(session.timer);
    if (session.recorder?.state === 'recording') session.recorder.stop();
    release(session.stream);
    session.request?.abort();
  }

  function cancel() {
    const previous = active;
    active = undefined;
    if (previous) dispose(previous);
    if (state !== 'idle') setState('idle');
  }

  function fail(session, code) {
    if (active !== session) return;
    active = undefined;
    dispose(session);
    setState('error', code);
  }

  async function upload(session) {
    if (active !== session) return;
    clearTimeout(session.timer);
    release(session.stream);
    session.stream = undefined;
    const blob = new Blob(session.chunks, { type:session.mime });
    session.chunks = [];
    if (!blob.size) return fail(session,'empty_audio');
    if (blob.size > maxAudioBytes) return fail(session,'audio_too_large');
    setState('transcribing');
    session.timer = setTimeout(() => fail(session,'voice_timeout'),requestTimeoutMs);
    try {
      const token = await getAccessToken();
      if (active !== session) return;
      if (!token) return fail(session,'not_authorized');
      session.request = new AbortController();
      const response = await fetch(`/api/transcribe?language=${encodeURIComponent(language)}`, {
        method:'POST',
        headers:{
          Authorization:`Bearer ${token}`,
          'Content-Type':'application/octet-stream',
          'X-Audio-Type':session.mime,
        },
        body:blob,
        signal:session.request.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (active !== session) return;
      if (!response.ok) return fail(session,result.code || 'transcription_failed');
      const text = typeof result.text === 'string' ? result.text.trim() : '';
      if (!text) return fail(session,'empty_audio');
      active = undefined;
      clearTimeout(session.timer);
      setState('idle');
      onTranscript(text);
    } catch {
      fail(session,'transcription_failed');
    }
  }

  async function start() {
    if (active) return;
    if (!canRecordVoice()) return setState('error','unsupported');
    const session = { chunks:[], bytes:0 };
    active = session;
    setState('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio:{ channelCount:1, echoCancellation:true, noiseSuppression:true },
      });
      if (active !== session) {
        release(stream);
        return;
      }
      session.stream = stream;
      const type = recordingTypes.find(mime => MediaRecorder.isTypeSupported?.(mime));
      const options = { audioBitsPerSecond:64_000 };
      if (type) options.mimeType = type;
      const recorder = new MediaRecorder(stream,options);
      session.recorder = recorder;
      session.mime = recorder.mimeType.split(';',1)[0] || type?.split(';',1)[0] || '';
      recorder.addEventListener('dataavailable', event => {
        if (active !== session || !event.data.size) return;
        session.bytes += event.data.size;
        if (session.bytes > maxAudioBytes) return fail(session,'audio_too_large');
        session.chunks.push(event.data);
        if (!session.mime) session.mime = event.data.type.split(';',1)[0];
      });
      recorder.addEventListener('stop', () => void upload(session), { once:true });
      recorder.addEventListener('error', () => fail(session,'recording_failed'), { once:true });
      recorder.start(200);
      session.timer = setTimeout(stop,maxRecordingMs);
      setState('recording');
    } catch (error) {
      fail(session,errorCode(error));
    }
  }

  function stop() {
    if (active?.recorder?.state === 'recording') {
      clearTimeout(active.timer);
      active.recorder.stop();
    }
  }

  return { start,stop,cancel,get state() { return state; } };
}
