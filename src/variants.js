import { cases, caseById } from './cases.js';
import { neuroVariants } from './neuro-cases.js';
import { obgynVariants } from './obgyn-cases.js';

const reply = (id, en) => ({ id: [id], en: [en] });
const response = (response, responseEn) => ({ response, responseEn });
const finding = (response, responseEn, observation, observationEn) => ({ response, responseEn, observation, observationEn });
const suggestion = (intent, id, en, coach = true) => ({ intent, id, en, coach });
const reference = (title, href) => ({ title, href });

const spriteFor = {
  'motor-reflex': 'mira',
  cranial: null,
  implant: 'sari',
  iud: 'nisa',
  apn: 'lila',
};

// Each chart keeps its station's action IDs. Only encounter facts, wording, and findings vary.
function variant(stationId, { topics, actions = {}, additionalReferences = [], ...details }) {
  const station = caseById.get(stationId);
  return {
    ...station,
    stationId,
    sprite: spriteFor[stationId] ?? station.sprite,
    ...details,
    topics: { ...station.topics, ...topics },
    groups: station.groups.map(group => ({
      ...group,
      actions: group.actions.map(row => ({
        ...row,
        ...(typeof actions === 'function' ? actions(group, row) : actions[row.id]),
      })),
    })),
    references: [...station.references, ...additionalReferences],
  };
}

function dimasMotorFindings(group, row) {
  if (row.side) {
    const left = row.side === 'left';
    const side = left ? 'kiri' : 'kanan';
    const sideEn = left ? 'Left' : 'Right';
    if (group.id === 'upper' || group.id === 'lower') {
      if (row.id === 'ankle-dorsiflexion-left') return finding(
        'Bisa saya angkat, tapi kaki saya turun begitu Dokter memberi tahanan.',
        'I can lift it, but my foot drops when you press against it.',
        'Dorsifleksi pergelangan kaki kiri 3/5 (skala MRC).',
        'Left ankle dorsiflexion is 3/5 on the MRC scale.',
      );
      return finding('Bisa, Dok.', 'I can do that.',
        `Kekuatan ${side} 5/5 (skala MRC).`, `${sideEn} power is 5/5 on the MRC scale.`);
    }
    if (group.id === 'tone') return finding(
      'Saya coba rileks, Dok.', 'I’ll try to relax.',
      `Tonus di sisi ${side} normal pada gerakan yang diuji.`, `Tone is normal on the ${row.side} for the movement tested.`,
    );
    if (row.id.startsWith('plantar-')) return finding(
      'Baik, Dok.', 'All right, Doctor.',
      `Jari kaki ${side} berfleksi.`, `${sideEn} toes flex.`,
    );
    if (group.id === 'reflexes') return finding(
      'Saya coba rileks, Dok.', 'I’ll try to relax.',
      `Refleks ${side} 2+.`, `${sideEn} reflex is 2+.`,
    );
  }
  if (row.id === 'inspect') return finding(
    'Saya buka sepatunya dulu, ya?', 'I’ll take my shoes off first.',
    'Saat duduk, kaki kiri tertahan sedikit dalam posisi menunjuk ke bawah. Tidak tampak fasikulasi.',
    'While seated, the left foot rests slightly pointed down. No fasciculations are visible.',
  );
  if (row.id === 'drift') return finding(
    'Saya bisa menahannya, Dok.', 'I can hold them there.',
    'Kedua lengan mempertahankan posisi tanpa pronasi atau drift.',
    'Both arms hold position without pronation or drift.',
  );
  if (row.id === 'safety-check') return finding(
    'Saya biasanya harus angkat lutut kiri lebih tinggi supaya ujung sepatu tidak tersangkut.',
    'I usually have to lift my left knee higher so the toe of my shoe doesn’t catch.',
    'Pasien memilih tetap duduk untuk pemeriksaan ini dan menggambarkan penyesuaian cara berjalan.',
    'The patient chooses to stay seated for this exam and describes how he adapts his gait.',
  );
}

