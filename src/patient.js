export const models = [
  {
    id: 'deepseek/deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash 1017',
    label: 'Cepat dan seimbang', labelEn: 'Fast and balanced',
    description: 'Pilihan awal untuk menjawab pertanyaan sehari-hari dalam stasiun.',
    descriptionEn: 'The default for everyday questions during a station.',
  },
  {
    id: 'qwen/qwen3.5-flash-02-23', name: 'Qwen 3.5 Flash',
    label: 'Ringan dan efisien', labelEn: 'Lightweight and efficient',
    description: 'Cocok untuk pertanyaan singkat dan langsung.',
    descriptionEn: 'Suited to short, direct questions.',
  },
  {
    id: 'google/gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite',
    label: 'Ringan', labelEn: 'Lightweight',
    description: 'Pilihan untuk percakapan singkat atau pertanyaan lanjutan.',
    descriptionEn: 'An option for brief exchanges and follow-up questions.',
  },
  {
    id: 'anthropic/claude-sonnet-4.6', name: 'Claude Sonnet 4.6',
    label: 'Pertanyaan kompleks', labelEn: 'Complex questions',
    description: 'Cocok saat kalimat memuat beberapa pertanyaan atau perubahan konteks.',
    descriptionEn: 'Suited to turns with several questions or a change of context.',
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
  obstetric_warning: 'Vaginal bleeding during pregnancy, fluid leakage, contractions, or a broader review including urinary, bowel, chest and breathing symptoms.',
  upper_abdominal_pain: 'Epigastric or right upper quadrant pain, including pain under the ribs in pregnancy.',
  swelling: 'New swelling of the face, hands, ankles or feet.',
  neurologic: 'Red flags including sudden onset, head injury, rash, sensitivity to light, weakness, speech change, double vision, seizures, fever or neck stiffness.',
  family_history: 'Medical or pregnancy conditions in family members.',
  social: 'Home support, safety, or domestic circumstances.',
  chaperone: 'Offers or asks about a trained clinical chaperone.',
  pregnancy: 'Possibility of pregnancy or pregnancy testing before an examination.',
  bleeding: 'Menstrual flow, intermenstrual or postcoital bleeding.',
  discharge: 'Vaginal or nipple discharge.',
  neck: 'Risks for positional testing such as neck problems, pain, injury, restricted movement or surgery.',
  bladder: 'Bladder or bowel disturbance, or saddle numbness in a patient with leg symptoms.',
  allergies: 'Allergies or sensitivity to latex, lubricant, or supplies and products the clinician plans to use.',
  bleeding_counsel: 'The clinician explains expected changes to menstrual bleeding after the contraceptive implant.',
  bleeding_safety: 'The clinician discusses how to seek care if bleeding is heavy, prolonged or unacceptable after the implant.',
  alternatives: 'The clinician offers alternative contraception or discusses reassessing a method according to what the patient prefers.',
  privacy: 'The clinician offers to speak privately or acknowledges that the patient decides for herself.',
  pain_plan: 'The clinician discusses comfort, pain management, or explicitly agrees how the patient can signal for a pause.',
  companion: 'Asking who the mother wants present or explaining arrangements for a birth companion.',
  fetal_status: 'Fetal movements or a change noticed during labour.',
};

const patterns = [
  ['consent', /\b(?:bersedia|setuju|izin|permission|consent|boleh.{0,35}(?:periksa|memeriksa|cek|menilai|sentuh|lanjut(?:kan)?)|(?:may i|can i|would you let me).{0,28}(?:examine|check|test|touch|assess|proceed|continue)|would you like to (?:proceed|continue))\b/u],
  ['onset', /\b(?:kapan|mulai kapan|sejak|berapa lama|sudah lama|when|how long|start(?:ed)?)\b/u],
  ['identity', /\b(?:nama|umur|usia|tanggal lahir|tahun lahir|your name|name|age|old|date of birth|dob)\b/u],
  ['occupation', /\b(?:pekerjaan|bekerja|kerja|kerjanya|occupation|job|your work|do for work|do for a living)\b/u],
  ['medications', /\b(?:obat|alergi|medications?|medicines?|allerg(?:y|ies|ic))\b/u],
  ['allergies', /\b(?:alergi|lateks|latex|pelumas|lubricants?|allerg(?:y|ies|ic))\b/u],
  ['gestation', /\b(?:berapa (?:bulan|minggu)|usia kandungan|hpl|weeks pregnant|gestation(?:al age)?|due date|months pregnant)\b/u],
  ['bleeding_safety', /\b(?:perdarahan (?:banyak|berat|berkepanjangan)|haid berkepanjangan|heavy or prolonged bleeding|heavy bleeding|prolonged bleeding|(?:flek|haid|bleeding).{0,32}(?:hubungi|kontak|kembali|contact|call|return))\b/u],
  ['bleeding_counsel', /\b(?:pola haid|perubahan haid|perubahan perdarahan|perdarahan|flek|spotting|periods? (?:might |can |may )?change|period changes|changes? to (?:my |your )?periods?|bleeding patterns?|irregular bleeding|bleeding)\b/u],
  ['explanation', /\b(?:saya (?:akan|ingin|bisa).{0,22}(?:jelaskan|terangkan|bahas)|let me explain|i (?:will| ll| can| d like to) explain|i can tell you about)\b/u],
  ['history', /\b(?:riwayat|medical history|family history|pernah.{0,24}(?:kejadian|sakit|stroke|serupa|pakai(?: kb| kontrasepsi)|memakai (?:kb|kontrasepsi|iud|akdr))|previous contraception|contraception.{0,16}before|birth control.{0,16}before|darah tinggi|diabetes|hypertension|hospitali[sz]ed|kehamilan sebelumnya)\b/u],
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
  ['greeting', /^(?:halo|hai|selamat (?:pagi|siang|sore|malam)|assalamualaikum|hello|hi|good (?:morning|afternoon|evening))(?:\s+(?:ibu|pak|bapak|bu|dok|there))?$/u],
];

const greeting = {
  id: ['Halo, Dok.', 'Iya, halo, Dok.'],
  en: ['Hello, Doctor.', 'Hi again, Doctor.'],
};

const acknowledgeSalaam = 'Waalaikumsalam, Dok.';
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
  const english = [...normalized.matchAll(/\b(?:the|you|your|when|what|did|have|which|feel|today|please|can|could|would|does|do|may|i|how|hello|hi|good morning|good afternoon|good evening|pregnant|bleeding|allergies)\b/gu)].length;
  const indonesian = [...normalized.matchAll(/\b(?:ibu|bu|pak|bapak|anda|saya|apa|yang|kapan|sejak|berapa|sudah|boleh|mau|nggak|tidak|lemas|dok|kenapa|ada)\b/gu)].length;
  return english > indonesian ? 'en' : 'id';
}

