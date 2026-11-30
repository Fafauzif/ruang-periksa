/**
 * Bilingual, authored cases. Patient replies and clinical observations are fixed.
 * The clinically supervised procedure stations rehearse decisions and sequencing.
 */

function action(id, label, labelEn, observation, observationEn, why, whyEn, options = {}) {
  const { pose = 'neutral', response, responseEn, practice, practiceEn, ...flags } = options;
  return {
    id, label, labelEn, observation, observationEn, why, whyEn, pose,
    response: response ?? observation,
    responseEn: responseEn ?? observationEn,
    practice: practice ?? why,
    practiceEn: practiceEn ?? whyEn,
    ...flags,
  };
}

const group = (id, title, titleEn, actions) => ({ id, title, titleEn, actions });
const replies = (id, en) => ({ id: Array.isArray(id) ? id : [id], en: Array.isArray(en) ? en : [en] });
const ask = (intent, id, en, coach = false) => ({ intent, id, en, coach });
const ref = (title, href) => ({ title, href });

const sides = [
  { side: 'left', id: 'kiri', en: 'left', affected: false },
  { side: 'right', id: 'kanan', en: 'right', affected: true },
];

function bilateral(id, test, make) {
  return sides.map(side => {
    const [observation, observationEn, why, whyEn, options] = make(side);
    return action(`${id}-${side.side}`, `${test[0]} · ${side.id}`, `${test[1]} · ${side.en}`,
      observation, observationEn, why, whyEn, { side: side.side, ...options });
  });
}

function tone(id, test) {
  return bilateral(id, test, ({id: sideId, en, affected}) => [
    affected ? `Tahanan gerak pasif meningkat di ${sideId}.` : `Tonus di ${sideId} dalam batas yang diharapkan pada simulasi.`,
    affected ? `Increased resistance to passive movement on the ${en}.` : `Expected tone on the ${en}.`,
    'Bandingkan tonus pada kedua sisi dengan pasien dalam posisi rileks.',
    'Compare tone on both sides while the patient is relaxed.',
    { pose: 'effort', response: 'Saya coba lemaskan, Dok.', responseEn: 'I’ll try to relax it.' },
  ]);
}

function power(id, test, rightGrade) {
  return bilateral(id, test, ({id: sideId, en, affected}) => [
    `Kekuatan ${sideId} ${affected ? rightGrade : 5}/5 (skala MRC).`,
    `${en === 'left' ? 'Left' : 'Right'} power ${affected ? rightGrade : 5}/5 on the MRC scale.`,
    'Bandingkan gerakan yang sama dan catat tingkat kekuatan untuk masing-masing sisi.',
    'Compare the same movement side to side and record each side’s power grade.',
    { pose: id.includes('wrist') || id.includes('finger') ? 'hand' : 'effort',
      response: affected ? 'Saya bisa gerakkan, tapi menahan dorongan lebih susah.' : 'Bisa, Dok.',
      responseEn: affected ? 'I can move it, but pushing back is harder.' : 'I can do that.',
      practice: 'Jelaskan gerakan terlebih dahulu. Perhatikan kualitas usaha dan bandingkan gerakan yang sama di kedua sisi.',
      practiceEn: 'Explain the movement first. Observe the effort and compare equivalent movements on both sides.' },
  ]);
}

function tendon(id, test) {
  return bilateral(id, test, ({id: sideId, en, affected}) => [
    `Refleks ${sideId} ${affected ? '3+ (lebih kuat)' : '2+'}.`,
    `${en === 'left' ? 'Left' : 'Right'} reflex ${affected ? '3+ (brisker)' : '2+'}.`,
    'Simetri dan pola beberapa refleks lebih informatif daripada satu angka.',
    'Side-to-side differences and patterns across reflexes tell you more than a single grade.',
    { pose: 'reflex', response: 'Saya coba rileks, Dok.', responseEn: 'I’ll relax.' },
  ]);
}