const dimas = variant('motor-reflex', {
  id: 'motor-foot-drop',
  sprite: 'dimas',
  affectedSide: 'left',
  name: 'Pak Dimas',
  age: 43,
  complaint: 'Sulit mengangkat bagian depan kaki kiri sejak cedera lutut yang sudah ditangani.',
  complaintEn: 'Difficulty lifting the front of the left foot since a knee injury that has already been assessed.',
  brief: 'Pak Dimas kembali untuk kontrol. Keluhan utama: ujung kaki kiri mudah tersangkut saat berjalan. Lakukan pemeriksaan motorik dan refleks serta bandingkan kanan dan kiri.',
  briefEn: 'Dimas returns for follow-up. His left toes catch when he walks. Examine motor function and reflexes and compare right and left.',
  opening: 'Pagi, Dok. Ujung kaki kiri saya masih sering tersangkut kalau berjalan.',
  openingEn: 'Morning, Doctor. My left toes still catch sometimes when I walk.',
  topics: {
    identity: reply('Nama saya Dimas Haryanto, usia 43 tahun. Tanggal lahir saya 17 Juni 1983.', 'I’m Dimas Haryanto, 43. My date of birth is 17 June 1983.'),
    occupation: reply('Saya teknisi percetakan. Saat ini saya lebih banyak bekerja sambil duduk.', 'I work as a printing technician. I mostly work seated at the moment.'),
    symptoms: reply('Bagian depan kaki kiri sulit saya angkat. Lengan dan kaki kanan terasa seperti biasa.', 'It’s hard to lift the front of my left foot. My arms and right foot feel as usual.'),
    wrong_side: reply('Bagian depan kaki kiri yang sulit diangkat, Dok.', 'It’s the front of my left foot that’s hard to lift.'),
    laterality: reply('Kaki kiri, terutama bagian depan kaki. Sisi kanan terasa seperti biasa.', 'It’s the left foot, especially the front. The right side feels as usual.'),
    onset: reply('Mulainya sekitar dua bulan lalu setelah bagian luar lutut kiri terkena benturan.', 'It started about two months ago after a blow to the outside of my left knee.'),
    pain: reply('Sekarang tidak nyeri. Kadang bagian atas kaki kiri masih terasa kesemutan.', 'It doesn’t hurt now. Sometimes the top of my left foot still tingles.'),
    function: reply('Ujung sepatu kiri mudah tersangkut. Saya biasanya harus mengangkat lutut kiri lebih tinggi.', 'The toe of my left shoe catches. I usually have to lift my left knee higher.'),
    history: reply('Cedera lututnya sudah diperiksa. Ini kontrol karena saya masih sulit mengangkat ujung kaki kiri.', 'I’ve already had the knee injury assessed. This follow-up is because I’m still having trouble lifting my left toes.'),
    medications: reply('Saya tidak minum obat rutin dan tidak tahu ada alergi obat.', 'I don’t take regular medicines and don’t know of any drug allergies.'),
  },
  suggestions: [
    suggestion('identity', 'Boleh konfirmasi nama dan tanggal lahir Bapak?', 'Could I confirm your name and date of birth?', false),
    suggestion('symptoms', 'Apa keluhan utama Bapak hari ini?', 'What is your main concern today?', false),
    suggestion('onset', 'Sejak kapan kaki kiri sulit diangkat?', 'When did you first have trouble lifting your left foot?'),
    suggestion('pain', 'Apakah ada nyeri atau kesemutan?', 'Is there any pain or tingling?'),
    suggestion('function', 'Apa yang berubah saat Bapak berjalan?', 'What’s changed when you walk?'),
    suggestion('explanation', 'Saya akan periksa gerakan, kekuatan, dan refleks lengan dan kaki Bapak.', 'I’ll check the movement, strength, and reflexes in your arms and legs.', false),
    suggestion('consent', 'Setelah penjelasan tadi, apakah Bapak bersedia diperiksa?', 'After that explanation, are you happy for me to examine you?', false),
  ],
  actions: dimasMotorFindings,
  additionalReferences: [reference(
    'Merck Manual · Mononeuropathies',
    'https://www.merckmanuals.com/professional/neurologic-disorders/peripheral-nervous-system-and-motor-unit-disorders/mononeuropathies',
  )],
});

