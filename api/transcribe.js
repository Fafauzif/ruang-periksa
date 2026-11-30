import { GoogleGenAI } from '@google/genai';
import { apiError, claimQuota, guard, sendError, sendJson, startPost } from './_access.js';

const maxAudioBytes = 512 * 1024;
const languageCodes = { auto:[], id:['id-ID'], en:['en-US'] };
const recognizedTypes = {
  'audio/webm':'audio/webm',
  'audio/ogg':'audio/ogg',
  'audio/mp4':'audio/m4a',
  'audio/m4a':'audio/m4a',
};

function validateFormat(audio, mimeType) {
  if (audio.length < 32) return false;
  if (mimeType === 'audio/webm') return audio.readUInt32BE(0) === 0x1a45dfa3;
  if (mimeType === 'audio/ogg') return audio.toString('ascii',0,4) === 'OggS';
  return audio.toString('ascii',4,8) === 'ftyp';
}

async function readAudio(req) {
  const declared = req.headers['content-length'];
  if (declared !== undefined && (!/^\d+$/.test(declared) || Number(declared) > maxAudioBytes)) {
    throw apiError(413,'Recording exceeds 512 KiB.','audio_too_large');
  }
  // The Vercel Node runtime returns an octet-stream as a Buffer. The stream
  // fallback also supports local HTTP and runtimes without a body parser.
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > maxAudioBytes) throw apiError(413,'Recording exceeds 512 KiB.','audio_too_large');
    return req.body;
  }
  if (req.body !== undefined) throw apiError(400,'Expected a binary recording.','invalid_audio');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > maxAudioBytes) throw apiError(413,'Recording exceeds 512 KiB.','audio_too_large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks,bytes);
}

export default async function handler(req,res) {
  if (!startPost(req,res)) return;
  try {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) throw apiError(503,'Transcription is unavailable.','voice_unavailable');
    const user = await guard(req,'transcribe',{quota:false});
    if (req.headers['content-type']?.split(';',1)[0].trim().toLowerCase() !== 'application/octet-stream') {
      throw apiError(415,'Use a binary recording.','invalid_audio');
    }
    const submittedType = req.headers['x-audio-type'];
    const mimeType = typeof submittedType === 'string'
      && Object.hasOwn(recognizedTypes,submittedType) ? recognizedTypes[submittedType] : '';
    if (!mimeType) throw apiError(415,'Unsupported recording format.','unsupported');
    const language = new URL(req.url,'http://localhost').searchParams.get('language') || 'auto';
    if (!Object.hasOwn(languageCodes,language)) throw apiError(400,'Unsupported transcription language.','invalid_language');
    const audio = await readAudio(req);
    if (!validateFormat(audio,mimeType)) throw apiError(400,'Empty or invalid recording.','invalid_audio');
    await claimQuota(user.id,'transcribe');

    const client = new GoogleGenAI({
      apiKey:key,
      httpOptions:{ apiVersion:'v1beta', timeout:12_000, retryOptions:{attempts:1} },
    });
    let result;
    try {
      // Inline input avoids persistent Files API objects for a short voice turn.
      result = await client.interactions.create({
        model:'gemini-3.5-transcribe',
        store:false,
        input:[{ type:'audio', data:audio.toString('base64'), mime_type:mimeType }],
        generation_config:{
          transcription_config:{
            language_codes:languageCodes[language],
            mode:{ type:'verbatim' },
          },
        },
      },{ signal:AbortSignal.timeout(12_000),maxRetries:0 });
    } catch (error) {
      if (error?.status === 429) throw apiError(503,'Transcription is busy.','voice_unavailable');
      throw apiError(502,'Transcription did not complete.','transcription_failed');
    }
    const text = typeof result.output_text === 'string' ? result.output_text.trim() : '';
    if (!text) throw apiError(422,'No clear speech was detected.','empty_audio');
    if (text.length > 1200) throw apiError(422,'Record a shorter question.','transcript_too_long');
    sendJson(res,200,{text});
  } catch (error) {
    sendError(res,error);
  }
}