const motor = {
  id: 'motor-reflex',
  room: 'Poli Saraf',
  affectedSide: 'right',
  title: 'Pemeriksaan motorik dan refleks',
  titleEn: 'Motor and reflex examination',
  name: 'Ibu Mira',
  age: 52,
  complaint: 'Lengan dan tungkai kanan terasa lemah sejak beberapa bulan lalu.',
  complaintEn: 'Right arm and leg weakness for several months.',
  brief: 'Ibu Mira datang untuk kunjungan tindak lanjut. Keluhan utama: lengan dan tungkai kanan lemah. Lakukan pemeriksaan motorik dan refleks, termasuk perbandingan kanan dan kiri.',
  briefEn: 'Mira is here for a follow-up. Her chief complaint is right arm and leg weakness. Examine motor function and reflexes, comparing right and left.',
  opening: 'Pagi, Dok. Saya datang untuk kontrol. Tangan dan kaki kanan saya masih terasa lemah.',
  openingEn: 'Morning, Doctor. I’m here for a follow-up. My right arm and leg still feel weak.',
  kind: 'exam',
  topics: {
    identity: replies('Nama saya Mira Rahmawati, usia 52 tahun. Tanggal lahir saya 4 September 1974.', 'I’m Mira Rahmawati, 52. My date of birth is 4 September 1974.'),
    occupation: replies('Saya bekerja sebagai penjahit dari rumah.', 'I work from home as a tailor.'),
    symptoms: replies('Tangan dan kaki kanan saya terasa lebih lemah. Sisi kiri terasa seperti biasa.', 'My right arm and leg feel weaker. My left side feels as usual.'),
    wrong_side: replies('Yang lemah sisi kanan, Dok, bukan kiri.', 'It’s the right side that’s weak, Doctor, not the left.'),
    laterality: replies('Yang lemah sisi kanan, Dok. Sisi kiri bisa saya gerakkan seperti biasa.', 'It’s the right side that’s weak. I can move the left side normally.'),
    onset: replies('Mulainya sekitar enam bulan lalu, waktu saya dirawat karena stroke. Belakangan tidak ada kelemahan yang baru.', 'It began about six months ago, when I was admitted with a stroke. There hasn’t been any new weakness lately.'),
    pain: replies('Tidak nyeri. Kadang terasa kaku, terutama di tangan kanan.', 'It doesn’t hurt. It does feel stiff sometimes, especially in my right hand.'),
    function: replies('Saya lebih lambat memasang kancing dan perlu berpegangan kalau naik tangga.', 'I’m slower at doing up buttons and I hold the rail on the stairs.'),
    history: replies('Saya pernah dirawat karena stroke sekitar enam bulan lalu. Saya datang untuk kontrol dan masih ikut latihan pemulihan.', 'I was in hospital with a stroke about six months ago. This is a follow-up and I’m still doing rehabilitation.'),
    medications: replies('Saya minum obat dari dokter dan membawa daftar obat untuk kontrol. Nama semuanya saya tidak hafal.', 'I take my prescribed medicines and brought a list for the visit. I don’t remember all the names.'),
    explanation: replies('Baik, jadi Dokter akan melihat gerakan lengan dan kaki saya, ya?', 'So you’ll be checking how my arms and legs move?'),
    consent: replies('Ya, saya bersedia. Kalau saya perlu istirahat, saya akan bilang.', 'Yes, that’s fine. I’ll tell you if I need a break.'),
  },
  suggestions: [
    ask('identity', 'Boleh saya konfirmasi nama dan tanggal lahir Ibu?', 'Could I confirm your name and date of birth?'),
    ask('symptoms', 'Apa keluhan utama Ibu hari ini?', 'What is your main concern today?'),
    ask('onset', 'Sejak kapan tangan dan kaki kanan Ibu terasa lemas?', 'When did your right arm and leg start to feel weak?', true),
    ask('pain', 'Apakah ada bagian yang nyeri?', 'Is anything painful?', true),
    ask('function', 'Kegiatan sehari-hari apa yang terasa lebih sulit?', 'Which daily activities are harder now?', true),
    ask('explanation', 'Saya ingin memeriksa gerakan, kekuatan, dan refleks lengan serta kaki Ibu.', 'I’d like to examine the movement, strength, and reflexes in your arms and legs.'),
    ask('consent', 'Setelah penjelasan tadi, apakah Ibu bersedia diperiksa?', 'After that explanation, are you happy for me to examine you?'),
  ],
  groups: [
    group('setup', 'Persiapan dan inspeksi', 'Preparation and inspection', [
      action('hygiene', 'Bersihkan tangan dan siapkan alat', 'Clean hands and prepare equipment', 'Alat pemeriksaan siap.', 'Examination equipment is ready.', 'Kesiapan alat dan kebersihan tangan adalah bagian dari pemeriksaan.', 'Preparation and hand hygiene are part of the exam.'),
      action('introduction', 'Perkenalkan diri dan konfirmasi identitas', 'Introduce yourself and confirm identity', 'Identitas pasien terkonfirmasi.', 'Patient identity is confirmed.', 'Konfirmasi identitas sebelum pemeriksaan.', 'Confirm identity before starting.'),
      action('explain', 'Jelaskan tujuan pemeriksaan', 'Explain the examination', 'Pasien memahami apa yang akan dilakukan.', 'The patient understands what will happen.', 'Jelaskan pemeriksaan dengan kata yang dapat dipahami pasien.', 'Describe the examination in language the patient can understand.', { pose: 'speak' }),
      action('consent', 'Konfirmasi kesediaan pasien', 'Confirm consent', 'Pasien memberikan persetujuan.', 'The patient gives consent.', 'Tunggu respons yang jelas sebelum melanjutkan.', 'Wait for a clear response before proceeding.', { pose: 'speak', requires: ['explain'] }),
      action('position', 'Cek kenyamanan dan posisi aman', 'Check comfort and safe positioning', 'Pasien duduk dengan penyangga dan siap mengikuti instruksi.', 'The patient is supported in a seated position and ready to follow instructions.', 'Siapkan pemeriksaan bilateral sambil menjaga privasi dan kenyamanan.', 'Arrange bilateral examination while preserving privacy and comfort.', { requires: ['consent'] }),
      action('inspect', 'Inspeksi lengan dan tungkai', 'Inspect arms and legs', 'Lengan kanan lebih jarang bergerak spontan. Tidak terlihat fasikulasi.', 'The right arm moves less spontaneously. No visible fasciculations.', 'Amati postur, massa otot dan gerakan spontan sebelum uji terarah.', 'Observe posture, muscle bulk, and spontaneous movement before focused testing.'),
      action('drift', 'Amati pronator drift', 'Observe pronator drift', 'Lengan kanan berpronasi dan turun perlahan. Lengan kiri bertahan.', 'The right arm pronates and drifts down. The left arm holds position.', 'Perhatikan perubahan posisi setiap lengan, bukan sekadar apakah pasien mampu mengangkatnya.', 'Observe how each arm changes position, beyond whether the patient can lift it.', { pose: 'effort', requires: ['consent'] }),
    ]),
    group('tone', 'Tonus', 'Tone', [
      ...tone('tone-arm', ['Nilai tonus lengan', 'Assess arm tone']),
      ...tone('tone-leg', ['Nilai tonus tungkai', 'Assess leg tone']),
    ]),
    group('upper', 'Kekuatan lengan', 'Arm power', [
      ...power('shoulder-abduction', ['Uji abduksi bahu', 'Test shoulder abduction'], 4),
      ...power('elbow-flexion', ['Uji fleksi siku', 'Test elbow flexion'], 4),
      ...power('elbow-extension', ['Uji ekstensi siku', 'Test elbow extension'], 4),
      ...power('wrist-extension', ['Uji ekstensi pergelangan tangan', 'Test wrist extension'], 4),
      ...power('finger-abduction', ['Uji abduksi jari tangan', 'Test finger abduction'], 4),
    ]),
    group('lower', 'Kekuatan tungkai', 'Leg power', [
      ...power('hip-flexion', ['Uji fleksi panggul', 'Test hip flexion'], 4),
      ...power('knee-flexion', ['Uji fleksi lutut', 'Test knee flexion'], 4),
      ...power('knee-extension', ['Uji ekstensi lutut', 'Test knee extension'], 4),
      ...power('ankle-dorsiflexion', ['Uji dorsifleksi pergelangan kaki', 'Test ankle dorsiflexion'], 4),
      ...power('ankle-plantarflexion', ['Uji plantarfleksi pergelangan kaki', 'Test ankle plantarflexion'], 4),
    ]),
    group('reflexes', 'Refleks', 'Reflexes', [
      ...tendon('biceps', ['Nilai refleks biseps', 'Assess biceps reflex']),
      ...tendon('brachioradialis', ['Nilai refleks brakioradialis', 'Assess brachioradialis reflex']),
      ...tendon('triceps', ['Nilai refleks triseps', 'Assess triceps reflex']),
      ...tendon('patellar', ['Nilai refleks patela', 'Assess patellar reflex']),
      ...tendon('achilles', ['Nilai refleks Achilles', 'Assess Achilles reflex']),
      ...bilateral('plantar', ['Amati respons plantar', 'Observe plantar response'], ({affected}) => [
        affected ? 'Ibu jari kaki kanan berekstensi.' : 'Jari kaki kiri berfleksi.',
        affected ? 'The right great toe extends.' : 'The left toes flex.',
        'Catat respons plantar berdasarkan gerakan jari yang terlihat.',
        'Record the plantar response based on the visible toe movement.',
        { pose: 'reflex' },
      ]),
    ]),
    group('closing', 'Penutupan', 'Closure', [
      action('safety-check', 'Tinjau keamanan mobilisasi', 'Check mobility safety', 'Pasien memilih tetap duduk. Penilaian berdiri tidak diperlukan untuk tugas ini.', 'The patient prefers to remain seated. Standing is outside this task.', 'Sesuaikan pemeriksaan tambahan dengan tugas dan risiko jatuh.', 'Match additional testing to the task and the fall risk.', { optional: true }),
      action('finish-explain', 'Beri tahu pasien bahwa pemeriksaan selesai', 'Tell the patient the examination is complete', 'Pemeriksaan selesai dan pasien tetap nyaman.', 'The exam is complete and the patient remains comfortable.', 'Akhiri pemeriksaan dengan komunikasi yang jelas.', 'Close the examination with clear communication.', { pose: 'speak' }),
      action('thank', 'Ucapkan terima kasih', 'Thank the patient', 'Pasien merasa dihargai.', 'The patient feels acknowledged.', 'Berterima kasih atas waktu dan kerja sama pasien.', 'Thank the patient for their time and cooperation.', { pose: 'speak' }),
      action('clean-up', 'Rapikan alat dan bersihkan tangan', 'Put equipment away and clean hands', 'Alat dirapikan dan kebersihan tangan dilakukan.', 'Equipment is cleared and hand hygiene is complete.', 'Tutup pemeriksaan dengan pengelolaan alat dan kebersihan tangan.', 'Complete equipment care and hand hygiene at the end.'),
    ]),
  ],
  references: [
    ref('Merck Manual · Motor system and muscle strength', 'https://www.merckmanuals.com/professional/neurologic-disorders/neurologic-examination/how-to-assess-muscle-strength'),
    ref('Merck Manual · Reflexes', 'https://www.merckmanuals.com/professional/neurologic-disorders/neurologic-examination/how-to-assess-reflexes'),
    ref('Geeky Medics · Upper limb neurological examination', 'https://geekymedics.com/upper-limb-neurological-examination/'),
    ref('Geeky Medics · Lower limb neurological examination', 'https://geekymedics.com/lower-Limb-Neurological-examination/'),
  ],
};