function cranialIdentity(name, date, dateEn) {
  return response(`${name}. Saya lahir ${date}.`, `${name}. My date of birth is ${dateEn}.`);
}

const bayu = variant('cranial', {
  id: 'cranial-hearing',
  simulation: { hearing: 'conductive-left', rapd: null },
  sprite: 'bayu',
  name: 'Pak Bayu',
  age: 49,
  complaint: 'Suara di telinga kiri terdengar lebih pelan selama beberapa minggu.',
  complaintEn: 'Quieter sounds in the left ear over the past few weeks.',
  brief: 'Pak Bayu dirujuk untuk pemeriksaan saraf kranialis. Keluhan utamanya adalah pendengaran kiri berkurang. Sertakan persiapan, pemeriksaan per sisi, dan penutupan.',
  briefEn: 'Bayu has been referred for a cranial nerve exam. His main concern is reduced hearing on the left. Include preparation, side-to-side assessment, and closure.',
  opening: 'Pagi, Dok. Kalau diajak bicara dari kiri, suaranya seperti tertutup.',
  openingEn: 'Morning, Doctor. When someone speaks on my left, their voice sounds muffled.',
  topics: {
    identity: reply('Nama saya Bayu Hartono, umur 49 tahun. Saya lahir 22 Juli 1977.', 'My name is Bayu Hartono. I’m 49. I was born on 22 July 1977.'),
    chief_complaint: reply('Suara di telinga kiri terdengar lebih pelan beberapa minggu terakhir.', 'Sounds are quieter in my left ear over the past few weeks.'),
    hearing: reply('Telinga kiri terdengar seperti tertutup. Di kanan masih jelas. Tidak ada rasa berputar atau limbung.', 'The left ear sounds muffled. The right is still clear. I haven’t had any spinning or trouble balancing.'),
    onset: reply('Sekitar empat minggu lalu, setelah pilek.', 'About four weeks ago, after a cold.'),
  },
  suggestions: [
    suggestion('identity', 'Boleh sebutkan nama dan usia Bapak?', 'Could you tell me your name and age?', false),
    suggestion('chief_complaint', 'Apa yang membuat Bapak datang hari ini?', 'What brings you in today?', false),
    suggestion('onset', 'Sejak kapan pendengaran berubah?', 'When did your hearing change?'),
    suggestion('hearing', 'Apa yang Bapak rasakan pada masing-masing telinga?', 'What have you noticed in each ear?'),
    suggestion('consent', 'Bolehkah saya memeriksa Bapak?', 'May I examine you?', false),
  ],
  actions: {
    identity: cranialIdentity('Bayu Hartono', '22 Juli 1977', '22 July 1977'),
    'hearing-screen': finding(
      'Yang dari kanan terdengar. Yang dari kiri lebih samar.',
      'I heard it on the right. It was harder to make out on the left.',
      'Respons terhadap bisikan berkurang di kiri dan baik di kanan.',
      'Response to whispering is reduced on the left and preserved on the right.',
    ),
    rinne: finding(
      'Kalau yang kiri, saya dengarnya lebih lama saat garpu talanya di belakang telinga.',
      'On the left, I heard it longer when the fork was behind my ear.',
      'Kiri: hantaran tulang lebih baik daripada udara. Kanan: hantaran udara lebih baik daripada tulang.',
      'Left: bone conduction exceeds air conduction. Right: air conduction exceeds bone conduction.',
    ),
    weber: finding('Lebih jelas di kiri, Dok.', 'It’s louder in my left ear.',
      'Bunyi Weber terdengar lebih kuat di telinga kiri.', 'Weber sound is louder in the left ear.'),
    'hearing-interpret': finding(
      'Begitu ya, Dok.', 'I see.',
      'Pola skrining mendukung gangguan konduktif di kiri; lanjutkan dengan otoskopi dan audiometri sesuai indikasi.',
      'The screening pattern suggests left conductive loss. Use otoscopy and audiometry as indicated.',
    ),
  },
  additionalReferences: [reference(
    'NCBI Bookshelf · Cranial nerve testing',
    'https://www.ncbi.nlm.nih.gov/books/NBK585066/',
  )],
});

