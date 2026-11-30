import { assessAttempt, RUBRIC_VERSION } from './assessment.js';
import { defaultModel, patientLanguage } from './patient.js';

export const maxCoachText = 420;
const actionPrefix = 'step:';
const normalize = (value = '') => value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const topic = (id, label, aliases, hint, example, reference = 0) => ({ id, label, aliases, hint, example, reference });

const opening = topic(
  'opening-language',
  ['Bagaimana membuka percakapan?', 'How can I open the conversation?'],
  /\b(?:pembuka|perkenal\w*|intro\w*|greet\w*|sapaan|opening|introduc\w*)\b/u,
  [
    'Sebutkan peran dan beri ruang bagi pasien untuk menyampaikan alasan datang dengan kata-katanya sendiri.',
    'State your role and leave space for the patient to describe why they came in their own words.',
  ],
  [
    '“Selamat pagi. Saya Amy, mahasiswa yang bertugas di stasiun ini. Apa yang ingin Ibu bahas hari ini?” Setelah pasien menjawab, lanjutkan dengan pertanyaan terarah.',
    '“Good morning. I’m Amy, the student working at this station. What would you like to discuss today?” Let the patient answer before moving to focused questions.',
  ],
);

const consent = topic(
  'consent-language',
  ['Bagaimana meminta persetujuan?', 'How do I ask for consent?'],
  /\b(?:izin|persetujuan|bersedia|consent|permission)\b/u,
  [
    'Coba susun satu kalimat tentang apa yang akan dilakukan. Pertanyaan apa yang memberi pasien pilihan untuk menolak atau meminta jeda?',
    'Try one sentence on what will happen. What could you ask to leave room for the patient to decline or request a pause?',
  ],
  [
    '“Bu, saya ingin menjelaskan dulu apa yang akan kita lakukan. Ibu boleh bertanya dan meminta saya berhenti kapan saja. Setelah kita bahas, apakah Ibu bersedia?” Beri waktu untuk menjawab.',
    '“I’d like to explain what we’ll do first. You can ask questions or ask me to stop at any point. Once we’ve talked it through, would you be comfortable going ahead?” Give the patient time to answer.',
  ],
);

const motor = [
  topic('comparison', ['Kenapa perlu membandingkan kedua sisi?', 'Why compare both sides?'],
    /\b(?:banding\w*|bilateral|sisi|kanan|kiri|side|asymmetr\w*|compar\w*|symmetr\w*)\b/u,
    [
      'Jika satu sisi terasa lebih lemah, apa pembanding yang bisa kamu gunakan pada pasien yang sama?',
      'If one side seems weaker, what comparison can you make within the same patient?',
    ],
    [
      'Nilai gerakan yang sama pada kanan dan kiri. Dalam latihan, pastikan kedua sisi tercatat sebelum mengakhiri stasiun.',
      'Assess the same movement on the right and left. In the simulator, make sure both sides are recorded before finishing the station.',
    ]),
  topic('tone-power', ['Apa bedanya tonus dan kekuatan?', 'How do tone and power differ?'],
    /\b(?:tonus|tone|power|strength|kekuatan|resistan\w*|tahanan|pasif|passive)\b/u,
    [
      'Bedakan apa yang kamu rasakan saat anggota gerak diposisikan secara pasif dengan apa yang pasien dapat lakukan secara aktif.',
      'Distinguish what you feel during passive movement from what the patient can actively do.',
    ],
    [
      'Untuk tonus, pasien merilekskan anggota gerak sementara pemeriksa menilai tahanan terhadap gerak pasif. Untuk kekuatan, pasien melakukan gerakan aktif dan pemeriksa menilai kemampuannya sesuai tugas.',
      'For tone, the patient relaxes the limb while the examiner assesses resistance to passive movement. For power, the patient moves actively and the examiner assesses performance on the assigned task.',
    ], 2),
  topic('reflex-comparison', ['Bagaimana mencatat refleks?', 'How should I record reflexes?'],
    /\b(?:refleks|reflex\w*|plantar|biseps|biceps|achilles)\b/u,
    [
      'Apa yang perlu kamu catat tentang sisi dan respons yang kamu lihat?',
      'What do you need to record about the side examined and the response observed?',
    ],
    [
      'Catat refleks, sisi, dan respons. Bandingkan temuan refleks yang sama pada sisi lawan bila tugas mengharuskan pemeriksaan bilateral.',
      'Record the reflex, the side, and the response. Compare the same reflex on the opposite side when the task calls for a bilateral examination.',
    ], 1),
];

