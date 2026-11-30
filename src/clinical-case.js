export const pair = (id, en) => [id, en];

export function step(id, label, observation, instruction, options = {}) {
  const { response = observation, practice = instruction, requires = [], pose = 'neutral', ...data } = options;
  return {
    id,
    label: label[0], labelEn: label[1],
    observation: observation[0], observationEn: observation[1],
    response: response[0], responseEn: response[1],
    why: instruction[0], whyEn: instruction[1],
    practice: practice[0], practiceEn: practice[1],
    requires, pose, ...data,
  };
}

export function group(id, domain, title, actions) {
  return { id, domain, title: title[0], titleEn: title[1], actions };
}

export function ref(title, href) {
  return { title, href };
}

export function video(title, id) {
  return ref('Geeky Medics · ' + title, 'https://www.youtube.com/watch?v=' + id);
}

export function question(prompt, answer, keywords = []) {
  return { prompt, answer, keywords };
}

export function createCase({
  id, track, title, room, background, sprite, focus = title, patient, age, dob, complaint,
  opening, brief, equipment, groups, questions, references, simulation, affectedSide,
}) {
  const topics = {
    identity: question(
      pair('Boleh sebutkan nama lengkap dan tanggal lahir?', 'Could you confirm your full name and date of birth?'),
      pair('Nama saya ' + patient + '. Tanggal lahir saya ' + dob[0] + '.', 'I’m ' + patient + '. My date of birth is ' + dob[1] + '.'),
    ),
    symptoms: question(pair('Apa yang membawa Anda ke sini hari ini?', 'What brings you in today?'), opening),
    explanation: question(
      pair('Saya akan menjelaskan pemeriksaannya terlebih dahulu.', 'I’ll explain the examination first.'),
      pair('Baik, Dok. Saya mau tahu apa yang akan dilakukan.', 'All right. I’d like to know what you’ll do.'),
    ),
    consent: question(
      pair('Setelah penjelasan tadi, apakah Anda bersedia diperiksa?', 'After that explanation, are you happy to be examined?'),
      pair('Ya, saya bersedia. Saya akan bilang kalau ingin berhenti.', 'Yes. I’ll let you know if I want to stop.'),
    ),
    ...questions,
  };
  return {
    id, kind: 'exam', track, title: title[0], titleEn: title[1], room: room[0], roomEn: room[1],
    background, sprite, focus: focus[0], focusEn: focus[1], name: patient, age,
    complaint: complaint[0], complaintEn: complaint[1], opening: opening[0], openingEn: opening[1],
    brief: brief[0], briefEn: brief[1], equipment, groups, references, simulation, affectedSide,
    topics: Object.fromEntries(Object.entries(topics).map(([key, value]) => [
      key, { id: [value.answer[0]], en: [value.answer[1]], keywords: value.keywords },
    ])),
    suggestions: Object.entries(topics).map(([intent, value]) => ({
      intent, id: value.prompt[0], en: value.prompt[1],
      coach: !['identity', 'symptoms', 'explanation', 'consent'].includes(intent),
    })),
  };
}

export function setup({
  equipment, position, explanation, patient, dob, intimate = false, safety = [], label = pair('Persiapan', 'Preparation'),
}) {
  return group('setup', 'communication', label, [
    step('hygiene', pair('Bersihkan tangan dan periksa alat', 'Clean hands and check equipment'),
      pair('Tangan bersih. Alat siap: ' + equipment.map(item => item[0]).join(', ') + '.',
        'Hand hygiene complete. Equipment ready: ' + equipment.map(item => item[1]).join(', ') + '.'),
      pair('Siapkan peralatan dan APD sesuai tindakan sebelum mulai.', 'Prepare appropriate equipment and PPE before starting.'), { domain: 'safety' }),
    step('introduction', pair('Perkenalkan diri dan cocokkan dua pengenal', 'Introduce yourself and confirm two identifiers'),
      pair('Identitas cocok dengan berkas pasien.', 'Identity matches the clinical record.'),
      pair('Sebutkan nama dan peran. Tanyakan nama lengkap dan tanggal lahir.', 'Give your name and role. Ask for full name and date of birth.'),
      { response: pair('Saya ' + patient + ', lahir ' + dob[0] + '.', 'I’m ' + patient + ', born ' + dob[1] + '.'), pose: 'speak' }),
    step('explain', pair('Jelaskan pemeriksaan dan hak untuk berhenti', 'Explain the examination and right to stop'),
      pair('Pasien memahami pemeriksaan dan tahu bahwa ia dapat meminta berhenti.', 'The patient understands the examination and knows they can ask to stop.'),
      explanation, { response: pair('Baik, saya mengerti.', 'All right, I understand.'), pose: 'speak' }),
    ...(intimate ? [step('chaperone', pair('Tawarkan pendamping klinis terlatih', 'Offer a trained chaperone'),
      pair('Pasien menerima tawaran. Pendamping klinis terlatih hadir dan perannya dijelaskan.', 'The patient accepts. A trained chaperone is present and their role is explained.'),
      pair('Catat keputusan pasien dan identitas pendamping. Beri privasi saat berganti pakaian.', 'Document the patient’s preference and the chaperone’s identity. Offer privacy while changing.'),
      { requires: ['explain'], response: pair('Saya mau ada pendamping klinis, Dok.', 'I would like a chaperone, please.'), pose: 'speak', domain: 'safety' })] : []),
    step('consent', pair('Minta persetujuan pasien', 'Ask for consent'),
      pair('Pasien memberikan persetujuan.', 'The patient gives consent.'),
      pair('Beri kesempatan bertanya dan tunggu jawaban sebelum memulai.', 'Invite questions and wait for agreement before starting.'),
      { requires: intimate ? ['explain', 'chaperone'] : ['explain'], response: pair('Ya, saya bersedia.', 'Yes, I’m happy to go ahead.'), pose: 'speak' }),
    ...safety.map(row => ({ ...row, domain: 'safety' })),
    step('position', pair('Atur posisi dan jaga kenyamanan', 'Position the patient and ensure comfort'),
      position, pair('Jelaskan posisi yang diminta dan pastikan pasien dapat mempertahankannya dengan aman.', 'Explain the position and check that the patient can maintain it safely.'),
      { requires: ['consent', ...safety.map(row => row.id)] }),
  ]);
}

export function closing(prerequisites, summary, followUp) {
  return group('closing', 'safety', pair('Penutupan dan tindak lanjut', 'Closure and follow-up'), [
    step('summarize', pair('Sampaikan temuan dan langkah berikutnya', 'Summarise findings and next steps'),
      summary, followUp, { requires: prerequisites, pose: 'speak' }),
    step('close', pair('Pastikan pasien nyaman, rapikan alat dan catat hasil', 'Check comfort, clear equipment and document'),
      pair('Pasien nyaman. Alat ditangani sesuai prosedur dan kebersihan tangan diulang.', 'The patient is comfortable. Equipment is handled safely and hand hygiene is repeated.'),
      pair('Tawarkan waktu untuk bertanya. Jaga privasi, catat temuan dan jelaskan cara memperoleh bantuan bila ada keluhan.', 'Invite questions. Maintain privacy, document findings and explain how to seek help if symptoms arise.'),
      { requires: ['summarize'], response: pair('Baik, terima kasih, Dok.', 'All right, thank you.'), pose: 'reassured' }),
  ]);
}

export const examReady = ['hygiene', 'position'];