const dewi = variant('cranial', {
  id: 'cranial-face',
  sprite: 'dewi',
  name: 'Ibu Dewi',
  age: 36,
  complaint: 'Gerak wajah kanan masih berkurang saat kontrol.',
  complaintEn: 'Persistent reduced movement on the right side of the face at follow-up.',
  brief: 'Ibu Dewi datang untuk kontrol karena gerak wajah kanannya belum pulih sepenuhnya. Lakukan pemeriksaan saraf kranialis dengan membandingkan sisi kanan dan kiri.',
  briefEn: 'Dewi is at follow-up for persistent weakness of right facial movement. Examine the cranial nerves, comparing the right and left sides.',
  opening: 'Pagi, Dok. Senyum saya belum kembali seperti biasa. Mata kanan juga masih sulit menutup rapat.',
  openingEn: 'Morning, Doctor. My smile still feels different. My right eye also still won’t close all the way.',
  topics: {
    identity: reply('Nama saya Dewi Wulandari, usia 36 tahun. Saya lahir 12 Januari 1990.', 'I’m Dewi Wulandari, 36. My date of birth is 12 January 1990.'),
    chief_complaint: reply('Gerak wajah kanan belum kembali seperti biasa. Ini kunjungan kontrol.', 'The right side of my face still doesn’t move as usual. This is my follow-up appointment.'),
    onset: reply('Mulainya sekitar tiga minggu lalu. Waktu itu sudah diperiksa dokter.', 'It started about three weeks ago. A doctor assessed me then.'),
    hearing: reply('Suara biasa kadang terasa terlalu keras di telinga kanan. Saya tetap bisa mendengar dari kedua telinga dan tidak merasa berputar.', 'Everyday sounds sometimes seem too loud in my right ear. I can still hear on both sides, and I haven’t felt any spinning.'),
    smell: reply('Bau makanan masih sama, tapi rasa di bagian depan lidah terasa agak berbeda.', 'Food smells the same, but it tastes a little different at the front of my tongue.'),
    pain: reply('Tidak terasa nyeri atau kebas, Dok. Yang berubah gerakan di sisi kanan.', 'There’s no pain or numbness. It’s the movement on my right side that changed.'),
    laterality: reply('Wajah sebelah kanan, Dok, termasuk di sekitar mata dan mulut.', 'It’s the right side of my face, including around my eye and mouth.'),
  },
  suggestions: [
    suggestion('identity', 'Boleh sebutkan nama dan usia Ibu?', 'Could you tell me your name and age?', false),
    suggestion('chief_complaint', 'Apa keluhan utama Ibu?', 'What is your main concern today?', false),
    suggestion('onset', 'Sejak kapan gerak wajah berubah?', 'When did your facial movement change?'),
    suggestion('pain', 'Adakah nyeri atau kebas di wajah?', 'Any facial pain or numbness?'),
    suggestion('consent', 'Bolehkah saya memeriksa Ibu?', 'May I examine you?', false),
  ],
  actions: {
    identity: cranialIdentity('Dewi Wulandari', '12 Januari 1990', '12 January 1990'),
    'general-look': finding('Silakan, Dok.', 'That’s fine, Doctor.',
      'Pasien duduk nyaman dan kooperatif. Gerakan wajah tampak tidak simetris saat berbicara.',
      'The patient sits comfortably and cooperates. Facial movement looks asymmetric during speech.'),
    taste: finding('Rasanya agak berbeda di bagian depan lidah.',
      'Taste is a little different at the front of my tongue.',
      'Pasien melaporkan pengecapan berubah.', 'The patient reports altered taste.'),
    hyperacusis: finding('Suara piring beradu kadang terasa terlalu keras di telinga kanan.',
      'The sound of plates clinking sometimes feels too loud in my right ear.',
      'Pasien melaporkan suara tertentu terasa lebih keras di kanan.', 'The patient reports that certain sounds feel louder on the right.'),
    'face-rest': finding('Saya lemaskan wajah, ya.', 'I’ll relax my face.',
      'Lipatan nasolabial kanan tampak lebih datar dan celah kelopak kanan sedikit lebih lebar.',
      'The right nasolabial fold looks flatter and the right eye opening is a little wider.'),
    'raise-brows': finding('Yang kanan seperti tidak ikut naik.', 'The right brow doesn’t seem to lift.',
      'Alis kanan terangkat lebih sedikit dan kerutan dahi kanan berkurang.',
      'The right brow lifts less and right forehead wrinkling is reduced.'),
    'close-eyes': finding('Yang kanan masih susah saya pejamkan rapat.', 'I still can’t close the right eye tightly.',
      'Kelopak kanan tidak menutup penuh. Kelopak kiri menutup rapat.',
      'The right eyelids do not fully close. The left eyelids close tightly.'),
    smile: finding('Saya coba senyum, Dok.', 'I’ll try smiling.',
      'Sudut mulut kanan bergerak lebih sedikit saat pasien tersenyum.', 'The right corner of the mouth moves less on smiling.'),
    'puff-cheeks': finding('Udaranya keluar dari sisi kanan.', 'Air escapes on the right.',
      'Udara keluar dari sudut bibir kanan saat pasien berusaha menggembungkan pipi.',
      'Air escapes at the right corner of the mouth as the patient tries to puff her cheeks.'),
    'corneal-sim': finding(
      'Silakan, Dok.', 'All right.',
      'Kedipan kanan lemah saat kornea simulasi sisi mana pun dirangsang; kedipan kiri tetap ada. Pola ini sesuai gangguan eferen CN VII kanan.',
      'The right blink is weak when either simulated cornea is stimulated. The left blink is preserved. This fits right CN VII efferent dysfunction.',
    ),
  },
});