const procedureOpening = [
  ask('identity', 'Boleh saya konfirmasi nama Ibu?', 'May I confirm your name?'),
  ask('symptoms', 'Apa yang ingin Ibu bicarakan hari ini?', 'What would you like to discuss today?'),
  ask('concerns', 'Apa yang paling Ibu khawatirkan?', 'What worries you most?', true),
];

const procedureConsent = ask('consent', 'Setelah penjelasan ini, apakah Ibu bersedia melanjutkan?',
  'After that explanation, would you like to proceed?');

const phaseResults = {
  preferences: ['Preferensi pasien sudah digali.', 'The patient’s preferences have been explored.'],
  explain: ['Pasien mendapat penjelasan sebelum memutuskan.', 'The patient receives an explanation before deciding.'],
  'check-eligibility': ['Riwayat dan kelayakan metode ditinjau dengan pembimbing.', 'History and method eligibility reviewed with the supervisor.'],
  consent: ['Pasien menerima penjelasan dan menyatakan bersedia.', 'The informed patient agrees to proceed.'],
  hygiene: ['Area latihan rapi. Kebersihan tangan dan kesiapan alat sudah diperiksa.', 'The practice area is prepared. Hand hygiene and equipment readiness have been checked.'],
  'select-equipment': ['Kit yang sesuai dan petunjuk produk diperiksa bersama pembimbing.', 'The appropriate kit and product instructions are checked with the supervisor.'],
  'plan-pain': ['Pasien dan petugas menyepakati cara memberi tanda jika butuh jeda.', 'The patient and clinician agree on a signal if she needs a pause.'],
  assessment: ['Penilaian persiapan dilakukan pada maneken sesuai arahan pembimbing.', 'The pre-placement assessment is rehearsed on the manikin with the supervisor.'],
  supervised: ['Tahap demonstrasi maneken dilalui bersama pembimbing.', 'The manikin demonstration phase is completed with the supervisor.'],
  'verify-placement': ['Kedua ujung batang implan latihan teraba pada maneken.', 'Both ends of the practice implant are palpable on the manikin.'],
  'check-comfort': ['Pada skenario ini pasien nyaman dan tidak menyampaikan keluhan baru.', 'In this scenario, the patient is comfortable and reports no new concerns.'],
  aftercare: ['Pasien tahu cara merawat diri dan menghubungi layanan jika diperlukan.', 'The patient understands self-care and how to contact the service if needed.'],
  support: ['Privasi dijaga dan pendamping pilihan ibu diikutsertakan.', 'Privacy is protected and the mother’s chosen companion is included.'],
  'second-stage': ['Tim meninjau kala dua bersama ibu dan memastikan posisi nyaman.', 'The team reviews the second stage with the mother and checks that she is comfortable.'],
  'review-status': ['Hasil pengamatan ibu, janin dan kemajuan persalinan dicatat.', 'Maternal, fetal, and labor-progress observations are recorded.'],
  escalation: ['Tim menyepakati temuan yang memicu panggilan bantuan.', 'The team agrees which findings would trigger a call for help.'],
  readiness: ['Tim dan perlengkapan untuk asuhan ibu serta bayi siap.', 'The team and supplies for maternal and newborn care are ready.'],
  newborn: ['Bayi skenario bernapas spontan. Kain basah diganti dan kehangatannya dijaga saat kontak kulit ke kulit.', 'The simulated newborn is breathing spontaneously. The wet towel is replaced and the newborn is kept warm during skin-to-skin care.'],
  maternal: ['Pemantauan fase plasenta dan kondisi ibu tercatat.', 'Placental-stage monitoring and maternal status are recorded.'],
  'continue-care': ['Rencana pemantauan awal ibu dan bayi disampaikan saat serah terima.', 'The early observation plan for mother and baby is included in handover.'],
  document: ['Dokumentasi dan rencana tindak lanjut siap ditinjau.', 'The documentation and follow-up plan are ready for review.'],
};

