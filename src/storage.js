const env = import.meta.env ?? {}
const projectUrl = env.VITE_SUPABASE_URL?.trim()
const publicKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const isCloudConfigured = Boolean(projectUrl && publicKey)

let cloud
let currentUser
export const attemptSchemaVersion = 2
const storageKey = userId => `ruang-periksa:attempts:v2:${userId ?? 'guest'}`
const legacyKey = userId => `before-the-bell:attempts:v1:${userId ?? 'guest'}`

function client() {
  if (!isCloudConfigured) throw new Error('Sinkronisasi belum dikonfigurasi.')
  cloud ??= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient(projectUrl, publicKey))
    .catch(error => {
      cloud = undefined
      throw error
    })
  return cloud
}

function normalizeAttempt(attempt) {
  if (!attempt || typeof attempt.id !== 'string' || !Number.isFinite(time(attempt.updatedAt))) return null
  if (attempt.schemaVersion != null && attempt.schemaVersion > attemptSchemaVersion) return null
  return {
    ...attempt,
    schemaVersion: attemptSchemaVersion,
    caseId: attempt.caseId || 'cranial',
    language: attempt.language || 'id',
    transcript: Array.isArray(attempt.transcript) ? attempt.transcript : [],
  }
}

function normalizeAttempts(attempts) {
  return Array.isArray(attempts) ? attempts.map(normalizeAttempt).filter(Boolean) : []
}

export function loadLocal(userId) {
  try {
    const saved = globalThis.localStorage.getItem(storageKey(userId))
    if (saved !== null) return normalizeAttempts(JSON.parse(saved))

    const legacy = globalThis.localStorage.getItem(legacyKey(userId))
    if (legacy === null) return []
    const migrated = normalizeAttempts(JSON.parse(legacy))
    saveLocal(migrated, userId)
    return migrated
  } catch {
    return []
  }
}

export function saveLocal(attempts, userId) {
  try {
    globalThis.localStorage.setItem(storageKey(userId), JSON.stringify(normalizeAttempts(attempts)))
    return true
  } catch {
    return false
  }
}

const debriefKey = (attempt, language, userId) => `ruang-periksa:debrief:${userId}:${attempt.id}:${language}`
const knownDebriefShape = selection => selection && ['strength', 'priority'].every(key =>
  selection[key] === null || (typeof selection[key] === 'string' && /^[a-z0-9:-]{1,80}$/.test(selection[key])))

export function loadDebriefSelection(attempt, language, userId) {
  if (!userId || !attempt?.endedAt) return null
  try {
    const saved = JSON.parse(globalThis.localStorage.getItem(debriefKey(attempt, language, userId)))
    return saved?.caseId === attempt.caseId && knownDebriefShape(saved) ? {strength:saved.strength,priority:saved.priority} : null
  } catch {
    return null
  }
}

export function saveDebriefSelection(attempt, language, userId, selection) {
  if (!userId || !attempt?.endedAt || !knownDebriefShape(selection)) return false
  try {
    const {strength,priority} = selection
    globalThis.localStorage.setItem(debriefKey(attempt, language, userId), JSON.stringify({caseId:attempt.caseId,strength,priority}))
    return true
  } catch {
    return false
  }
}

function time(value) {
  return value == null ? NaN : new Date(value).getTime()
}

export function mergeAttempts(local, remote) {
  const byId = new Map(normalizeAttempts(local).map(attempt => [attempt.id, attempt]))
  for (const attempt of normalizeAttempts(remote)) {
    const existing = byId.get(attempt.id)
    if (!existing
      || attempt.endedAt != null
      || (existing.endedAt == null && time(attempt.updatedAt) >= time(existing.updatedAt))) {
      byId.set(attempt.id, attempt)
    }
  }
  return [...byId.values()].sort((a, b) => time(b.updatedAt) - time(a.updatedAt))
}

export function setupCloud(onAuth) {
  if (!isCloudConfigured) {
    onAuth(null)
    return () => {}
  }

  let disposed = false
  let unsubscribe
  void client().then(connection => {
    if (disposed) return
    const { data: { subscription } } = connection.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null
      const changed = currentUser?.id !== user?.id
      currentUser = user
      if (event === 'INITIAL_SESSION' || changed) {
        // Leave the auth callback before starting other Supabase requests.
        setTimeout(() => {
          if (!disposed && currentUser?.id === user?.id) onAuth(user)
        }, 0)
      }
    })
    unsubscribe = () => subscription.unsubscribe()
  }).catch(() => { if (!disposed) onAuth(null) })
  return () => {
    disposed = true
    unsubscribe?.()
  }
}

function accountId(expectedUserId) {
  const userId = expectedUserId ?? currentUser?.id
  if (!userId) throw new Error('Masuk untuk menyinkronkan latihan.')
  return userId
}

export async function getCloudAttempts(expectedUserId) {
  const { data, error } = await (await client())
    .from('practice_attempts')
    .select('payload')
    .eq('user_id', accountId(expectedUserId))
    .order('updated_at', { ascending: false })
  if (error) throw error
  return normalizeAttempts(data.map(row => row.payload))
}

export async function putCloudAttempt(attempt, expectedUserId) {
  const payload = normalizeAttempt(attempt)
  if (!payload) throw new Error('Data latihan tidak valid.')
  const { data, error } = await (await client()).rpc('save_practice_attempt', {
    expected_user_id: accountId(expectedUserId),
    attempt_data: payload,
    attempt_updated_at: new Date(payload.updatedAt).toISOString(),
  })
  if (error) throw error
  return normalizeAttempt(data) ?? payload
}

export async function signIn(email, password) {
  const { error } = await (await client()).auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw error
}

export async function signOut() {
  const { error } = await (await client()).auth.signOut({ scope: 'local' })
  if (error) throw error
}

export async function getAccessToken() {
  if (!isCloudConfigured) return null
  try {
    const { data, error } = await (await client()).auth.getSession()
    return error ? null : data.session?.access_token ?? null
  } catch {
    return null
  }
}