export function allowedIntents(caseData) {
  if (!caseData?.topics) return [];
  return [...new Set([...Object.keys(caseData.topics), 'greeting'])].filter(key => key !== 'wrong_side' && /^[a-z_]+$/.test(key));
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
    const words = caseData.topics[key]?.keywords;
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
    allergies: ['medications'],
    obstetric_warning: ['pain'],
    neurologic: ['pain', 'symptoms'],
    pain_plan: ['pain'],
    bleeding_safety: ['onset', 'bleeding_counsel'],
    bleeding_counsel: ['onset'],
    explanation: ['symptoms'],
  };
  const suppressed = new Set(matched.flatMap(key => duplicate[key] || []));
  const topics = matched.filter(key => !suppressed.has(key));
  if (topics.includes('explanation') && topics.includes('consent')) {
    return ['explanation', 'consent', ...topics.filter(key => !['explanation', 'consent'].includes(key))].slice(0, 3);
  }
  if (topics.length) {
    const contextual = ['onset', 'pain', 'function', 'laterality', 'history', 'medications'].some(key => topics.includes(key));
    return topics.filter(key => !(contextual && ['symptoms', 'complaint', 'chief_complaint'].includes(key))).slice(0, 3);
  }
  const previous = context?.lastIntent;
  if (valid.has(previous) && /^(?:terus|lalu|bagaimana|gimana|maksud ibu|and then|what else|again|can you repeat)\b/u.test(normalized)) return [previous];
  return [];
}