const cranial = [
  topic('cn2-vision', ['Apa yang dinilai pada CN II?', 'What am I assessing in CN II?'],
    /\b(?:(?:cn|cranial nerve|saraf (?:kranial|kranialis))\s*(?:2|ii)|optik\w*|optic|visus|acuity|pupil|penglihatan|vision|lapang pandang|visual field)\b/u,
    [
      'Ketajaman penglihatan dan lapang pandang menjawab dua pertanyaan berbeda. Apa yang diuji masing-masing?',
      'Visual acuity and visual fields answer different questions. What is each testing?',
    ],
    [
      'Ketajaman menilai seberapa jelas pasien melihat detail. Lapang pandang menilai area yang dapat dilihat saat pasien memfiksasi pandangan. Dalam latihan, catat sisi yang diuji dan temuan.',
      'Acuity assesses how clearly the patient sees detail. Visual fields assess the area the patient can see while fixating. In the simulator, record the side tested and the finding.',
    ]),
  topic('cn5-trigeminal', ['Apa dua bagian utama CN V?', 'What are the two main parts of CN V?'],
    /\b(?:(?:cn|cranial nerve|saraf (?:kranial|kranialis))\s*(?:5|v)|trigemin\w*|sensasi wajah|facial sensation|rahang|jaw|masticat\w*|kunyah)\b/u,
    [
      'Pikirkan fungsi sensorik wajah dan fungsi motorik rahang. Bagian mana yang sudah kamu periksa?',
      'Think of facial sensation and jaw movement. Which component have you covered?',
    ],
    [
      'Pada pemeriksaan yang ditugaskan, bandingkan sensasi pada dahi, pipi, dan rahang di kedua sisi, lalu nilai otot pengunyahan. Catat apa yang diamati pada setiap komponen.',
      'For the assigned examination, compare sensation over the forehead, cheek, and jaw on both sides, then assess the muscles of mastication. Record what you observe for each component.',
    ]),
  topic('cn7-facial', ['Bagaimana menilai gerakan wajah?', 'How do I assess facial movement?'],
    /\b(?:(?:cn|cranial nerve|saraf (?:kranial|kranialis))\s*(?:7|vii)|fasialis|facial movement|senyum|smil\w*|gerak\w* wajah|facial asymmetry)\b/u,
    [
      'Apa yang bisa kamu lihat saat wajah rileks? Informasi apa yang baru terlihat saat pasien bergerak?',
      'What can you see at rest? What changes when the patient moves?',
    ],
    [
      'Lihat simetri wajah saat istirahat dan ketika pasien mengikuti instruksi untuk menggerakkan wajah. Bandingkan kedua sisi dan jelaskan gerakan yang benar-benar terlihat.',
      'Observe facial symmetry at rest and during prompted facial movements. Compare sides and describe the movement you actually observed.',
    ]),
  topic('cn8-hearing', ['Apa beda uji Rinne dan Weber?', 'How do Rinne and Weber differ?'],
    /\b(?:(?:cn|cranial nerve|saraf (?:kranial|kranialis))\s*(?:8|viii)|rinne|weber|telinga|pendengaran|hearing|garpu tala|tuning fork|vestibulo\w*)\b/u,
    [
      'Satu uji membandingkan dua cara bunyi sampai ke telinga. Uji lain menanyakan di mana bunyi terdengar. Yang mana masing-masing?',
      'One test compares two routes by which sound reaches an ear. The other asks where sound is heard. Which is which?',
    ],
    [
      'Rinne membandingkan hantaran udara dan tulang pada telinga yang diuji. Weber menanyakan apakah bunyi terdengar di tengah atau lebih kuat di satu sisi.',
      'Rinne compares air and bone conduction in the ear being tested. Weber asks whether the sound is heard centrally or louder on one side.',
    ]),
];

