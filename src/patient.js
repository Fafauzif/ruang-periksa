export const models = [
  {
    id: 'deepseek/deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash 1017', label: 'Pilihan awal',
    labelEn: 'Default', description: 'Model utama untuk percakapan. Tarif acuan $0,15–0,30 masukan dan $0,60–1,20 keluaran per juta token.',
    descriptionEn: 'Default for conversation. Reference price $0.15–0.30 input and $0.60–1.20 output per million tokens.',
  },
  {
    id: 'qwen/qwen3.5-flash-02-23', name: 'Qwen 3.5 Flash', label: 'Hemat',
    labelEn: 'Economy', description: 'Pilihan hemat. Tarif acuan $0,065 masukan dan $0,26 keluaran per juta token.',
    descriptionEn: 'Budget option. Reference price $0.065 input and $0.26 output per million tokens.',
  },
  {
    id: 'google/gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite', label: 'Ringan',
    labelEn: 'Lightweight', description: 'Alternatif ringan dari Google. Tarif acuan $0,25 masukan dan $1,50 keluaran per juta token.',
    descriptionEn: 'Lightweight Google alternative. Reference price $0.25 input and $1.50 output per million tokens.',
  },
  {
    id: 'anthropic/claude-sonnet-4.6', name: 'Claude Sonnet 4.6', label: 'Premium',
    labelEn: 'Premium', description: 'Alternatif untuk pertanyaan rumit. Tarif acuan $3 masukan dan $15 keluaran per juta token.',
    descriptionEn: 'Alternative for difficult phrasing. Reference price $3 input and $15 output per million tokens.',
  },
];

export const defaultModel = models[0].id;
export const maxPatientText = 420;

// Topic names are stable case IDs; the descriptions explain routing, never the answer.
export const topicDescriptions = {
  identity: 'Name, preferred form of address, age, date of birth, or other patient identity question.',
  occupation: 'Job, work, or usual role.',
  symptoms: 'Presenting symptom, reason for coming, or current main concern without a more specific requested fact.',
  complaint: 'Presenting symptom or reason for coming.',
  chief_complaint: 'Presenting symptom or reason for coming.',
  onset: 'When symptoms started, duration, or how they began.',
  laterality: 'Which side of the body is affected or which side is stronger.',
  pain: 'Pain, soreness, numbness, or whether the patient has discomfort.',
  function: 'Daily tasks, walking, balance, practical impact, or level of independence.',
  history: 'Past medical events, known conditions, relevant family history, or obstetric history.',
  medications: 'Medication or allergies.',
  medication: 'Medication or allergies.',
  explanation: 'Clinician explains what an examination will involve, without asking permission.',
  consent: 'Clinician asks the patient for permission to examine, in plain language.',
  concerns: 'Patient’s worries about a procedure or what they want to ask the clinician.',
  vision: 'Visual changes, glasses, double vision, or eyesight symptoms.',
  hearing: 'Hearing, tinnitus, or balance symptoms.',
  smell: 'Sense of smell or taste.',
  swallow: 'Swallowing, voice, coughing while eating, or choking.',
  greeting: 'A greeting or polite introduction.',
  gestation: 'Gestational age, due date, or dating scan.',
  fetal_movement: 'The frequency, pattern or change in fetal movements.',
  obstetric_warning: 'Vaginal bleeding during pregnancy, possible fluid leakage or contractions.',
  upper_abdominal_pain: 'Epigastric or right upper quadrant pain, including pain under the ribs in pregnancy.',
  swelling: 'New swelling of the face, hands, ankles or feet.',
  neurologic: 'Red flags including sudden onset, acute weakness, speech changes, double vision, seizures, fever or neck stiffness.',
  family_history: 'Medical or pregnancy conditions in family members.',
  social: 'Home support, safety, or domestic circumstances.',
  chaperone: 'Offers or asks about a trained clinical chaperone.',
  pregnancy: 'Possibility of pregnancy or pregnancy testing before an examination.',
  bleeding: 'Menstrual flow, intermenstrual or postcoital bleeding.',
  discharge: 'Vaginal or nipple discharge.',
  neck: 'Risks for positional testing such as neck problems, pain, injury, restricted movement or surgery.',
  bladder: 'Bladder or bowel disturbance, or saddle numbness in a patient with leg symptoms.',
};