const raniGlasses = variant('cranial', {
  id: 'cranial-acuity',
  name: 'Rani Prasetya',
  complaint: 'Tulisan jauh tampak buram pada mata kanan tanpa kacamata.',
  complaintEn: 'Distance print looks blurred in the right eye without glasses.',
  brief: 'Rani datang untuk pemeriksaan saraf kranialis. Ia membawa kacamata yang biasanya dipakai untuk melihat jauh. Catat apakah ketajaman yang diuji menggunakan koreksi.',
  briefEn: 'Rani is here for a cranial nerve exam. She has brought her usual distance glasses. Document whether the acuity measurement is corrected.',
  opening: 'Pagi, Dok. Kalau tidak pakai kacamata, tulisan jauh di mata kanan kurang jelas.',
  openingEn: 'Morning, Doctor. Distance print isn’t as clear in my right eye without my glasses.',
  topics: {
    chief_complaint: reply('Mata kanan buram saat membaca tulisan jauh tanpa kacamata. Dengan kacamata saya bisa melihat jelas.', 'My right eye is blurry for distance print without glasses. I see clearly with them on.'),
    vision: reply('Saya membawa kacamata untuk melihat jauh. Keluhan hilang ketika dipakai. Tidak ada pandangan ganda.', 'I brought my distance glasses. The blur goes away when I wear them. I haven’t had double vision.'),
    onset: reply('Sudah lama. Saya menyadarinya sebelum mendapat kacamata.', 'It’s been like that for some time. I noticed it before I first got my glasses.'),
  },
  actions: {
    acuity: finding('Baris itu lebih jelas setelah saya pakai kacamata.',
      'That row is clearer once I put my glasses on.',
      'Tanpa koreksi: kanan 6/12, kiri 6/6. Dengan kacamata pasien: kanan dan kiri 6/6.',
      'Without correction: right 6/12, left 6/6. With the patient’s glasses: 6/6 in each eye.'),
  },
  additionalReferences: [reference(
    'American Academy of Ophthalmology · The 8-point eye exam',
    'https://www.aao.org/young-ophthalmologists/yo-info/article/how-to-conduct-eight-point-ophthalmology-exam',
  )],
});