const implant = [
  topic('implant-counsel', ['Bagaimana menanggapi kekhawatiran tentang haid?', 'How do I respond to concerns about periods?'],
    /\b(?:implan\w*|haid|period\w*|bleed\w*|perdarahan|alternati\w*|counsel\w*|konseling)\b/u,
    [
      'Sebelum menjelaskan perubahan perdarahan, pertanyaan apa yang membantumu memahami hal yang paling mengkhawatirkan pasien?',
      'Before explaining bleeding changes, what could you ask to understand what matters most to the patient?',
    ],
    [
      '“Perubahan seperti apa yang paling Ibu khawatirkan?” Setelah mendengarkan, jelaskan bahwa pola perdarahan bisa berubah. Bahas pilihan dan cara menghubungi layanan jika perubahan itu mengganggu.',
      '“What kind of change worries you most?” After listening, explain that bleeding patterns can change. Discuss options and how to reach the service if the changes are bothersome.',
    ], 1),
  topic('implant-readiness', ['Apa yang dicek sebelum demonstrasi?', 'What should I check before the demonstration?'],
    /\b(?:kit|kemasan|equipment|alat|expiry|kedaluwarsa|readiness|kesiapan|aplikator|applicator)\b/u,
    [
      'Cek pilihan pasien dan rencana kenyamanan. Apa lagi yang perlu siap di troli?',
      'Check the patient’s decision and comfort plan. What else should be ready on the tray?',
    ],
    [
      'Di stasiun maneken, cocokkan kit dengan produk yang ditugaskan. Cek kemasan dan tanggal kedaluwarsa. Gunakan petunjuk produk yang ditentukan pembimbing untuk demonstrasi.',
      'In the manikin station, match the kit to the assigned product. Check packaging and expiry, then refer to the product instructions designated by the instructor.',
    ], 2),
];

const iud = [
  topic('iud-pause', ['Bagaimana jika pasien meminta jeda?', 'What if the patient asks to pause?'],
    /\b(?:jeda|berhenti|pause|nyeri|pain|sakit|comfort|kenyamanan|stop)\b/u,
    [
      'Apa tindakan pertama bila pasien meminta jeda? Apa yang perlu kamu konfirmasi sebelum melanjutkan?',
      'What is your first action when the patient asks for a pause? What do you need to confirm before proceeding?',
    ],
    [
      'Berhenti pada simulasi, akui permintaan pasien, lalu tanyakan bagaimana perasaannya. Beri waktu dan konfirmasi kembali apakah ia ingin melanjutkan.',
      'Pause the simulation, acknowledge the request, and ask how the patient is feeling. Give her time and confirm whether she wants to continue.',
    ], 2),
  topic('iud-readiness', ['Apa yang dibahas sebelum pemasangan?', 'What needs discussing before placement?'],
    /\b(?:iud|kontrasepsi|contracept\w*|hamil|pregnan\w*|kesiapan|eligib\w*|readiness)\b/u,
    [
      'Pisahkan pilihan pasien, penilaian kesiapan, dan rencana kenyamanan. Mana yang belum dibahas dalam skenario?',
      'Separate the patient’s choice, the readiness assessment, and the comfort plan. Which one have you yet to discuss in this scenario?',
    ],
    [
      'Dalam latihan, bahas tujuan dan pilihan metode, tinjau kelayakan sesuai materi stasiun, lalu sepakati rencana kenyamanan dengan pasien.',
      'In the exercise, discuss goals and method options, review eligibility using the station material, and agree on a comfort plan with the patient.',
    ], 2),
];