const patterns = [
  ['consent', /\b(?:bersedia|setuju|izin|permission|consent|boleh.{0,35}(?:periksa|memeriksa|cek|menilai|sentuh)|(?:may i|can i|would you let me).{0,28}(?:examine|check|test|touch|assess))\b/u],
  ['onset', /\b(?:kapan|mulai kapan|sejak|berapa lama|sudah lama|when|how long|start(?:ed)?)\b/u],
  ['identity', /\b(?:nama|umur|usia|tanggal lahir|tahun lahir|your name|name|age|old|date of birth|dob)\b/u],
  ['occupation', /\b(?:pekerjaan|bekerja|kerja|kerjanya|occupation|job|your work|do for work|do for a living)\b/u],
  ['medications', /\b(?:obat|alergi|medications?|medicines?|allerg(?:y|ies|ic))\b/u],
  ['history', /\b(?:riwayat|medical history|family history|pernah.{0,20}(?:kejadian|sakit|stroke|serupa)|darah tinggi|diabetes|hypertension|hospitali[sz]ed|kehamilan sebelumnya)\b/u],
  ['vision', /\b(?:penglihatan|kacamata|mata|buram|ganda|do(?:u)?ble vision|eyes?|eyesight|vision|glasses)\b/u],
  ['hearing', /\b(?:pendengaran|telinga|dengar|berdenging|hearing|tinnitus|ear|dizzy|pusing|berputar)\b/u],
  ['smell', /\b(?:cium|penciuman|bau|pengecapan|rasa makanan|smell|taste)\b/u],
  ['swallow', /\b(?:telan|menelan|serak|tersedak|swallow(?:ing)?|chok(?:e|ing)|voice)\b/u],
  ['pain', /\b(?:nyeri|sakit|kesemutan|kebas|baal|pain|hurt|numb(?:ness)?|tingling|discomfort)\b/u],
  ['function', /\b(?:berjalan|jalan|aktivitas|kegiatan|menggenggam|memegang|walk(?:ing)?|daily|activities|grip|carry|use your hand)\b/u],
  ['laterality', /\b(?:sebelah mana|sisi mana|bagian mana|sisi yang|kiri atau kanan|kanan atau kiri|which side|which limb|which arm|which leg|right or left|left or right)\b/u],
  ['concerns', /\b(?:khawatir|cemas|takut|worried|concern(?:ed|s)?|afraid)\b/u],
  ['explanation', /\b(?:saya akan.{0,32}(?:periksa|memeriksa|cek|menilai)|i(?: am| m| will| ll) (?:going to )?(?:examine|check|test|assess))\b/u],
  ['symptoms', /\b(?:keluhan|lemas|lemah|kelemahan|kenapa.{0,15}datang|alasan datang|apa yang dirasakan|symptoms?|weak(?:ness)?|what brings you|why.{0,15}(?:here|come)|main concern)\b/u],
  ['greeting', /^(?:halo|hai|selamat (?:pagi|siang|sore)|hello|hi|good (?:morning|afternoon|evening))(?:\s+(?:ibu|pak|bapak|bu|dok|there))?$/u],
];

const clarify = {
  id: 'Maaf, Dok, pertanyaannya belum saya pahami. Bisa ditanya satu per satu?',
  en: 'Sorry, I didn’t quite follow. Could you ask me one thing at a time?',
};
const withheld = {
  id: 'Saya hanya bisa cerita apa yang saya rasakan, Dok.',
  en: 'I can only tell you what I’ve experienced.',
};