const hearingSensorineural = variant('cranial', {
  id: 'cranial-hearing-sensorineural',
  sprite: 'bayu',
  name: 'Pak Bayu',
  age: 49,
  simulation: { hearing: 'sensorineural-right', rapd: null },
  complaint: 'Pendengaran kanan perlahan menurun dengan denging unilateral.',
  complaintEn: 'Gradually declining right hearing with unilateral tinnitus.',
  brief: 'Lakukan pemeriksaan saraf kranialis dengan perhatian pada pendengaran. Bandingkan uji Rinne dan Weber, lalu usulkan evaluasi lanjutan.',
  briefEn: 'Examine the cranial nerves with attention to hearing. Compare Rinne and Weber, then suggest further assessment.',
  opening: 'Saya makin susah menangkap percakapan dari kanan. Kadang ada denging di telinga itu.',
  openingEn: 'It’s getting harder to follow conversations from my right. Sometimes that ear rings.',
  topics: {
    identity: reply('Saya Bayu Hartono. Saya lahir 22 Juli 1977.', 'I’m Bayu Hartono. I was born on 22 July 1977.'),
    chief_complaint: reply('Saya datang karena telinga kanan sulit menangkap percakapan.', 'I came in because my right ear struggles to pick up conversation.'),
    hearing: reply('Di kanan lebih pelan. Kadang berdenging, tapi saya tidak merasakan vertigo.', 'It’s quieter on the right. I sometimes hear ringing, but I haven’t had vertigo.'),
    onset: reply('Perlahan dalam enam bulan terakhir, bukan mendadak.', 'Gradually over the past six months, never suddenly.'),
  },
  suggestions: [
    suggestion('identity', 'Boleh sebutkan nama dan tanggal lahir?', 'Could I confirm your name and date of birth?', false),
    suggestion('chief_complaint', 'Apa yang membawa Bapak ke sini?', 'What brings you in today?', false),
    suggestion('onset', 'Sejak kapan pendengaran berubah?', 'When did your hearing change?'),
    suggestion('hearing', 'Telinga mana yang terasa sulit mendengar?', 'Which ear has been harder to hear with?'),
    suggestion('consent', 'Bolehkah saya memeriksa Bapak?', 'May I examine you?', false),
  ],
  actions: {
    identity: cranialIdentity('Bayu Hartono', '22 Juli 1977', '22 July 1977'),
    'hearing-screen': finding('Yang kanan terdengar samar.', 'It was softer on the right.',
      'Respons terhadap bisikan berkurang di kanan.', 'Whispered speech is reduced on the right.'),
    rinne: finding('Saya mendengar lagi di dekat telinga, tapi di kanan lebih pelan.', 'I hear it again near the ear, but it’s quieter on the right.',
      'Hantaran udara melebihi tulang bilateral.', 'Air conduction exceeds bone conduction in each ear.'),
    weber: finding('Lebih keras di kiri.', 'It is louder on the left.',
      'Weber melateralisasi ke kiri.', 'Weber lateralises to the left.'),
    'hearing-interpret': finding(
      'Bagaimana cara memastikannya, Dok?', 'How will you check that?',
      'Skrining mendukung penurunan sensorineural kanan. Atur otoskopi dan audiometri; kehilangan pendengaran mendadak memerlukan penilaian segera.',
      'Screening suggests right sensorineural loss. Arrange otoscopy and audiometry. Sudden hearing loss needs urgent assessment.',
    ),
  },
});

const sariFollowup = variant('implant', {
  id: 'implant-privacy',
  complaint: 'Konseling implan. Pasien ingin berdiskusi secara pribadi sebelum memutuskan.',
  complaintEn: 'Implant counseling. The patient wants to speak privately before deciding.',
  opening: 'Saya ingin membahas pilihan KB, tapi boleh kita bicara berdua dulu?',
  openingEn: 'I’d like to talk about birth control. Could we speak privately first?',
  suggestions: [
    ...caseById.get('implant').suggestions,
    suggestion('privacy', 'Baik, kita bisa bicara berdua. Ibu sendiri yang akan memutuskan.',
      'We can speak in private. The decision is yours.'),
  ],
  topics: {
    symptoms: reply('Saya ingin memilih cara KB yang sesuai setelah membicarakan opsi dan perubahan haid yang mungkin terjadi.', 'I’d like to choose a birth control method after talking through the options and possible changes to my period.'),
    concerns: reply('Saya datang bersama keluarga, tapi saya ingin mengambil keputusan sendiri dan membicarakan riwayat saya secara pribadi.', 'My family came with me, but I’d like to make my own decision and discuss my history privately.'),
    explanation: reply('Terima kasih. Saya ingin membahas pilihan ini berdua dulu.', 'Thank you. I’d like us to go over the options in private first.'),
    privacy: { ...reply('Terima kasih, Dok. Sekarang saya siap membahas pilihan KB.',
      'Thank you. I’m ready to talk about birth control now.'), keywords: ['privasi', 'secara pribadi', 'berdua', 'in private', 'privately', 'own decision'] },
  },
});