const dialogueIntents = {
  preferences: ['symptoms', 'history'],
  explain: ['explanation'],
  consent: ['consent'],
};

function step(id, label, labelEn, why, whyEn, requires = []) {
  return action(id, label, labelEn, ...phaseResults[id], why, whyEn, { requires, dialogueIntents: dialogueIntents[id] });
}
const prepare = step('hygiene', 'Siapkan area, kebersihan tangan dan alat', 'Prepare the area, hand hygiene, and equipment',
  'Cek kesiapan, kebersihan, integritas kemasan, dan protokol sebelum tahap prosedur.',
  'Check readiness, cleanliness, packaging integrity, and the protocol before the procedure.');
const placementPrerequisites = ['consent', 'hygiene', 'check-eligibility', 'plan-pain', 'select-equipment'];
const consent = step('consent', 'Konfirmasi keputusan dan persetujuan', 'Confirm the decision and obtain consent',
  'Beri waktu untuk bertanya dan minta persetujuan sebelum prosedur.',
  'Allow time for questions and obtain consent before the procedure.', ['explain']);
const eligibility = step('check-eligibility', 'Tinjau kemungkinan hamil dan kelayakan metode', 'Check pregnancy status and method eligibility',
  'Keputusan untuk lanjut bergantung pada riwayat dan kriteria kelayakan yang berlaku.',
  'Proceeding depends on the history and current eligibility criteria.');
const reproductivePolicy = ref('Kementerian Kesehatan RI · Permenkes No. 2 Tahun 2025 tentang Penyelenggaraan Upaya Kesehatan Reproduksi',
  'https://jdih.kemkes.go.id/documents/peraturan-menteri-kesehatan-nomor-2-tahun-2025');
const contraception = [
  reproductivePolicy,
  ref('CDC · U.S. Selected Practice Recommendations for Contraceptive Use, 2024', 'https://www.cdc.gov/mmwr/volumes/73/rr/rr7303a1.htm'),
];