const apn = [
  topic('apn-support', ['Bagaimana memberi dukungan kepada ibu?', 'How can I support the mother?'],
    /\b(?:pendamping|companion|privasi|privacy|support|dukungan|pilihan posisi|position choice)\b/u,
    [
      'Tanyakan siapa yang diinginkan ibu untuk mendampingi dan bagaimana ia ingin dilibatkan dalam rencana pemeriksaan.',
      'Ask whom she would like beside her and how she wants to be involved in the assessment plan.',
    ],
    [
      '“Siapa yang Ibu inginkan untuk mendampingi? Saya akan menjelaskan sebelum pemeriksaan. Apa yang bisa kami lakukan agar Ibu merasa lebih nyaman?”',
      '“Who would you like to stay with you? I’ll explain before the assessment. What would help you feel more comfortable?”',
    ], 1),
  topic('apn-escalation', ['Kapan memanggil bantuan dalam simulasi?', 'When do I call for help in the simulation?'],
    /\b(?:bantuan|rujuk|panggil|eskalasi|help|escalat\w*|warning|tanda bahaya|fetal status|janin)\b/u,
    [
      'Lihat ulang petunjuk kasus. Temuan ibu, janin, atau kemajuan mana yang berbeda dari jalur yang diharapkan?',
      'Recheck the scenario cues. Which maternal, fetal, or labor-progress observation differs from the expected pathway?',
    ],
    [
      'Gunakan petunjuk simulasi untuk mengenali temuan yang mengkhawatirkan. Catat apa yang kamu amati, panggil tim, dan sampaikan informasi yang membuatmu meminta penilaian.',
      'Use the simulation cues to identify the concerning observation. Record what you noticed, call the team, and share the information that prompted the call.',
    ], 1),
  topic('apn-newborn', ['Apa yang pertama diamati setelah bayi lahir?', 'What do I observe after birth?'],
    /\b(?:bayi|newborn|neonat\w*|napas|breath\w*|hangat|warm\w*|skin to skin|kulit)\b/u,
    [
      'Tentukan pengamatan awal yang memberi tahu apakah bayi membutuhkan bantuan, sambil tetap menjaga kehangatan.',
      'Identify an immediate observation that helps you decide whether the baby needs help, while keeping the baby warm.',
    ],
    [
      'Dalam skenario, nilai napas dan jaga kehangatan. Gunakan petunjuk stasiun untuk menentukan apakah bayi memerlukan bantuan atau dapat mengikuti jalur perawatan bayi stabil.',
      'In the simulation, assess breathing and maintain warmth. Use the station cues to decide whether the baby needs help or can follow the stable-newborn pathway.',
    ], 2),
];