const nisaPriorExperience = variant('iud', {
  id: 'iud-prior-experience',
  complaint: 'Konseling IUD setelah pengalaman pemasangan sebelumnya terasa nyeri.',
  complaintEn: 'IUD counseling after a prior placement was painful.',
  opening: 'Saya pernah pakai IUD. Dulu pemasangannya terasa nyeri. Kali ini saya ingin tahu rencana kalau saya perlu berhenti.',
  openingEn: 'I’ve had an IUD before, and the placement hurt. This time I’d like a plan in case I need to stop.',
  topics: {
    symptoms: reply('Saya sedang mempertimbangkan IUD lagi. Saya ingin membicarakan pengalaman saya dulu.', 'I’m considering an IUD again. I’d like to talk about what happened last time first.'),
    history: reply('Saya pernah menggunakan IUD sebelumnya. Saya membawa catatan kesehatan dan siklus untuk dibahas.', 'I’ve used an IUD before. I brought my health and cycle records to review.'),
    concerns: reply('Dulu saya ingin meminta jeda tapi tidak tahu harus bilang bagaimana. Saya ingin kita sepakati tanda sebelum mulai.', 'Last time I wanted a break but wasn’t sure how to ask. Can we agree on a signal before we start?'),
  },
});

const lilaCompanion = variant('apn', {
  id: 'apn-companion',
  complaint: 'Kontraksi teratur. Ibu ingin kakaknya tetap mendampingi.',
  complaintEn: 'Regular contractions. The mother wants her older sister to stay with her.',
  opening: 'Mulai semakin sering kontraksinya. Kakak saya boleh tetap menemani?',
  openingEn: 'The contractions are closer together now. Could my sister stay with me?',
  topics: {
    concerns: reply('Saya ingin kakak saya tetap di sini. Tolong beri tahu saya dan kakak saya sebelum pemeriksaan.', 'I’d like my sister to stay. Please tell both of us before doing an examination.'),
    explanation: reply('Baik. Saya ingin tahu dulu apa yang akan dilakukan dan apa yang boleh dibantu kakak saya.', 'All right. I’d like to know what is going to happen and how my sister can help.'),
    companion: { ...reply('Saya ingin kakak saya tetap di sini.', 'I’d like my sister to stay.'),
      keywords: ['pendamping', 'menemani', 'companion', 'sister', 'stay with you'] },
  },
});

const baseEncounters = cases.map(station => ({
  ...station,
  stationId: station.id,
  sprite: spriteFor[station.id] ?? station.sprite,
}));

const variants = [
  dimas, bayu, dewi, raniGlasses, sariFollowup, nisaPriorExperience, lilaCompanion,
  hearingSensorineural, ...neuroVariants, ...obgynVariants,
];

export const encounterById = new Map([...baseEncounters, ...variants].map(entry => [entry.id, entry]));

export function encountersFor(stationId) {
  return [...encounterById.values()].filter(entry => entry.stationId === stationId);
}

export function pickEncounter(stationId, attempts = []) {
  const charts = encountersFor(stationId);
  const recent = new Map();
  for (const attempt of attempts) {
    const time = Number(new Date(attempt.startedAt ?? attempt.updatedAt ?? 0)) || 0;
    recent.set(attempt.caseId, Math.max(recent.get(attempt.caseId) ?? 0, time));
  }
  return charts.find(entry => !recent.has(entry.id))
    ?? charts.sort((a, b) => recent.get(a.id) - recent.get(b.id))[0];
}