const implant = {
  id: 'implant',
  room: 'Laboratorium Keterampilan',
  title: 'Latihan pemasangan implan',
  titleEn: 'Implant placement rehearsal',
  name: 'Ibu Sari',
  age: 29,
  complaint: 'Kunjungan konseling dan pemasangan implan kontrasepsi.',
  complaintEn: 'Contraceptive implant counseling and placement visit.',
  brief: 'Latih pemasangan implan etonogestrel satu batang pada maneken dengan pembimbing. Tandai lokasi di atas otot triseps, latih jalur tepat di bawah kulit, lalu pastikan kedua ujung batang teraba.',
  briefEn: 'Rehearse single-rod etonogestrel implant placement on a manikin with your instructor. Mark the site over the triceps, practise the subdermal track, then confirm both ends of the rod by palpation.',
  opening: 'Saya ingin KB yang tidak perlu diingat setiap hari. Bisa dijelaskan dulu, Dok?',
  openingEn: 'I’d like birth control I don’t have to remember every day. Could you tell me about it first?',
  kind: 'procedure',
  topics: {
    identity: replies('Saya Sari Adiningsih, usia 29 tahun.', 'I’m Sari Adiningsih, 29.'),
    symptoms: replies('Saya ingin belajar tentang implan sebagai pilihan KB jangka panjang.', 'I’d like to learn about the implant as a longer-term option.'),
    concerns: replies([
      'Saya khawatir kalau pola haid berubah. Apa yang bisa saya lakukan kalau itu mengganggu?',
      'Yang paling saya pikirkan itu perubahan haid, Dok. Saya ingin tahu kapan perlu menghubungi klinik.',
    ], [
      'I’m worried my periods might change. What if that bothers me?',
      'Changes to my periods are still my main concern. I’d like to know when to call the clinic.',
    ]),
    history: replies('Saya sudah membawa catatan riwayat kesehatan dan kontrasepsi untuk dibahas dengan petugas.', 'I brought my health and contraception records to review with the clinician.'),
    explanation: replies(['Baik, boleh jelaskan manfaat dan perubahan haid yang mungkin terjadi?',
      'Saya paham garis besarnya. Yang masih ingin saya tanyakan ialah perubahan haid.'],
    ['Could you explain the benefits and the period changes I might notice?',
      'I understand the outline. I’d still like to ask about changes to my periods.']),
    bleeding_counsel: {
      ...replies(['Baik. Kalau hanya flek ringan atau haid tidak datang, itu bisa terjadi. Saya akan menghubungi klinik kalau perubahan itu mengganggu.',
        'Jadi haid bisa berubah dengan pola yang berbeda-beda. Kalau sulit saya jalani, saya bisa membicarakannya lagi.'],
      ['I understand that light spotting or missing a period can happen. I’ll call the clinic if a change bothers me.',
        'So bleeding changes vary. If they’re hard to live with, I can come back and talk it over.']),
      keywords: ['pola haid', 'perubahan haid', 'perdarahan tidak teratur', 'irregular periods', 'irregular bleeding', 'bleeding pattern'],
    },
    bleeding_safety: replies('Baik, saya akan menghubungi klinik kalau perdarahannya banyak, lama, atau mengganggu kegiatan. Saya boleh datang lebih awal kalau tidak merasa sehat, ya?',
      'I’ll call the clinic if the bleeding is heavy, lasts a long time or interrupts my day. I can ask for help sooner if I feel unwell, right?'),
    alternatives: { ...replies('Baik. Kalau tidak cocok, saya bisa kembali untuk membicarakan cara KB lain.',
      'I understand. If the implant doesn’t suit me, I can come back to discuss other types of birth control.'),
      keywords: ['cara kb lain', 'metode lain', 'pilihan lain', 'alternatives', 'other options', 'other methods', 'remove the implant'] },
    consent: replies('Setelah membahas manfaat, risiko, dan alternatifnya, saya memilih implan.', 'After discussing the benefits, risks, and alternatives, I’d like the implant.'),
  },
  suggestions: [
    ...procedureOpening,
    ask('history', 'Sebelumnya Ibu pernah memakai metode KB apa?', 'Which birth control methods have you used before?', true),
    ask('explanation', 'Saya akan jelaskan cara kerja implan, pilihan lain, dan apa yang mungkin Ibu rasakan.',
      'I’ll explain how the implant works, what other options you have, and what you might notice.'),
    ask('bleeding_counsel', 'Pola haid bisa berubah setelah pemasangan. Flek ringan atau haid tidak datang bisa terjadi.',
      'Bleeding patterns can change after insertion. You may have light spotting or miss a period.', true),
    ask('bleeding_safety', 'Jika perdarahan banyak atau berkepanjangan, atau terasa mengganggu, hubungi klinik untuk diperiksa.',
      'If bleeding is heavy or prolonged, or if it bothers you, contact the clinic for an assessment.', true),
    ask('alternatives', 'Kalau implan tidak cocok, mari bicarakan apakah Ibu ingin mempertahankannya atau memilih metode lain.',
      'If the implant doesn’t suit you, we can discuss whether you’d like to keep it or consider another method.', true),
    procedureConsent,
  ],
  groups: [
    group('setup', 'Konseling dan kesiapan', 'Counseling and readiness', [
      step('preferences', 'Gali tujuan dan preferensi kontrasepsi', 'Ask about contraceptive goals and preferences',
        'Tanyakan alasan memilih implan, pengalaman metode sebelumnya, serta kekhawatiran pasien.',
        'Ask why the patient is considering the implant, about prior methods, and about her concerns.'),
      step('explain', 'Bahas manfaat, alternatif, dan perubahan perdarahan', 'Discuss benefits, alternatives, and bleeding changes',
        'Terangkan bahwa pola perdarahan dapat berubah dan implan tidak melindungi dari infeksi menular seksual.',
        'Explain that bleeding patterns may change and that the implant does not protect against sexually transmitted infections.'),
      eligibility, consent,
    ]),
    group('procedure', 'Persiapan dan simulasi', 'Preparation and simulation', [
      prepare,
      step('select-equipment', 'Pilih kit implan dan periksa petunjuk produk', 'Select the implant kit and check product instructions',
        'Cocokkan produk, aplikator, kedaluwarsa, dan perlengkapan dengan protokol. Alat dan langkah dapat berbeda menurut jenis implan.',
        'Check the product, applicator, expiry, and supplies against the protocol. Tools and steps can vary by implant type.'),
      step('plan-pain', 'Bahas anestesi lokal dan kenyamanan', 'Plan local anesthesia and comfort',
        'Cek alergi yang relevan dan sepakati cara pasien meminta jeda sebelum demonstrasi.',
        'Check relevant allergies and agree how the patient can request a pause before the demonstration.'),
      step('supervised', 'Latih pemasangan implan di maneken', 'Rehearse implant placement on the manikin',
        'Titik latihan berada di atas triseps lengan nondominan, sekitar 8–10 cm ke arah bahu dari epikondilus medial dan 3–5 cm ke posterior dari lekukan biseps–triseps. Latih jalur tepat di bawah kulit dengan pembimbing.',
        'The practice site is over the triceps of the non-dominant arm, about 8–10 cm proximal to the medial epicondyle and 3–5 cm posterior to the biceps–triceps groove. Rehearse just beneath the skin with your instructor.',
        placementPrerequisites),
      step('verify-placement', 'Raba kedua ujung batang implan', 'Palpate both ends of the implant',
        'Pastikan kedua ujung batang segera teraba. Jika batang tidak teraba, hentikan latihan dan minta pembimbing menilai lokasi sebelum melanjutkan.',
        'Confirm both ends of the rod are palpable immediately. If the rod cannot be felt, stop the exercise and ask your instructor to assess its location before continuing.', ['supervised']),
    ]),
    group('closing', 'Penutupan', 'Closure', [
      step('aftercare', 'Bahas perawatan luka dan kapan kembali', 'Discuss wound care and when to return',
        'Tinjau perawatan tempat pemasangan, rencana kontrasepsi tambahan bila diperlukan, dan cara menghubungi layanan jika ada masalah.',
        'Review site care, back-up contraception if appropriate, and how to contact the service if problems arise.', ['verify-placement']),
      step('document', 'Dokumentasikan prosedur dan konseling', 'Document the procedure and counseling',
        'Catat produk, lokasi, hasil verifikasi, persetujuan, dan rencana tindak lanjut sesuai sistem setempat.',
        'Record the product, site, placement check, consent, and follow-up plan per the local system.', ['verify-placement']),
    ]),
  ],
  references: [
    ...contraception,
    ref('FDA · NEXPLANON prescribing information', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021529s028lbl.pdf'),
  ],
};

const iud = {
  id: 'iud',
  room: 'Laboratorium Keterampilan',
  title: 'Latihan pemasangan IUD',
  titleEn: 'IUD placement rehearsal',
  name: 'Ibu Nisa',
  age: 31,
  complaint: 'Kunjungan konseling dan pemasangan IUD.',
  complaintEn: 'IUD counseling and placement visit.',
  brief: 'Latih pemasangan AKDR tembaga tipe T pada maneken. Gunakan ukuran rongga dari model untuk mengatur pembatas. Hentikan saat Ibu Nisa meminta jeda, lalu lanjutkan hanya setelah ia menyatakan siap.',
  briefEn: 'Rehearse T-shaped copper IUD placement on a manikin. Use the model’s sounding measurement to set the depth stop. Stop when Nisa asks for a pause and resume only after she agrees she is ready.',
  opening: 'Saya sedang mempertimbangkan IUD. Kalau terasa nyeri, boleh minta berhenti sebentar?',
  openingEn: 'I’m considering an IUD. If it hurts, can I ask you to pause?',
  kind: 'procedure',
  topics: {
    identity: replies('Saya Nisa Lestari, usia 31 tahun.', 'I’m Nisa Lestari, 31.'),
    symptoms: replies('Saya datang untuk membahas pilihan IUD. Saat ini tidak ada keluhan lain.', 'I’m here to talk through IUD options. I don’t have other concerns today.'),
    concerns: replies('Saya khawatir tentang nyeri. Saya ingin tahu pilihan yang tersedia sebelum memutuskan.', 'I’m nervous about pain. I’d like to hear my options before I decide.'),
    history: replies('Saya membawa catatan siklus dan riwayat kesehatan untuk membantu pengecekan.', 'I brought my cycle and health records to help with your checks.'),
    explanation: replies('Baik. Tolong beri tahu saya kapan proses akan dimulai.', 'Okay. Please let me know before you start.'),
    pain_plan: { ...replies('Kalau saya mengangkat tangan, tolong berhenti dulu. Saya juga ingin membahas pilihan untuk mengurangi nyeri.',
      'Please pause if I raise my hand. I’d also like to discuss options for pain relief.'),
      keywords: ['jeda', 'pengelolaan nyeri', 'obat pereda nyeri', 'pain relief', 'signal', 'pause'] },
    consent: replies('Setelah memahami pilihan dan rencana penanganan nyeri, saya mau melanjutkan. Kalau perlu jeda, saya akan bilang.', 'I’d like to go ahead after discussing the options and pain plan. I’ll let you know if I need a pause.'),
  },
  suggestions: [
    ...procedureOpening,
    ask('history', 'Bagaimana pengalaman Ibu dengan kontrasepsi atau pemeriksaan sebelumnya?',
      'What has your experience of contraception or previous examinations been like?', true),
    ask('explanation', 'Saya akan jelaskan prosedur dan kapan Ibu bisa meminta kami berhenti.',
      'I’ll explain the procedure and how you can tell us to stop.'),
    ask('pain_plan', 'Mari sepakati tanda untuk meminta jeda dan bahas pilihan pengelolaan nyeri.',
      'Let’s agree on a signal for a pause and discuss what can help with pain.', true),
    procedureConsent,
  ],
  groups: [
    group('setup', 'Konseling dan kesiapan', 'Counseling and readiness', [
      step('preferences', 'Tanyakan tujuan dan pilihan IUD', 'Ask about goals and IUD preferences',
        'Cocokkan pembahasan dengan tujuan pasien dan pilihan alat yang tersedia.',
        'Match counseling to the patient’s goals and the available devices.'),
      step('explain', 'Jelaskan prosedur, alternatif, dan hak meminta jeda', 'Explain the procedure, alternatives, and the right to pause',
        'Gunakan bahasa yang mudah dipahami dan beri ruang untuk pertanyaan tanpa menekan keputusan.',
        'Use plain language and leave room for questions and an unpressured decision.'),
      eligibility,
      step('plan-pain', 'Sepakati rencana penanganan nyeri', 'Agree on a pain-management plan',
        'Bahas pengalaman, kekhawatiran, pilihan penanganan nyeri yang tersedia, dan sinyal untuk jeda.',
        'Discuss prior experiences, preferences, pain-management options, and a signal to pause.'),
      consent,
    ]),
    group('procedure', 'Persiapan dan simulasi', 'Preparation and simulation', [
      prepare,
      step('select-equipment', 'Pilih IUD dan perlengkapan yang sesuai', 'Select the appropriate IUD and supplies',
        'Periksa jenis alat, integritas kemasan, instruksi pabrik, dan kesiapan perlengkapan sesuai protokol.',
        'Check device type, packaging integrity, manufacturer instructions, and equipment readiness per protocol.'),
      step('assessment', 'Nilai posisi uterus dan ukur rongga maneken', 'Assess uterine position and sound the manikin',
        'Tinjau posisi uterus melalui pemeriksaan bimanual dan inspeksi serviks. Dekati fundus tanpa memaksa. Hasil 7 cm adalah ukuran model pada skenario ini.',
        'Review uterine position with bimanual examination and cervical inspection. Approach the fundus without forcing. This scenario’s model measures 7 cm.', ['hygiene', 'consent']),
      step('supervised', 'Latih pemasangan AKDR di maneken', 'Rehearse IUD placement on the manikin',
        'Sesuaikan pembatas dengan ukuran yang diperoleh dari model. Saat pasien meminta jeda, hentikan, nilai keluhan, dan konfirmasi persetujuan sebelum melanjutkan.',
        'Set the depth stop to the measurement taken from the model. When the patient asks for a pause, stop, assess discomfort and confirm consent before resuming.',
        [...placementPrerequisites, 'assessment']),
      step('check-comfort', 'Cek kenyamanan setelah demonstrasi', 'Check comfort after the demonstration',
        'Pada model ini panduan panjang benang adalah 3 cm dari ostium luar. Tanyakan nyeri atau pusing, lalu minta penilaian pembimbing jika keluhan menetap.',
        'This model’s guide shows 3 cm of thread beyond the external os. Ask about pain or dizziness. Ask your instructor to assess persistent symptoms.', ['supervised']),
    ]),
    group('closing', 'Penutupan', 'Closure', [
      step('aftercare', 'Bahas perubahan yang mungkin terjadi dan kapan mencari bantuan', 'Discuss expected changes and when to seek care',
        'Jelaskan kemungkinan perubahan perdarahan sesuai metode, gejala yang perlu dinilai, dan kontak layanan.',
        'Explain possible bleeding changes by method, symptoms to have assessed, and how to contact the service.', ['check-comfort']),
      step('document', 'Catat perangkat dan rencana tindak lanjut', 'Record the device and follow-up plan',
        'Dokumentasikan alat, tindakan, kenyamanan pasien, konseling dan akses tindak lanjut.',
        'Document the device, procedure, patient comfort, counseling, and follow-up access.', ['check-comfort']),
    ]),
  ],
  references: [
    ...contraception,
    ref('CDC · Intrauterine contraception and placement', 'https://www.cdc.gov/contraception/hcp/usspr/intrauterine-contraception.html'),
    ref('FDA · Paragard Classic copper IUD prescribing information', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/018680s077lbl.pdf'),
  ],
};

const apn = {
  id: 'apn',
  room: 'Laboratorium Keterampilan',
  title: 'Asuhan Persalinan Normal',
  titleEn: 'Normal childbirth care rehearsal',
  name: 'Ibu Lila',
  age: 27,
  complaint: 'Kontraksi teratur menjelang persalinan cukup bulan.',
  complaintEn: 'Regular contractions near term.',
  brief: 'Latih asuhan persalinan normal pada maneken. Siapkan perlengkapan ibu dan bayi, lalu latih pengeringan, penilaian napas, dan penjagaan suhu bayi baru lahir.',
  briefEn: 'Rehearse normal childbirth care on a manikin. Prepare maternal and newborn equipment, then practise drying, breathing assessment and keeping the newborn warm.',
  opening: 'Kontraksinya semakin teratur. Saya ingin pasangan saya boleh mendampingi.',
  openingEn: 'The contractions are becoming more regular. I’d like my partner to stay with me.',
  kind: 'procedure',
  topics: {
    identity: replies('Saya Lila Herman, usia 27 tahun.', 'I’m Lila Herman, 27.'),
    symptoms: replies('Kontraksinya makin teratur sejak beberapa jam lalu.', 'The contractions have become more regular over the past few hours.'),
    onset: replies('Kontraksi yang teratur mulai sekitar tiga jam lalu.', 'The contractions became regular about three hours ago.'),
    concerns: replies('Saya ingin tahu apa yang akan terjadi dan saya ingin pasangan menemani saya.', 'I’d like to know what will happen, and I’d like my partner with me.'),
    explanation: replies('Baik. Tolong jelaskan sebelum melakukan pemeriksaan, ya.', 'Okay. Please explain before doing an examination.'),
    companion: { ...replies('Saya ingin pasangan saya tetap di sini kalau memungkinkan.',
      'I’d like my partner to stay if possible.'), keywords: ['pendamping', 'menemani', 'companion', 'partner', 'stay with you'] },
    fetal_status: { ...replies('Ya, saya masih merasakan bayi bergerak seperti biasanya.',
      'Yes, I can still feel the baby moving as usual.'),
      keywords: ['gerak bayi', 'bayi bergerak', 'gerak janin', 'baby moving', 'fetal movements', 'kicks'] },
    consent: replies('Ya, setelah dijelaskan saya bersedia. Saya ingin tetap bisa meminta jeda.', 'Yes, now that you’ve explained, I’m happy to proceed. I’d like to be able to ask for a pause.'),
  },
  suggestions: [
    ...procedureOpening,
    ask('onset', 'Kapan kontraksi mulai teratur?', 'When did the contractions become regular?', true),
    ask('fetal_status', 'Apakah bayi bergerak seperti biasanya?', 'Is the baby moving as usual?', true),
    ask('companion', 'Siapa yang Ibu ingin dampingi selama persalinan?', 'Who would you like with you during labour?', true),
    ask('explanation', 'Saya akan jelaskan penilaian ibu dan bayi sebelum memulai.', 'I’ll explain how I’ll check on you and the baby before we start.'),
    procedureConsent,
  ],
  groups: [
    group('setup', 'Asuhan awal', 'Initial care', [
      step('support', 'Pastikan privasi dan tawarkan pendamping pilihan ibu', 'Provide privacy and offer the mother’s chosen companion',
        'Pendampingan dan komunikasi tetap penting sepanjang persalinan.',
        'Support and communication matter throughout labor.'),
      step('explain', 'Jelaskan rencana penilaian dan preferensi ibu', 'Explain the assessment plan and ask about preferences',
        'Ajak ibu terlibat dalam pilihan dan jelaskan penilaian yang direncanakan.',
        'Involve the mother in decisions and explain the assessment plan.'),
      consent,
      prepare,
      step('review-status', 'Tinjau kondisi ibu, janin, dan kemajuan persalinan', 'Review maternal status, fetal status, and labor progress',
        'Gunakan alat pencatatan setempat. Nilai kondisi ibu dan janin dalam konteks tahap persalinan.',
        'Use the local documentation tool and evaluate maternal and fetal status in the context of the stage of labor.', ['consent']),
      step('escalation', 'Tetapkan kapan memanggil bantuan', 'Identify when to call for help',
        'Temuan yang mengkhawatirkan pada ibu atau janin atau kemajuan yang tidak sesuai memerlukan penilaian tim.',
        'Concerning maternal or fetal findings or unexpected progress warrant team assessment.'),
    ]),
    group('procedure', 'Simulasi kelahiran dan asuhan segera', 'Simulated birth and immediate care', [
      step('readiness', 'Cek kesiapan perawatan ibu dan bayi', 'Check maternal and newborn care readiness',
        'Siapkan kain kering dan hangat, perlengkapan persalinan dan sarana resusitasi. Bahas siapa yang akan memanggil bantuan bila diperlukan.',
        'Prepare warm dry towels, birth supplies and resuscitation equipment. Agree who will call for help if needed.', ['hygiene', 'review-status']),
      step('second-stage', 'Kenali kala dua dan dukung pilihan posisi ibu', 'Recognize the second stage and support the mother’s position choice',
        'Tinjau tanda kala dua bersama pembimbing. Lindungi kenyamanan, dukung pilihan posisi dan berikan penjelasan sebelum tindakan.',
        'Review second-stage signs with the instructor. Protect comfort, support position choice, and explain before taking action.', ['review-status', 'support']),
      step('supervised', 'Jalankan alur kelahiran dengan instruktur', 'Run the birth sequence with the instructor',
        'Gunakan maneken dan protokol laboratorium, sambil melindungi privasi dan menjaga komunikasi.',
        'Use the manikin and local laboratory protocol while protecting privacy and maintaining communication.', ['consent', 'readiness', 'escalation', 'second-stage']),
      step('newborn', 'Keringkan bayi dan nilai napasnya', 'Dry the newborn and assess breathing',
        'Keringkan segera sambil memperhatikan napas. Ganti kain basah. Bila bayi stabil, lanjutkan kontak kulit ke kulit dan selimuti. Hindari pengisapan rutin. Bila bayi tidak bernapas atau megap-megap, panggil bantuan segera dan ikuti protokol resusitasi.',
        'Dry promptly while checking breathing. Replace the wet towel. If the newborn is well, keep them warm skin-to-skin. Avoid routine suction. If breathing is absent or gasping, call for help immediately and follow the resuscitation protocol.', ['supervised']),
      step('maternal', 'Pantau ibu dan fase keluarnya plasenta', 'Monitor the mother and the placental stage',
        'Tinjau perdarahan dan kondisi ibu serta ikuti protokol untuk tata laksana kala tiga.',
        'Review bleeding and maternal status and follow the local protocol for third-stage management.', ['supervised']),
    ]),
    group('closing', 'Pemantauan dan serah terima', 'Monitoring and handover', [
      step('continue-care', 'Susun pemantauan awal ibu dan bayi', 'Plan early maternal and newborn monitoring',
        'Lanjutkan observasi, dukung proses menyusui bila kondisi memungkinkan, dan serahkan informasi penting kepada tim.',
        'Continue observation, support early feeding when appropriate, and share pertinent information with the team.', ['newborn', 'maternal']),
      step('document', 'Catat asuhan dan tindak lanjut', 'Document care and follow-up',
        'Dokumentasikan waktu dan kejadian utama, hasil observasi, komunikasi, serta rencana pemantauan.',
        'Record key timings and events, observations, communication, and monitoring plans.', ['continue-care']),
    ]),
  ],
  references: [
    ref('Kementerian Kesehatan RI · Pelatihan klinik Asuhan Persalinan Normal (2024)', 'https://ditmutunakes.kemkes.go.id/index.php/detail-kurikulum-pelatihan/pelatihan-klinik-asuhan-persalinan-normal-bagi-dokter-bidan-dan-perawat-di-fasilitas-pelayanan-kesehatan/4d7a557a4e544d774d7a51744d7a677a4f4330304e544d314c5749324d7a51744d7a557a4d444d774d7a4d7a4f444d30'),
    ref('WHO · Labour Care Guide implementation resources', 'https://www.who.int/publications/i/item/9789240109346'),
    ref('WHO · Early essential newborn care, second edition', 'https://www.who.int/publications/i/item/9789290619659'),
    reproductivePolicy,
    ref('AHA/AAP · 2025 Neonatal Resuscitation guidelines', 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/neonatal-resuscitation'),
    ref('WHO · Maternal and newborn postnatal care', 'https://www.who.int/publications/i/item/9789240045989'),
  ],
};

export const extraCases = [motor, implant, iud, apn];