function authoredReply(caseData, intent, language, turn = 0) {
  const options = caseData?.topics?.[intent]?.[language] ?? (intent === 'greeting' ? greeting[language] : []);
  if (!Array.isArray(options)) return undefined;
  const lines = options.filter(line => typeof line === 'string' && line.trim());
  return lines[turn % lines.length];
}

function turnOf(context, intent) {
  const count = context?.intentCounts?.[intent];
  if (Number.isSafeInteger(count) && count >= 0) return count;
  return Number((Array.isArray(context?.askedIntents) && context.askedIntents.includes(intent)) || context?.lastIntent === intent);
}

export function patientReply(caseData, { text, language, intents, source = 'local', context }) {
  const lang = patientLanguage(text, language);
  const topicIds = requestsGameAnswer(text) ? [] : cleanIntents(caseData, intents) || [];
  const normalized = normalize(text);
  const side = sideOf(normalized);
  const relatesToWeakness = topicIds.some(key => ['onset', 'symptoms', 'complaint', 'chief_complaint', 'laterality', 'function'].includes(key));
  const contradictsCase = side && caseData?.affectedSide && side !== caseData.affectedSide && relatesToWeakness;
  const correction = contradictsCase ? authoredReply(caseData, 'wrong_side', lang) : undefined;
  const answers = topicIds.map(intent => intent === 'greeting' && normalized.startsWith('assalamualaikum')
    ? acknowledgeSalaam : authoredReply(caseData, intent, lang, turnOf(context, intent))).filter(Boolean);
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
  return patientReply(caseData, { text, language, intents, context });
}

const openingTopics = ['identity', 'symptoms', 'complaint', 'chief_complaint', 'concerns', 'history', 'onset'];
const historyTopics = ['onset', 'gestation', 'pain', 'vision', 'upper_abdominal_pain', 'fetal_movement', 'obstetric_warning',
  'swelling', 'neurologic', 'history', 'medications', 'allergies', 'function', 'laterality', 'hearing', 'bleeding', 'pregnancy',
  'discharge', 'fetal_status', 'concerns'];
const counselTopics = ['privacy', 'pain_plan', 'companion', 'explanation', 'chaperone', 'alternatives', 'consent',
  'bleeding_counsel', 'bleeding_safety'];

const neutralHistory = {
  onset: ['Sejak kapan keluhan ini mulai terasa?', 'When did this first start?'],
  history: ['Boleh ceritakan riwayat kesehatan Anda?', 'Could you tell me about your medical history?'],
  pain: ['Apakah ada bagian yang nyeri?', 'Does anything hurt?'],
  function: ['Apa yang berubah dalam kegiatan sehari-hari?', 'What has changed in your day-to-day activities?'],
  concerns: ['Apa yang paling Anda khawatirkan?', 'What concerns you most?'],
};

function timedSuggestions(caseData) {
  const topics = new Set(allowedIntents(caseData));
  const general = Object.entries(neutralHistory).flatMap(([intent, [id, en]]) => topics.has(intent) ? [{intent, id, en}] : []);
  const authored = (caseData?.suggestions ?? []).filter(item => !item.coach && !Object.hasOwn(neutralHistory,item.intent));
  return [...authored,...general];
}