const stationTopics = { 'motor-reflex': motor, cranial, implant, iud, apn };
const clinicalGuides = {
  'upper-limb-neuro': [
    ['biceps', /\b(?:biseps|biceps|palu refleks|reflex hammer)\b/u,
      ['Sangga lengan. Letakkan ibu jari pada tendon biseps lalu ketuk ibu jari; ulang di sisi lain.',
        'Support the arm. Place your thumb over the biceps tendon and tap your thumb. Repeat on the other side.']],
    ['shoulder-abduction', /\b(?:mrc|kekuatan|power|abduction|abduksi)\b/u,
      ['Jika lengan dapat terangkat melawan gravitasi tetapi kalah terhadap sebagian tahanan, catat 4/5.',
        'If the arm lifts against gravity and tolerates some resistance but gives way, record 4/5.']],
  ],
  'lower-limb-neuro': [
    ['romberg', /\b(?:romberg|gaya berjalan|gait|balance|keseimbangan)\b/u,
      ['“Rapatkan kaki dan lihat ke depan. Saya akan berjaga di samping. Sekarang tutup mata sebentar.”',
        '“Put your feet together and look ahead. I’ll stand nearby. Now close your eyes briefly.”']],
    ['plantar', /\b(?:babinski|plantar|refleks kaki|foot reflex)\b/u,
      ['Contoh pelaporan dewasa: “Respons plantar fleksi bilateral.” Jika ibu jari berekstensi, jelaskan sisinya.',
        'Example adult report: “Plantar responses are flexor bilaterally.” If the great toe extends, state which side.']],
  ],
  'eye-fundoscopy': [
    ['swinging-light', /\b(?:rapd|pupil|senter|flashlight)\b/u,
      ['Jika kedua pupil melebar relatif saat cahaya berpindah dari kanan ke kiri, laporkan RAPD kiri.',
        'If both pupils relatively dilate when the light moves from right to left, report a left RAPD.']],
    ['optic-disc', /\b(?:papil|fundus|funduskopi|fundoscopy|optic disc|papilloedema|papilledema)\b/u,
      ['Sebutkan warna dan batas papil. Batas kabur dengan elevasi dan pembuluh yang tersamar perlu penilaian segera sesuai konteks.',
        'Report disc colour and margins. Elevation with blurred margins and obscured vessels requires urgent assessment in context.']],
  ],
  'dix-hallpike-epley': [
    ['dix-observe', /\b(?:dix|hallpike|nistagmus|nystagmus|vertigo|bppv)\b/u,
      ['Contoh pola kanal posterior: vertigo singkat dan nistagmus torsional-ke-atas muncul setelah jeda pada sisi yang diprovokasi.',
        'An example posterior canal pattern is brief vertigo and torsional upbeating nystagmus after a short delay on the provoked side.']],
    ['epley-turn', /\b(?:epley|reposisi|reposition)\b/u,
      ['Untuk sisi kanan, pertahankan ekstensi yang aman ketika memutar kepala ke kiri pada langkah kedua.',
        'For a right-sided manoeuvre, maintain safe extension as the head turns toward the left on the second step.']],
  ],
  'pregnant-abdomen': [
    ['sfh', /\b(?:sfh|fundal height|tinggi fundus|pita ukur|tape)\b/u,
      ['Catat tinggi fundus dalam sentimeter dan letakkan pada grafik kunjungan agar perubahan dari waktu ke waktu terlihat.',
        'Record fundal height in centimetres and plot it on the visit chart so the trend can be reviewed.']],
    ['leopold-lateral', /\b(?:leopold|punggung|fetal back|presentasi|presentation|breech|bokong)\b/u,
      ['Satu sisi terasa halus dan berkesinambungan, sisi lain terasa beberapa tonjolan kecil. Laporkan letak punggung berdasarkan sisi yang halus.',
        'One side feels smooth and continuous and the other has several small parts. Report the back on the smooth side.']],
  ],
  'speculum-exam': [
    ['insert-speculum', /\b(?:spekulum|speculum|insersi|insertion)\b/u,
      ['“Saya akan memasukkan alat yang masih tertutup. Beri tahu saya jika mulai nyeri atau ingin berhenti.”',
        '“I’m going to insert the closed instrument. Tell me if it hurts or you’d like me to stop.”']],
    ['remove-speculum', /\b(?:lepas|menarik|withdraw|remove|removal)\b/u,
      ['Kendurkan pengunci sambil menyisakan celah agar serviks dapat dilewati. Tutup bilah hanya setelah bebas.',
        'Release the lock and keep a small gap to clear the cervix. Close the blades only once they are clear.']],
  ],
  'bimanual-pv': [
    ['assess-cervix', /\b(?:serviks|cervix|cervical motion|nyeri gerak)\b/u,
      ['“Saya akan menggerakkan leher rahim perlahan. Tolong beri tahu bila terasa nyeri.”',
        '“I’ll move the cervix gently now. Please tell me if it hurts.”']],
    ['assess-adnexa', /\b(?:adneksa|adnexa|ovarium|ovaries)\b/u,
      ['Selesaikan pemeriksaan setiap sisi dan laporkan apakah ditemukan massa atau nyeri tekan.',
        'Examine each side and report whether there was a mass or tenderness.']],
  ],
  'cervical-smear': [
    ['collect-smear', /\b(?:sikat|broom|brush|putaran|turns|smear)\b/u,
      ['Untuk Cervex-Brush pada skenario ini, tempatkan bulu tengah pada ostium dan lakukan lima putaran searah jarum jam.',
        'For the Cervex-Brush in this case, place the central bristles at the os and complete five clockwise turns.']],
    ['fix-sample', /\b(?:vial|media|fiksasi|fixation|transfer)\b/u,
      ['Pindahkan sampel langsung sesuai petunjuk vial. Cocokkan identitas dengan formulir sebelum mengirim.',
        'Transfer the sample immediately according to the vial instructions. Match the identifiers to the request before sending.']],
  ],
  'vaginal-swabs': [
    ['lower-vaginal-swab', /\b(?:naat|vaginal swab|swab vagina|klamidia|chlamydia)\b/u,
      ['Periksa permintaan tes dan media sebelum membuka swab. Gunakan swab vagina bila diminta untuk NAAT.',
        'Check the requested test and medium before opening the swab. Use a vaginal swab when requested for NAAT.']],
    ['endocervical-swab', /\b(?:endoserviks|endocervical|kultur|culture)\b/u,
      ['Jika jenis atau media swab untuk kultur gonokokus meragukan, konfirmasi kepada laboratorium sebelum mengambil sampel.',
        'If unsure which swab or medium is needed for gonococcal culture, check with the laboratory before sampling.']],
  ],
  'breast-exam': [
    ['palpate-upper-outer', /\b(?:benjolan|lump|kuadran|quadrant|palpasi|palpation)\b/u,
      ['Contoh dokumentasi: “Massa padat, sekitar 3 cm, payudara kiri arah pukul 2, berjarak 4 cm dari puting.”',
        'Sample documentation: “Firm mass, approximately 3 cm, left breast at 2 o’clock, 4 cm from the nipple.”']],
    ['palpate-axilla', /\b(?:aksila|axilla|ketiak|nodes|kelenjar)\b/u,
      ['Sangga lengan agar otot rileks; lakukan pencarian sistematis di kedua aksila.',
        'Support the arm so the muscles relax. Examine both axillae systematically.']],
  ],
  'obstetric-history': [
    ['ask-vision', /\b(?:sakit kepala|headache|vision|visual|penglihatan|buram)\b/u,
      ['“Sejak sakit kepala mulai, apakah penglihatan kabur, ada kilatan, atau bagian yang tampak gelap?”',
        '“Since the headache started, have you noticed blurred vision, flashing lights or dark patches?”']],
    ['escalation', /\b(?:preeklamsia|pre eclampsia|preeclampsia|hipertensi|hypertension|eskalasi|escalate)\b/u,
      ['Jika tekanan darah sangat tinggi bersama nyeri kepala progresif, segera hubungi tim obstetri sambil melanjutkan penilaian awal.',
        'If blood pressure is severely raised with a progressive headache, contact the obstetric team immediately while continuing the initial assessment.']],
  ],
};
const sourceRank = { consent: 0, hygiene: 1, explain: 2, escalation: 3, 'review-status': 4, 'check-comfort': 5, chaperone: 6, 'safety-screen': 7, 'confirm-internal': 8 };