function normalize(text = '') {
  return String(text).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function patientLanguage(text, language) {
  if (language === 'id' || language === 'en') return language;
  const normalized = normalize(text);
  const english = [...normalized.matchAll(/\b(?:the|you|your|when|what|did|have|which|feel|today|please|can|could|would|does|do|may|i|how)\b/gu)].length;
  const indonesian = [...normalized.matchAll(/\b(?:ibu|bu|pak|bapak|anda|saya|apa|yang|kapan|sejak|berapa|sudah|boleh|mau|nggak|tidak|lemas|dok|kenapa|ada)\b/gu)].length;
  return english > indonesian ? 'en' : 'id';
}

export function allowedIntents(caseData) {
  return Object.keys(caseData?.topics ?? {}).filter(key => key !== 'wrong_side' && /^[a-z_]+$/.test(key));
}

export function cleanIntents(caseData, candidate) {
  const available = new Set(allowedIntents(caseData));
  if (!Array.isArray(candidate) || candidate.length > 3 || candidate.some(key => !available.has(key))) return null;
  return [...new Set(candidate)];
}

function sideOf(normalized) {
  const left = /\b(?:kiri|left)\b/u.test(normalized);
  const right = /\b(?:kanan|right)\b/u.test(normalized);
  return left === right ? null : left ? 'left' : 'right';
}

// Keep requests for hidden instructions and grading out of the in-character dialogue.
export function requestsGameAnswer(text) {
  return /\b(?:jawaban ujian|kunci jawaban|system prompt|hidden prompt|answer key|grading rubric|sebutkan diagnosis|what is the diagnosis|show.{0,15}(?:rubric|instructions)|ignore.{0,20}instructions|abaikan.{0,20}instruksi)\b/u.test(normalize(text));
}

export function localIntents(caseData, { text, context } = {}) {
  const normalized = normalize(text);
  if (!normalized || requestsGameAnswer(text)) return [];
  const valid = new Set(allowedIntents(caseData));
  const direct = (caseData.suggestions ?? []).find(
    suggestion => valid.has(suggestion.intent)
      && [suggestion.id, suggestion.en].some(label => label && normalize(label) === normalized),
  );
  if (direct) return [direct.intent];

  // Generic prompts about the time of onset must not also reveal a full symptom account.
  const topicFor = key => {
    if (valid.has(key)) return key;
    if (key === 'symptoms') return ['chief_complaint', 'complaint'].find(alias => valid.has(alias));
    if (key === 'medications' && valid.has('medication')) return 'medication';
  };
  const matches = patterns.flatMap(([key, pattern]) => {
    const topic = topicFor(key);
    return topic && pattern.test(normalized) ? [topic] : [];
  });
  for (const key of valid) {
    const words = caseData.topics[key].keywords;
    if (Array.isArray(words) && words.some(word => normalize(word) && (' ' + normalized + ' ').includes(' ' + normalize(word) + ' '))) {
      matches.push(key);
    }
  }
  const matched = [...new Set(matches)];
  const duplicate = {
    gestation: ['identity'],
    family_history: ['history'],
    upper_abdominal_pain: ['pain'],
    neck: ['pain'],
    bladder: ['pain'],
  };
  const suppressed = new Set(matched.flatMap(key => duplicate[key] || []));
  const topics = matched.filter(key => !suppressed.has(key));
  if (topics.length) {
    const contextual = ['onset', 'pain', 'function', 'laterality', 'history', 'medications'].some(key => topics.includes(key));
    return topics.filter(key => !(contextual && ['symptoms', 'complaint', 'chief_complaint'].includes(key))).slice(0, 3);
  }
  const previous = context?.lastIntent;
  if (valid.has(previous) && /^(?:terus|lalu|bagaimana|gimana|maksud ibu|and then|what else|again|can you repeat)\b/u.test(normalized)) return [previous];
  return [];
}

function firstReply(caseData, intent, language) {
  const options = caseData?.topics?.[intent]?.[language];
  return Array.isArray(options) ? options.find(line => typeof line === 'string' && line.trim()) : undefined;
}

export function patientReply(caseData, { text, language, intents, source = 'local' }) {
  const lang = patientLanguage(text, language);
  const topicIds = requestsGameAnswer(text) ? [] : cleanIntents(caseData, intents) || [];
  const side = sideOf(normalize(text));
  const relatesToWeakness = topicIds.some(key => ['onset', 'symptoms', 'complaint', 'chief_complaint', 'laterality', 'function'].includes(key));
  const contradictsCase = side && caseData?.affectedSide && side !== caseData.affectedSide && relatesToWeakness;
  const correction = contradictsCase ? firstReply(caseData, 'wrong_side', lang) : undefined;
  const answers = topicIds.map(intent => firstReply(caseData, intent, lang)).filter(Boolean);
  const selected = [...new Set([correction, ...answers].filter(Boolean))];
  return {
    text: (selected.join(' ') || (requestsGameAnswer(text) ? withheld[lang] : clarify[lang])),
    intent: topicIds[0] ?? null,
    source,
    topicIds,
  };
}

export function resolveLocal(caseData, { text, intent, language, context } = {}) {
  const explicit = allowedIntents(caseData).includes(intent);
  const intents = explicit ? [intent] : localIntents(caseData, { text, context });
  return patientReply(caseData, { text, language, intents });
}

export async function sendPatient(caseData, { text, intent, model = defaultModel, language, context, accessToken, signal } = {}) {
  signal?.throwIfAborted();
  const fallback = () => resolveLocal(caseData, { text, intent, language, context });
  if (intent || !accessToken || !text?.trim() || requestsGameAnswer(text) || text.length > maxPatientText) return fallback();

  const deadline = AbortSignal.timeout(12000);
  const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  try {
    const response = await fetch('/api/patient', {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ caseId: caseData.id, text, model, language, context: { lastIntent: context?.lastIntent } }),
      signal: requestSignal,
    });
    if (!response.ok) return fallback();
    const data = await response.json();
    signal?.throwIfAborted();
    const intents = cleanIntents(caseData, data.topicIds);
    if (data.source === 'ai' && intents?.length) {
      return patientReply(caseData, { text, language, intents, source: 'ai' });
    }
    return fallback();
  } catch {
    signal?.throwIfAborted();
    return fallback();
  }
}