export function nextSuggestions(caseData, attempt = {}, { guided = true } = {}) {
  const { lastIntent, lastSpeech, askedIntents = [], done, explainedInDialogue } = attempt;
  const used = new Set(Array.isArray(askedIntents) ? askedIntents : []);
  if (lastIntent) used.add(lastIntent);
  const available = guided ? caseData?.suggestions ?? [] : timedSuggestions(caseData);
  const candidates = available.filter(item => !used.has(item.intent));
  if (!candidates.length) return [];

  const speech = normalize(lastSpeech?.text ?? (typeof lastSpeech === 'string' ? lastSpeech : ''));
  const hasAsked = topics => topics.some(intent => used.has(intent));
  let priority = openingTopics;
  if (lastIntent === 'explanation') {
    priority = ['consent', 'bleeding_safety', 'pain_plan', 'chaperone', ...historyTopics, ...counselTopics];
  } else if (guided && lastIntent === 'bleeding_counsel') {
    priority = ['bleeding_safety', 'explanation', 'alternatives', ...historyTopics, ...counselTopics];
  } else if (guided && lastIntent === 'bleeding_safety') {
    priority = ['explanation', 'alternatives', ...historyTopics, ...counselTopics];
  } else if (guided && /\b(?:pola haid|perubahan haid|perdarahan|periods? (?:might |can |may )?change|changes? to my periods?|bleeding patterns?)\b/u.test(speech)
      && candidates.some(item => ['bleeding_counsel', 'bleeding_safety'].includes(item.intent))) {
    priority = ['bleeding_counsel', 'bleeding_safety', 'alternatives', 'explanation', ...historyTopics];
  } else if (guided && lastIntent === 'concerns') {
    priority = [...counselTopics, ...historyTopics];
  } else if ((done?.explain || explainedInDialogue) && !used.has('consent')) {
    priority = ['consent', ...counselTopics, ...historyTopics];
  } else if (lastIntent === 'consent') {
    priority = ['bleeding_safety', 'pain_plan', 'companion', ...historyTopics, ...counselTopics];
  } else if (hasAsked(openingTopics.slice(1)) || hasAsked(historyTopics)) {
    priority = [...historyTopics, ...counselTopics];
  }

  if (!guided) priority = [...openingTopics, ...Object.keys(neutralHistory), 'explanation', 'consent'];
  const rank = new Map();
  priority.forEach(intent => { if (!rank.has(intent)) rank.set(intent, rank.size); });
  const ordered = candidates.sort((a, b) => (rank.get(a.intent) ?? rank.size) - (rank.get(b.intent) ?? rank.size));
  const unique = new Map();
  for (const item of ordered) {
    if (!unique.has(item.intent)) unique.set(item.intent, item);
  }
  return [...unique.values()].slice(0, 5);
}

export async function sendPatient(caseData, { text, intent, model = defaultModel, language, context, accessToken, signal } = {}) {
  signal?.throwIfAborted();
  const fallback = () => resolveLocal(caseData, { text, intent, language, context });
  if (intent || !accessToken || !text?.trim() || requestsGameAnswer(text) || text.length > maxPatientText
    || localIntents(caseData, { text, context })[0] === 'greeting') return fallback();

  const deadline = AbortSignal.timeout(12000);
  const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  try {
    const response = await fetch('/api/patient', {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        caseId: caseData.id, text, model, language,
        context: {
          lastIntent: context?.lastIntent,
          lastSpeech: typeof context?.lastSpeech?.text === 'string' ? context.lastSpeech.text.slice(0, maxPatientText) : undefined,
          intentCounts: context?.intentCounts,
        },
      }),
      signal: requestSignal,
    });
    if (!response.ok) return fallback();
    const data = await response.json();
    signal?.throwIfAborted();
    const intents = cleanIntents(caseData, data.topicIds);
    if (data.source === 'ai' && intents?.length) {
      return patientReply(caseData, { text, language, intents, source: 'ai', context });
    }
    return fallback();
  } catch {
    signal?.throwIfAborted();
    return fallback();
  }
}
