import { createClient } from '@supabase/supabase-js';

const endpoints = new Set(['patient', 'transcribe']);
let connection;

class RequestError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const apiError = (status, message, code) => new RequestError(status, message, code);

function database() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw apiError(503, 'AI is not configured.', 'NOT_CONFIGURED');
  if (connection?.url === url && connection?.key === key) return connection.client;
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch(input, options = {}) {
        const timeout = AbortSignal.timeout(2500);
        const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
        return fetch(input, { ...options, signal });
      },
    },
  });
  connection = { url, key, client };
  return client;
}

export function sendJson(res, status, body) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

export function sendError(res, error) {
  if (error instanceof RequestError) {
    sendJson(res, error.status, { error: error.message, code: error.code });
    return;
  }
  // Do not expose provider responses, recorded speech, or authentication details.
  sendJson(res, 503, { error: 'The service is currently unavailable.', code: 'SERVICE_UNAVAILABLE' });
}

export function startPost(req, res) {
  if (req.method === 'POST') return true;
  res.setHeader('Allow', 'POST');
  sendJson(res, 405, { error: 'Use POST.', code: 'METHOD_NOT_ALLOWED' });
  return false;
}

export async function claimQuota(userId, endpoint) {
  if (!endpoints.has(endpoint)) throw apiError(503, 'The service is currently unavailable.', 'SERVICE_UNAVAILABLE');
  const { error, data } = await database().rpc('claim_ruang_periksa_ai_quota', {
    p_user_id: userId,
    p_endpoint: endpoint,
  });
  if (error) throw apiError(503, 'AI quota could not be checked.', 'QUOTA_UNAVAILABLE');
  if (data !== true) throw apiError(429, 'Daily AI request limit reached.', 'QUOTA_EXHAUSTED');
}

// The deployed quota table grants no direct read, even to service_role. Retain
// confirmed exhaustion locally, while the existing atomic RPC authorises every AI result.
const chatInFlight = new Set();
const chatWindow = new Map();

function nextUtcDay(now) {
  const day = new Date(now);
  return day.setUTCHours(24, 0, 0, 0);
}

export async function routeChat(userId, route) {
  const now = Date.now();
  for (const [id, window] of chatWindow) {
    if (window.until <= now) chatWindow.delete(id);
  }
  const prior = chatWindow.get(userId);
  if (prior?.exhausted) throw apiError(429, 'Daily AI request limit reached.', 'QUOTA_EXHAUSTED');
  if (chatInFlight.has(userId) || prior) return null;

  chatInFlight.add(userId);
  try {
    const selection = await route();
    if (!selection) {
      chatWindow.set(userId, { until: Date.now() + 2000 });
      return null;
    }
    try {
      await claimQuota(userId, 'patient');
    } catch (error) {
      if (error.code === 'QUOTA_EXHAUSTED') {
        chatWindow.set(userId, { until: nextUtcDay(Date.now()), exhausted: true });
      }
      throw error;
    }
    return selection;
  } finally {
    chatInFlight.delete(userId);
  }
}

export async function guard(req, endpoint, { quota = true } = {}) {
  const header = req.headers.authorization;
  const token = typeof header === 'string' && header.match(/^Bearer ([a-zA-Z0-9._-]{1,8192})$/i)?.[1];
  if (!token) throw apiError(401, 'Sign in to use AI.', 'AUTH_REQUIRED');

  const invited = new Set((process.env.AI_ALLOWED_USER_IDS ?? '').split(',').map(id => id.trim()).filter(Boolean));
  if (!invited.size) throw apiError(503, 'AI is not configured.', 'NOT_CONFIGURED');
  const { data, error } = await database().auth.getUser(token);
  if (error?.status >= 500) throw apiError(503, 'Sign-in could not be verified.', 'AUTH_UNAVAILABLE');
  if (error || !data?.user) throw apiError(401, 'Sign in to use AI.', 'AUTH_REQUIRED');
  const user = data.user;
  if (user.is_anonymous || !invited.has(user.id)) throw apiError(403, 'This account does not have AI access.', 'NOT_INVITED');
  if (quota) await claimQuota(user.id, endpoint);
  return user;
}

export async function readJson(req, limitBytes = 8192) {
  const type = req.headers['content-type'] ?? '';
  if (typeof type !== 'string' || !/^application\/json(?:\s*;|$)/i.test(type)) {
    throw apiError(415, 'Send application/json.', 'UNSUPPORTED_MEDIA_TYPE');
  }
  if (Number(req.headers['content-length'] || 0) > limitBytes) {
    throw apiError(413, 'The message is too long.', 'PAYLOAD_TOO_LARGE');
  }
  let raw = req.body;
  if (raw === undefined) {
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += bytes.length;
      if (total > limitBytes) throw apiError(413, 'The message is too long.', 'PAYLOAD_TOO_LARGE');
      chunks.push(bytes);
    }
    raw = Buffer.concat(chunks);
  }
  if (raw && typeof raw === 'object' && !Buffer.isBuffer(raw)) {
    if (Buffer.byteLength(JSON.stringify(raw)) > limitBytes) {
      throw apiError(413, 'The message is too long.', 'PAYLOAD_TOO_LARGE');
    }
    return raw;
  }
  const body = Buffer.isBuffer(raw) ? raw.toString('utf8') : raw;
  if (typeof body !== 'string') throw apiError(400, 'Send a JSON object.', 'INVALID_JSON');
  if (Buffer.byteLength(body) > limitBytes) throw apiError(413, 'The message is too long.', 'PAYLOAD_TOO_LARGE');
  try {
    return JSON.parse(body);
  } catch {
    throw apiError(400, 'Send valid JSON.', 'INVALID_JSON');
  }
}