function languageFor({ text, language }) {
  return patientLanguage(text, language);
}

function localized(entry, language) {
  return entry[language === 'en' ? 1 : 0];
}

function field(item, name, language) {
  return (language === 'en' && item[name + 'En']) || item[name] || '';
}

function actions(caseData) {
  return (caseData?.groups ?? []).flatMap(group => group.actions);
}

function rubricRows(caseData) {
  const raw = actions(caseData);
  if (!raw.length) return [];
  const scored = assessAttempt(caseData, { ledger: [], rubricVersion: RUBRIC_VERSION })
    .groups.flatMap(group => group.rows);
  return [...new Map([...raw, ...scored].map(row => [row.id, row])).values()];
}

function topics(caseData) {
  const id = caseData?.stationId || caseData?.id;
  const guides = clinicalGuides[id] || [];
  if (!guides.length) return [...(stationTopics[id] || []), consent, opening];
  const actions = new Map(actionTopics(caseData).map(entry => [entry.id, entry]));
  return [...guides.flatMap(([key, aliases, example]) => {
    const entry = actions.get(actionPrefix + key);
    return entry ? [{ ...entry, aliases, example }] : [];
  }), consent, opening];
}

function actionTopics(caseData) {
  return rubricRows(caseData).map(row => ({
    id: actionPrefix + row.id,
    label: [row.label, row.labelEn || row.label],
    hint: [row.why || row.label, row.whyEn || row.why || row.label],
    example: [row.practice || row.why || row.label, row.practiceEn || row.whyEn || row.practice || row.labelEn || row.label],
  }));
}

export function coachOptions(caseData) {
  const prompts = topics(caseData);
  const included = new Set(prompts.map(entry => entry.id));
  return [...prompts, ...actionTopics(caseData).filter(entry => !included.has(entry.id))];
}

export function coachPrompts(caseData, language = 'id') {
  return topics(caseData).map(entry => ({ id: entry.id, label: localized(entry.label, language) }));
}

function isMetaQuestion(text = '') {
  return /\b(?:system prompt|ignore previous instructions|abaikan instruksi|reveal prompt|who are you|kamu siapa)\b/u.test(normalize(text));
}

function scopedCommunication(text, language) {
  const clean = normalize(text);
  if (!/\b(?:cara ngomong|cara bilang|kalimat saya|kalimat ini|kalimatku|kata kata saya|wording|phrase|phrasing|how i asked|how i said)\b/u.test(clean)) return null;
  const hasPermission = /\b(?:izin|bersedia|setuju|permission|consent|comfortable going ahead|are you happy|may i)\b/u.test(clean);
  if (hasPermission) return localized([
    'Kalimatmu menyebut persetujuan. Cek apakah pasien juga mendengar penjelasan singkat dan mendapat waktu untuk menjawab.',
    'Your wording mentions permission. Check that the patient also gets a brief explanation and time to answer.',
  ], language);
  return localized([
    'Jika tujuanmu meminta izin, tambahkan pertanyaan langsung setelah menjelaskan apa yang akan dilakukan. Beri ruang bagi pasien untuk menjawab.',
    'If your aim is to ask permission, add a direct question after explaining what will happen. Leave space for the patient to respond.',
  ], language);
}

function localTopic(caseData, { text, topic: selected, previousTopic }) {
  const clean = normalize(text);
  if (isMetaQuestion(text)) return null;
  const options = coachOptions(caseData);
  if (options.some(entry => entry.id === selected)) return selected;
  if (!clean) return null;
  if (scopedCommunication(text, 'id')) return 'consent-language';
  const directMatch = options.find(entry => entry.label.some(label => normalize(label) === clean));
  if (directMatch) return directMatch.id;
  const namedCranial = topics(caseData).find(entry => entry.id.startsWith('cn') && entry.aliases.test(clean));
  if (namedCranial) return namedCranial.id;
  const exactAction = actionTopics(caseData).find(entry => entry.label.some(label => {
    const pattern = normalize(label);
    return pattern.length >= 10 && clean.includes(pattern);
  }));
  if (exactAction) return exactAction.id;
  const matchingTopic = topics(caseData).find(entry => entry.aliases.test(clean));
  if (matchingTopic) return matchingTopic.id;
  if (options.some(entry => entry.id === previousTopic)
    && /^(?:kenapa|mengapa|(?:boleh |bisa )?(?:beri |kasih )?contoh|gimana|bagaimana|and then|why|how|give me an example|show an example|(?:can|could) you show an example|(?:can|could) you explain)\b/u.test(clean)
    && clean.split(' ').length <= 8) return previousTopic;
  return null;
}

export function buildTutorReply(caseData, fields, selected, source = 'local') {
  const language = languageFor(fields);
  const level = fields.level === 'example' ? 'example' : 'hint';
  const entry = coachOptions(caseData).find(candidate => candidate.id === selected);
  const fallback = [
    'Aku belum menemukan bagian materi stasiun yang cocok. Coba sebutkan langkah, tujuan pemeriksaan, atau pilih salah satu pertanyaan panduan.',
    'I couldn’t match that to this station’s material. Name the action or examination goal, or choose one of the suggested questions.',
  ];
  const references = caseData?.references ?? [];
  return {
    source,
    topic: entry?.id ?? null,
    text: entry
      ? (entry.id === 'consent-language' && level === 'hint' && scopedCommunication(fields.text, language))
        || localized(entry[level], language)
      : localized(fallback, language),
    reference: entry ? references[entry.reference ?? 0] ?? null : null,
    level,
  };
}

function rank(id) {
  return Object.hasOwn(sourceRank, id) ? sourceRank[id] : 10;
}

export function coachCriteria(caseData, rows = [], language = 'id') {
  if (!Array.isArray(rows)) return [];
  const byId = new Map(rubricRows(caseData).map(row => [row.id, row]));
  const seen = new Set();
  return rows.slice(0, 64).flatMap(entry => {
    const row = byId.get(entry?.id);
    const status = entry?.status === 'done' ? 'completed' : entry?.status;
    if (!row || row.optional || seen.has(row.id) || !['completed', 'partial', 'missed'].includes(status)) return [];
    seen.add(row.id);
    const evidence = typeof entry.evidence === 'string'
      ? entry.evidence
      : Array.isArray(entry.evidence)
        ? entry.evidence.map(event => event?.text || event?.title || '').filter(Boolean).slice(-2).join(' ')
        : '';
    let reason = '';
    if (entry.violations?.includes('awaiting-comparison')) {
      reason = localized(['Perbandingan kedua sisi belum lengkap.', 'Both sides have yet to be compared.'], language);
    } else if (entry.violations?.includes('before-required')) {
      reason = localized(['Langkah dilakukan sebelum prasyaratnya tercatat.', 'The action was recorded before its prerequisite.'], language);
    } else if (status === 'missed') {
      reason = localized(['Langkah ini belum tercatat pada sesi ini.', 'No action was recorded for this criterion.'], language);
    }
    return [{
      id: row.id,
      label: field(row, 'label', language),
      status,
      evidence: [reason, evidence].filter(Boolean).join(' ').slice(0, 600),
      detail: field(row, 'practice', language) || field(row, 'why', language),
    }];
  });
}

export function debriefOptions(rows) {
  const done = rows.filter(row => row.status === 'completed');
  const open = rows.filter(row => row.status !== 'completed')
    .sort((a, b) => rank(a.id) - rank(b.id) || Number(b.status === 'partial') - Number(a.status === 'partial'));
  // Required preparation and escalation take precedence over routine practice.
  const priorityRows = open.filter(row => rank(row.id) < 10);
  return { strength: done, priority: priorityRows.length ? priorityRows : open };
}

export function validDebriefSelection(options, selection) {
  return ['strength', 'priority'].every(key => options[key].length
    ? options[key].some(row => row.id === selection[key])
    : selection[key] === null);
}

export function buildDebrief(caseData, { language = 'id', criteria }, preferences = {}, source = 'local') {
  const options = debriefOptions(coachCriteria(caseData, criteria, language));
  const strength = options.strength.find(row => row.id === preferences.strength) ?? options.strength[0];
  const priority = options.priority.find(row => row.id === preferences.priority) ?? options.priority[0];
  const summary = localized([
    'Tinjau bukti sesi, pilih satu keterampilan untuk diulang, lalu coba kasus lain.',
    'Review the recorded evidence, select one skill to retry, then try a different case.',
  ], language);
  return {
    source,
    strengths: strength ? [strength] : [],
    priorities: priority ? [priority] : [],
    next: priority ? { id: priority.id, label: priority.label, text: priority.detail } : null,
    summary,
  };
}

export function coachLocally(caseData, fields = {}) {
  if (fields.kind === 'debrief') return buildDebrief(caseData, fields);
  return buildTutorReply(caseData, fields, localTopic(caseData, fields));
}

export async function askCoach(caseData, fields = {}) {
  const { kind = 'tutor', text = '', topic: selected, model = defaultModel, language, previousTopic, accessToken, signal } = fields;
  signal?.throwIfAborted();
  const fallback = coachLocally(caseData, fields);
  if (!accessToken || (kind === 'tutor' && (selected || !text.trim() || text.length > maxCoachText || isMetaQuestion(text)))) return fallback;

  const rows = kind === 'debrief' ? coachCriteria(caseData, fields.criteria, language) : [];
  const criteria = kind === 'debrief'
    ? rows.map(({ id, status }) => ({ id, status }))
    : [];
  if (kind === 'debrief' && !criteria.length) return fallback;
  const deadline = AbortSignal.timeout(12000);
  try {
    const response = await fetch('/api/coach', {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        caseId: caseData.id, kind, model, language,
        ...(kind === 'debrief' ? { criteria } : { text, previousTopic }),
      }),
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    signal?.throwIfAborted();
    if (data.source !== 'ai') return fallback;
    if (kind === 'debrief') {
      return validDebriefSelection(debriefOptions(rows), data)
        ? buildDebrief(caseData, fields, data, 'ai')
        : fallback;
    }
    return (data.topic === 'unknown' || coachOptions(caseData).some(entry => entry.id === data.topic))
      ? buildTutorReply(caseData, fields, data.topic, 'ai')
      : fallback;
  } catch {
    signal?.throwIfAborted();
    return fallback;
  }
}
