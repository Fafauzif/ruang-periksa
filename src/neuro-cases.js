import { closing, createCase, examReady, group, pair as p, question as q, ref, setup, step, video } from './clinical-case.js';

const room = p('Poli Saraf', 'Neurology clinic');
const ent = p('Poli Mata dan THT', 'Eye and ENT clinic');
const neurology = ref('MSD Manual · Neurologic examination', 'https://www.msdmanuals.com/professional/neurologic-disorders/neurologic-examination/introduction-to-the-neurologic-examination');
const pupil = ref('AAO EyeWiki · Relative afferent pupillary defect', 'https://eyewiki.aao.org/Relative_Afferent_Pupillary_Defect');
const eyeGuide = ref('MSD Manual · Evaluation of the ophthalmologic patient', 'https://www.msdmanuals.com/professional/eye-disorders/approach-to-the-ophthalmologic-patient/evaluation-of-the-ophthalmologic-patient');
const bppvGuide = ref('AAO-HNSF · Clinical practice guideline on BPPV', 'https://doi.org/10.1177/0194599816689667');

const sideNames = { left: p('kiri', 'left'), right: p('kanan', 'right') };
const bySide = (id, label, findings, instruction, options = () => ({})) =>
  Object.entries(sideNames).map(([side, [idSide, enSide]]) => step(id + '-' + side,
    p(label[0] + ' · ' + idSide, label[1] + ' · ' + enSide), findings(side, idSide, enSide),
    instruction, { side, requires: examReady, ...options(side) }));
const normalCompared = p('Bandingkan kanan dan kiri pada posisi yang sama.', 'Compare left and right in the same position.');
const noPain = p('Saat ini tidak ada bagian yang nyeri.', 'There is no pain at present.');
const briefCheck = p('Lakukan pemeriksaan sistematis, bandingkan kedua sisi, lalu sampaikan temuan penting dan rencana tindak lanjut.',
  'Perform a systematic examination, compare both sides, then summarise the key findings and your next steps.');

const upperPower = [
  ['shoulder-abduction', 'Abduksi bahu', 'Shoulder abduction', 'C5'],
  ['elbow-flexion', 'Fleksi siku', 'Elbow flexion', 'C5–C6'],
  ['elbow-extension', 'Ekstensi siku', 'Elbow extension', 'C7'],
  ['wrist-extension', 'Ekstensi pergelangan tangan', 'Wrist extension', 'C6'],
  ['wrist-flexion', 'Fleksi pergelangan tangan', 'Wrist flexion', 'C7'],
  ['finger-extension', 'Ekstensi jari', 'Finger extension', 'C7–C8'],
  ['finger-abduction', 'Abduksi jari', 'Finger abduction', 'T1'],
  ['thumb-abduction', 'Abduksi ibu jari', 'Thumb abduction', 'C8–T1'],
];
const lowerPower = [
  ['hip-flexion', 'Fleksi panggul', 'Hip flexion', 'L2–L3'],
  ['hip-extension', 'Ekstensi panggul', 'Hip extension', 'S1'],
  ['knee-flexion', 'Fleksi lutut', 'Knee flexion', 'L5–S1'],
  ['knee-extension', 'Ekstensi lutut', 'Knee extension', 'L3–L4'],
  ['ankle-dorsiflexion', 'Dorsifleksi pergelangan kaki', 'Ankle dorsiflexion', 'L4–L5'],
  ['ankle-plantarflexion', 'Plantarfleksi pergelangan kaki', 'Ankle plantarflexion', 'S1–S2'],
  ['great-toe-extension', 'Ekstensi ibu jari kaki', 'Great toe extension', 'L5'],
  ['ankle-inversion', 'Inversi kaki', 'Foot inversion', 'L4–L5'],
  ['ankle-eversion', 'Eversi kaki', 'Foot eversion', 'L5–S1'],
];
const upperReflex = [
  ['biceps', 'Refleks biseps', 'Biceps reflex', 'C5–C6', 'di lipat siku melalui ibu jari pemeriksa', 'through the examiner’s thumb in the antecubital fossa'],
  ['triceps', 'Refleks triseps', 'Triceps reflex', 'C7', 'di atas olekranon', 'above the olecranon'],
  ['brachioradialis', 'Refleks brakioradialis', 'Brachioradialis reflex', 'C5–C6', 'beberapa sentimeter proksimal dari stiloid radius', 'a few centimetres proximal to the radial styloid'],
];
const lowerReflex = [
  ['patellar', 'Refleks patela', 'Patellar reflex', 'L3–L4', 'tepat di bawah patela', 'just below the patella'],
  ['achilles', 'Refleks Achilles', 'Achilles reflex', 'S1–S2', 'di belakang pergelangan kaki yang sedikit didorsofleksikan', 'behind the slightly dorsiflexed ankle'],
];

function limbExam({ upper, changed, ...details }) {
  const qualified = upper ? 'right' : 'left';
  const abnormal = side => changed && side === qualified;
  const powerFor = (id, side) => abnormal(side) && (upper
    ? ['shoulder-abduction', 'elbow-extension', 'wrist-extension', 'finger-extension', 'finger-abduction'].includes(id)
    : id === 'ankle-plantarflexion') ? 4 : 5;
  const reflexFor = (id, side) => abnormal(side) ? (upper ? 3 : id === 'achilles' ? 1 : 2) : 2;
  const power = (upper ? upperPower : lowerPower).flatMap(([id, label, labelEn, roots]) =>
    bySide(id, p(label, labelEn),
      (side, idSide, enSide) => p('Kekuatan sisi ' + idSide + ' ' + powerFor(id, side) + '/5 pada skala MRC.',
        'Power on the ' + enSide + ' is ' + powerFor(id, side) + '/5 on the MRC scale.'),
      p('Stabilkan sendi dan uji gerakan melawan gravitasi lalu tahanan. Segmen utama: ' + roots + '.',
        'Stabilise the joint and test movement against gravity, then resistance. Principal roots: ' + roots + '.'),
      side => ({ grade: powerFor(id, side), pose: 'effort' })));
  const reflexes = (upper ? upperReflex : lowerReflex).flatMap(([id, label, labelEn, roots, site, siteEn]) =>
    bySide(id, p(label, labelEn),
      (side, idSide, enSide) => p('Refleks sisi ' + idSide + ' ' + reflexFor(id, side) + '+.',
        'Reflex on the ' + enSide + ' is ' + reflexFor(id, side) + '+.'),
      p('Sangga ekstremitas yang rileks, ketuk tendon ' + site + ', lalu bandingkan respons. Segmen: ' + roots + '.',
        'Support the relaxed limb, tap the tendon ' + siteEn + ', then compare the response. Roots: ' + roots + '.'),
      side => ({ reflex: reflexFor(id, side), pose: 'effort' })));
  if (!upper) reflexes.push(...bySide('ankle-clonus', p('Periksa klonus pergelangan kaki', 'Assess ankle clonus'),
    (_side, idSide, enSide) => p('Tidak ada ketukan ritmis berulang pada pergelangan kaki ' + idSide + '.',
      'No repetitive rhythmic beats at the ' + enSide + ' ankle.'),
    p('Bila diindikasikan, sangga tungkai yang rileks, dorsifleksikan kaki secara cepat dan tahan. Catat jumlah ketukan atau apakah klonus menetap.',
      'If indicated, support the relaxed leg, dorsiflex the foot briskly and maintain pressure. Record the number of beats or whether clonus is sustained.'),
    () => ({ optional: true })));
  if (!upper) reflexes.push(...bySide('plantar', p('Respons plantar', 'Plantar response'),
    (_side, idSide, enSide) => p('Jari kaki ' + idSide + ' berfleksi.', 'The ' + enSide + ' toes flex.'),
    p('Dengan alat tumpul, usap tepi lateral telapak dari tumit, lalu lengkungkan ke medial. Amati ibu jari.',
      'With a blunt tool, stroke the lateral sole from the heel, then curve medially. Watch the great toe.'),
    () => ({ reflex: 'flexor' })));
  const sites = upper
    ? p('lengan atas lateral, ibu jari, jari tengah, kelingking, dan lengan bawah medial', 'lateral upper arm, thumb, middle finger, little finger and medial forearm')
    : p('paha anterior, lutut medial, pergelangan medial, punggung kaki, dan tepi lateral kaki',
      'anterior thigh, medial knee, medial ankle, dorsum of the foot and lateral foot');
  const touch = (id, labels, tool) => bySide(id, labels, (side, idSide, enSide) =>
    !upper && abnormal(side)
      ? p('Sensasi berkurang di sisi lateral kaki kiri (S1). Titik lain sesuai sisi kanan.',
        'Sensation is reduced along the left lateral foot (S1). Other points match the right.')
      : p('Stimulus terdeteksi di semua titik uji sisi ' + idSide + '.', 'The stimulus is detected at each test site on the ' + enSide + '.'),
  p('Peragakan dahulu. Dengan mata pasien tertutup, gunakan ' + tool[0] + ' pada ' + sites[0] + ' dan bandingkan kedua sisi.',
    'Demonstrate first. With the patient’s eyes closed, use ' + tool[1] + ' at the ' + sites[1] + ' and compare sides.'));
  const sensory = [
    ...touch('light-touch', p('Sentuhan ringan', 'Light touch'), p('kapas', 'a wisp of cotton')),
    ...touch('pinprick', p('Sensasi tajam dan tumpul', 'Sharp and dull sensation'), p('alat neurotip sekali pakai', 'a single-use neurotip')),
    ...bySide('vibration', p('Sensasi getar', 'Vibration sense'),
      (_side, idSide, enSide) => p('Getaran terdeteksi pada sisi ' + idSide + ' sampai garpu berhenti.',
        'Vibration is felt on the ' + enSide + ' until the fork stops.'),
      p('Gunakan garpu tala 128 Hz di tonjolan tulang distal; pindah proksimal bila tidak terasa.',
        'Use a 128 Hz tuning fork on a distal bony prominence. Move proximally if it is not felt.')),
    ...bySide('joint-position', p('Posisi sendi', 'Joint position'),
      (_side, idSide, enSide) => p('Arah gerak sisi ' + idSide + ' dikenali dengan benar.', 'Movement direction is identified correctly on the ' + enSide + '.'),
      upper
        ? p('Pegang sisi ibu jari pasien. Peragakan arah atas dan bawah, lalu uji dengan mata tertutup.',
          'Hold the sides of the thumb. Demonstrate up and down, then test with the eyes closed.')
        : p('Pegang sisi ibu jari kaki pasien. Peragakan arah atas dan bawah, lalu uji dengan mata tertutup.',
          'Hold the sides of the great toe. Demonstrate up and down, then test with the eyes closed.')),
  ];
  const gait = upper ? [step('pronator-drift', p('Amati pronator drift', 'Assess pronator drift'),
    changed ? p('Lengan kanan berpronasi dan turun perlahan.', 'The right arm pronates and drifts down.')
      : p('Kedua lengan tetap sejajar dan telapak menghadap ke atas.', 'Both arms stay level with palms up.'),
    p('Minta pasien merentangkan lengan dengan telapak ke atas, lalu memejamkan mata.', 'Ask the patient to hold the arms out with palms up, then close their eyes.'),
    { requires: examReady, pose: 'effort' })] : [
    step('gait', p('Amati berjalan dan berbalik', 'Observe gait and turning'),
      changed ? p('Dorongan kaki kiri berkurang saat melangkah.', 'Left push-off is reduced during gait.')
        : p('Langkah dan ayunan lengan simetris; pasien berbalik dengan stabil.', 'Stride and arm swing are symmetric, with a steady turn.'),
      p('Pastikan jalur kosong. Nilai langkah, ayunan lengan dan putaran; siaga bila pasien kehilangan keseimbangan.',
        'Clear the path. Assess stride, arm swing and turns. Be ready to assist if balance is lost.'), { requires: examReady }),
    step('heel-toe', p('Uji jalan tumit dan jinjit', 'Test heel and toe walking'),
      changed ? p('Pasien sulit berjinjit di sisi kiri; berjalan dengan tumit tetap baik.', 'Toe walking is difficult on the left. Heel walking is preserved.')
        : p('Pasien berjalan dengan tumit dan jinjit tanpa bantuan.', 'The patient heel- and toe-walks without help.'),
      p('Berjalan dengan tumit menilai dorsifleksi; berjinjit memberi petunjuk kekuatan plantarfleksi.',
        'Heel walking tests dorsiflexion, and toe walking helps assess plantarflexion.'), { requires: ['gait'] }),
    step('tandem', p('Uji jalan tandem', 'Test tandem gait'),
      p('Pasien mampu berjalan dengan satu kaki tepat di depan kaki lain.', 'The patient walks heel to toe in a straight line.'),
      p('Berdiri dekat pasien dan bantu bila perlu.', 'Stay close enough to support the patient if needed.'), { requires: ['gait'] }),
    step('romberg', p('Lakukan uji Romberg dengan penjagaan', 'Perform a guarded Romberg test'),
      p('Pasien stabil dengan mata terbuka dan tetap stabil saat mata ditutup.', 'The patient is steady with eyes open and remains steady when they close.'),
      p('Bandingkan posisi kaki rapat dengan mata terbuka lalu tertutup. Jaga pasien dari jatuh. Peningkatan goyangan saat mata ditutup mendukung gangguan proprioseptif atau vestibular.',
        'Compare feet-together stance with eyes open, then closed. Guard against a fall. Worsening sway on eye closure suggests a proprioceptive or vestibular deficit.'), { requires: ['gait'] }),
  ];
  const testCoordination = (id, labels, instructions) => bySide(id, labels,
    (side, idSide, enSide) => upper && abnormal(side)
      ? p('Gerakan kanan lebih lambat sejalan dengan kelemahan. Tidak tampak dismetria.',
        'Right-sided movement is slower in keeping with weakness. No dysmetria is seen.')
      : p('Gerakan sisi ' + idSide + ' terarah dan mulus.', 'Movement on the ' + enSide + ' is accurate and smooth.'), instructions);
  const coordination = upper ? [
    ...testCoordination('finger-nose', p('Jari ke hidung', 'Finger-to-nose'),
      p('Minta pasien menyentuh hidung lalu jari pemeriksa. Geser sasaran dan bandingkan kedua sisi.',
        'Ask the patient to touch their nose and your finger. Vary the target and compare sides.')),
    ...testCoordination('rapid-alternation', p('Gerak berselang cepat', 'Rapid alternating movements'),
      p('Minta pasien menepuk telapak dan punggung tangan secara bergantian. Perhatikan irama dan kelancaran.',
        'Ask the patient to alternate palm and dorsum quickly. Observe rhythm and fluency.')),
  ] : testCoordination('heel-shin', p('Tumit ke tulang kering', 'Heel-to-shin'),
    p('Minta pasien menurunkan tumit dari lutut sepanjang tulang kering sisi seberang. Ulang di sisi lainnya.',
      'Ask the patient to run the heel from the opposite knee down the shin. Repeat on the other side.'));
  const summary = upper && changed
    ? p('Kelemahan dan refleks meningkat di kanan sesuai pola neuron motorik atas kronis.',
      'Right-sided weakness and brisk reflexes fit a chronic upper motor neurone pattern.')
    : changed
      ? p('Plantarfleksi kiri lemah, refleks Achilles berkurang dan ada defisit sensorik S1 kiri.',
        'Weak left plantarflexion, reduced Achilles reflex and left S1 sensory loss are present.')
      : p('Tonus, kekuatan, refleks, koordinasi dan sensasi dalam batas normal pada simulasi.',
        'Tone, power, reflexes, coordination and sensation are normal in this encounter.');
  const equipment = [p('palu refleks', 'reflex hammer'), p('kapas dan neurotip sekali pakai', 'cotton and single-use neurotip'), p('garpu tala 128 Hz', '128 Hz tuning fork')];
  return createCase({
    ...details, track: 'neuro', room, background: 'room-neuro-clinic', sprite: 'hendra', equipment,
    title: upper ? p('Saraf ekstremitas atas', 'Upper limb neurological examination')
      : p('Saraf ekstremitas bawah', 'Lower limb neurological examination'),
    focus: upper ? p('Kekuatan lengan, refleks dan sensasi.', 'Arm power, reflexes and sensation.')
      : p('Gaya berjalan, kekuatan tungkai dan sensasi.', 'Gait, leg power and sensation.'),
    brief: briefCheck, affectedSide: changed ? qualified : undefined,
    simulation: { sensory: !upper && changed ? { side: 'left', dermatome: 'S1', modalities: ['light-touch', 'pinprick'] } : null },
    groups: [
      setup({ ...details, equipment, position: upper ? p('Pasien duduk dengan kedua lengan dapat disangga.', 'The patient is seated with both arms accessible and supported.')
        : p('Jalur berjalan dipastikan aman; tempat periksa siap untuk penilaian berbaring.', 'A clear walking path and a couch are ready for supine assessment.'),
      explanation: p('Jelaskan bahwa Anda akan mengamati gerak dan membandingkan kekuatan, refleks, serta sensasi kedua sisi.',
        'Explain that you will observe movement and compare strength, reflexes and sensation on both sides.') }),
      group('inspection', 'technique', p('Inspeksi dan gerak awal', 'Inspection and initial movement'), [
        step('inspect', p('Amati postur, massa otot dan gerak spontan', 'Inspect posture, muscle bulk and spontaneous movement'),
          upper && changed ? p('Lengan kanan cenderung menetap dalam posisi fleksi ringan; tidak tampak fasikulasi.',
            'The right arm tends to rest in slight flexion. No fasciculations are visible.')
            : p('Tidak tampak atrofi, deformitas, atau fasikulasi.', 'No atrophy, deformity or fasciculations are visible.'),
          p('Tanyakan nyeri sebelum menggerakkan anggota tubuh.', 'Ask about pain before moving the limbs.'), { requires: examReady }),
        ...gait,
      ]),
      group('tone', 'technique', p('Tonus', 'Tone'), bySide('tone', p('Nilai tonus', 'Assess tone'),
        (side, idSide, enSide) => upper && abnormal(side)
          ? p('Tahanan gerak pasif kanan meningkat terutama saat gerak lebih cepat.', 'Right-sided passive resistance increases with faster movement.')
          : p('Tahanan pasif sisi ' + idSide + ' dalam batas normal.', 'Passive resistance is normal on the ' + enSide + '.'),
        upper ? p('Sangga lengan. Minta pasien rileks, kemudian gerakkan siku dan pergelangan tangan.',
          'Support the arm. Ask the patient to relax, then move the elbow and wrist.')
          : p('Putar tungkai dan tekuk lutut secara pasif, lalu periksa klonus pergelangan kaki bila diindikasikan.',
            'Passively roll the leg and flex the knee. Assess ankle clonus if indicated.'))),
      group('power', 'findings', p('Kekuatan dan skala MRC', 'Power and MRC grading'), power),
      group('reflexes', 'technique', p('Refleks', 'Reflexes'), reflexes),
      group('sensation', 'technique', p('Sensasi', 'Sensation'), sensory),
      group('coordination', 'technique', p('Koordinasi', 'Coordination'), coordination),
      closing([coordination.at(-1).id], summary, upper && changed
        ? p('Catat pola temuan. Lengkapi pemeriksaan tungkai dan saraf kranialis; kelemahan mendadak baru memerlukan penilaian segera.',
          'Document the pattern. Complete lower limb and cranial examination. Sudden new weakness requires emergency assessment.')
        : changed
          ? p('Lengkapi pemeriksaan punggung. Kelemahan progresif, retensi urin atau baal sadel memerlukan penilaian segera.',
            'Complete the spine assessment. Progressive weakness, urinary retention or saddle numbness requires urgent assessment.')
          : p('Laporkan perbandingan kedua sisi dan sebutkan pemeriksaan neurologis lain sesuai indikasi.',
            'Report side-to-side comparison and indicate other neurological examinations as appropriate.')),
    ],
    references: [upper ? video('Upper limb neurological examination', '4uAAjYzi7SY') : video('Lower limb neurological examination', 'IdmQSVZN05I'),
      upper ? video('Upper limb reflexes', 'kGuUXTuHyp4') : video('Lower limb reflexes', 'Nd1YTagM1rs'),
      ...(!upper ? [video('Gait assessment and Romberg test', 'esRIQcxal6s'),
        ref('MSD Manual · How to assess reflexes', 'https://www.msdmanuals.com/professional/neurologic-disorders/neurologic-examination/how-to-assess-reflexes')] : []), neurology],
  });
}

const hendra = { patient: 'Hendra Pranata', age: 46, dob: p('18 Maret 1980', '18 March 1980') };
const hendraCheck = p('Kontrol kesehatan, tanpa keluhan pada lengan atau tungkai.', 'Health review without arm or leg symptoms.');
const baselineLimb = {
  ...hendra, complaint: hendraCheck,
  opening: p('Saya datang untuk pemeriksaan kesehatan, Dok. Sejauh ini tangan dan kaki saya baik-baik saja.',
    'I’m here for a health review. My arms and legs have been fine.'),
  questions: { pain: q(p('Apakah ada bagian yang nyeri?', 'Does anything hurt?'), noPain),
    function: q(p('Apakah aktivitas sehari-hari terganggu?', 'Do daily activities give you any trouble?'),
      p('Saya masih bisa bekerja dan beraktivitas seperti biasa.', 'I can work and go about my day as usual.')) },
};
const upperNormal = limbExam({ ...baselineLimb, id: 'upper-limb-neuro', upper: true });
const upperUmn = limbExam({
  ...hendra, id: 'upper-limb-neuro-umn', upper: true, changed: true,
  complaint: p('Lengan kanan masih kaku dan lemah saat kontrol rehabilitasi.', 'Persistent right arm stiffness and weakness at rehabilitation follow-up.'),
  opening: p('Tangan kanan saya masih susah dipakai untuk memasang kancing, Dok.', 'I still struggle to do up buttons with my right hand.'),
  questions: {
    onset: q(p('Sejak kapan lengan terasa lemah?', 'When did the weakness start?'),
      p('Sejak stroke enam bulan lalu. Belakangan tidak bertambah lemah.', 'Since my stroke six months ago. It hasn’t worsened recently.')),
    pain: q(p('Apakah ada nyeri atau kesemutan?', 'Any pain or tingling?'),
      p('Tidak sakit atau kesemutan. Tangan kanan terasa kaku.', 'No pain or tingling. The right arm feels stiff.')),
    function: q(p('Kegiatan apa yang paling sulit?', 'Which activities are hardest?'),
      p('Memasang kancing dan mengambil uang logam dengan tangan kanan.', 'Doing buttons up and picking up coins with my right hand.')),
  },
});
const lowerNormal = limbExam({ ...baselineLimb, id: 'lower-limb-neuro' });
const lowerS1 = limbExam({
  ...hendra, id: 'lower-limb-neuro-s1', changed: true,
  complaint: p('Nyeri menjalar ke tungkai kiri dan sulit berjinjit.', 'Pain radiating down the left leg with difficulty toe-walking.'),
  opening: p('Nyeri pinggangnya sampai ke sisi luar kaki kiri. Saya juga susah berjinjit di kaki itu.',
    'The back pain travels to the outer edge of my left foot. I also struggle to stand on my toes on that side.'),
  questions: {
    onset: q(p('Sudah berapa lama keluhan ini?', 'How long has this been going on?'), p('Sekitar tiga minggu.', 'About three weeks.')),
    pain: q(p('Bagaimana arah nyeri dan kebasnya?', 'Where do the pain and numbness travel?'),
      p('Dari bokong kiri ke belakang betis. Tepi luar kaki kiri kadang baal.', 'From my left buttock down the back of the calf. The outside of my left foot is sometimes numb.')),
    bladder: q(p('Ada perubahan berkemih, buang air besar, atau rasa di sekitar selangkangan?',
      'Any bladder or bowel change, or numbness around the groin?'),
      p('Tidak ada. Saya buang air seperti biasa dan tidak baal di selangkangan.', 'No. Bladder and bowel function are usual, and there’s no numbness around the groin.'),
      ['berkemih', 'buang air besar', 'retensi urin', 'baal sadel', 'selangkangan', 'bladder', 'bowel', 'saddle numbness', 'groin numbness']),
  },
});

function eyeExam(details, finding) {
  const neuropathy = finding === 'neuropathy';
  const swelling = finding === 'papilloedema';
  const equipment = [p('bagan ketajaman jauh dan baca dekat', 'distance and near acuity charts'), p('okluder dan pinhole', 'occluder and pinhole'),
    p('senter kecil', 'penlight'), p('pelat uji warna', 'colour plates'), p('oftalmoskop langsung', 'direct ophthalmoscope')];
  const acuities = bySide('visual-acuity', p('Uji ketajaman penglihatan jauh', 'Assess distance visual acuity'),
    (_side, idSide, enSide) => neuropathy && _side === 'left'
      ? p('Ketajaman kiri 6/24 dengan koreksi biasa; tidak membaik dengan pinhole.',
        'Left acuity is 6/24 with usual correction and does not improve with pinhole.')
      : p('Ketajaman ' + idSide + ' 6/6 dengan koreksi biasa.', 'Acuity on the ' + enSide + ' is 6/6 with usual correction.'),
    p('Tutup satu mata tanpa menekannya. Catat jarak, koreksi dan baris terkecil tercapai; gunakan pinhole bila ketajaman menurun.',
      'Cover one eye without pressing. Record distance, correction and the smallest line read. Use pinhole if acuity is reduced.'));
  return createCase({
    ...details, track: 'neuro', room: ent, background: 'room-eye-ent', sprite: 'tari', equipment,
    title: p('Mata dan funduskopi', 'Eye examination and fundoscopy'),
    focus: p('Ketajaman, refleks pupil dan inspeksi fundus.', 'Acuity, pupillary reflexes and fundus inspection.'),
    brief: p('Nilai fungsi penglihatan dan periksa fundus. Jelaskan temuan yang memerlukan penilaian segera.',
      'Assess visual function and examine the fundus. Explain findings that need urgent assessment.'),
    simulation: { rapd: neuropathy ? 'left' : null, fundus: swelling ? 'papilloedema' : 'normal' },
    groups: [
      setup({ ...details, equipment, position: p('Pasien duduk nyaman dan masih mengenakan koreksi yang biasa dipakai.',
        'The patient is seated comfortably with their usual correction in place.'),
      explanation: p('Jelaskan pengujian ketajaman dan bahwa cahaya terang akan digunakan untuk menilai pupil dan fundus.',
        'Explain acuity testing and that a bright light will be used to assess the pupils and fundus.') }),
      group('vision', 'technique', p('Fungsi penglihatan', 'Visual function'), [
        step('external-look', p('Inspeksi mata dan daerah sekitarnya', 'Inspect the eyes and surrounding structures'),
          p('Tidak tampak ptosis, proptosis atau kemerahan; pupil tampak sama besar.', 'No ptosis, proptosis or redness. Pupils appear equal.'),
          p('Amati posisi mata, kelopak, konjungtiva, sklera dan ukuran pupil.', 'Inspect eye position, lids, conjunctiva, sclera and pupil sizes.'),
          { requires: examReady }),
        ...acuities,
        step('near-vision', p('Uji penglihatan dekat', 'Assess near vision'),
          neuropathy ? p('Pasien membaca lebih lambat dengan mata kiri.', 'The patient reads more slowly through the left eye.')
            : p('Pasien membaca cetakan kecil dengan tiap mata.', 'The patient reads small print with either eye.'),
          p('Uji satu mata tiap kali pada jarak yang ditentukan bagan, dengan koreksi dekat bila perlu.',
            'Test one eye at a time at the chart’s specified distance, using near correction where appropriate.'), { requires: examReady }),
        step('visual-fields', p('Bandingkan lapang pandang dengan konfrontasi', 'Compare visual fields by confrontation'),
          neuropathy ? p('Batas perifer kasar tampak utuh. Pasien melaporkan bagian tengah gambar tampak redup di kiri.',
            'Gross peripheral boundaries appear intact. The patient reports dimmer central detail on the left.')
            : p('Lapang pandang perifer kasar utuh pada konfrontasi.', 'Gross peripheral fields are intact to confrontation.'),
          p('Minta fiksasi pada sasaran dan uji setiap kuadran; bandingkan tiap mata dengan lapang pandang pemeriksa.',
            'Maintain fixation and test each quadrant. Compare each eye’s field with the examiner’s field.'), { requires: examReady }),
        step('colour', p('Bandingkan penglihatan warna', 'Compare colour vision'),
          neuropathy ? p('Warna merah tampak lebih pudar pada mata kiri.', 'Red appears washed out through the left eye.')
            : p('Warna dikenali setara dengan kedua mata.', 'Colour is identified equally with either eye.'),
          p('Berikan pencahayaan sesuai pelat dan uji setiap mata secara terpisah.', 'Use lighting suited to the chart and test each eye separately.'),
          { requires: examReady }),
        step('eye-movements', p('Uji gerak bola mata dan tanyakan diplopia', 'Test eye movements and ask about diplopia'),
          neuropathy ? p('Gerakan penuh tanpa diplopia. Gerak mata kiri memicu nyeri.', 'Full movements without diplopia. Moving the left eye causes pain.')
            : p('Gerak bola mata penuh tanpa diplopia atau nistagmus.', 'Eye movements are full with no diplopia or nystagmus.'),
          p('Gerakkan sasaran melalui posisi pandang utama. Minta pasien menjaga kepala tetap diam.', 'Move the target through cardinal gaze positions. Ask the patient to keep their head still.'),
          { requires: examReady }),
      ]),
      group('pupils', 'findings', p('Refleks pupil', 'Pupillary reflexes'), [
        step('light-reflex', p('Amati respons langsung dan konsensual', 'Observe direct and consensual responses'),
          neuropathy ? p('Kedua pupil dapat berkontraksi; respons simultan lebih kuat saat mata kanan disinari.',
            'Both pupils can constrict. The simultaneous response is stronger when the right eye is illuminated.')
            : p('Penyinaran salah satu mata menyebabkan kedua pupil berkontraksi.', 'Illuminating either eye produces constriction in both pupils.'),
          p('Minta pasien melihat ke jauh. Sinari dari samping dan amati kedua pupil.',
            'Ask the patient to fixate at a distance. Illuminate from the side and observe both pupils.'), { requires: examReady }),
        step('swinging-light', p('Lakukan uji senter bergantian', 'Perform the swinging flashlight test'),
          neuropathy ? p('Saat cahaya berpindah dari kanan ke kiri, kedua pupil tampak melebar relatif: RAPD kiri.',
            'When light moves from right to left, both pupils relatively dilate: a left RAPD.')
            : p('Kontraksi kedua pupil tetap seimbang saat cahaya berpindah. Tidak tampak RAPD.',
              'Constriction remains symmetric as light moves. No RAPD is seen.'),
          p('Gunakan jarak dan intensitas cahaya tetap. Pindahkan cahaya dengan cepat setelah sekitar tiga detik pada setiap mata.',
            'Keep light distance and intensity consistent. Move promptly after approximately three seconds at each eye.'), { requires: ['light-reflex'] }),
        step('accommodation', p('Nilai respons melihat dekat', 'Assess the near response'),
          p('Saat fokus berpindah dari jauh ke dekat, kedua mata konvergen dan pupil berkontraksi.',
            'Eyes converge and pupils constrict when focus shifts from far to near.'),
          p('Minta pasien berpindah dari sasaran jauh ke sasaran dekat.', 'Ask the patient to shift fixation from a distant to a near target.'),
          { requires: examReady }),
      ]),
      group('fundus', 'findings', p('Oftalmoskopi langsung', 'Direct ophthalmoscopy'), [
        step('anterior-segment', p('Mulai dengan melihat segmen anterior', 'Begin with anterior segment inspection'),
          p('Media anterior tampak jernih pada pembesaran simulasi.', 'The anterior media appear clear at simulated magnification.'),
          p('Lensa positif tinggi, misalnya +10 dioptri, membantu menilai bagian depan mata dalam simulasi.',
            'A high positive lens, such as +10 dioptres, helps examine the front of the eye in the simulation.'), { requires: examReady }),
        step('red-reflex', p('Temukan refleks merah', 'Locate the red reflex'),
          p('Refleks merah terlihat pada kedua mata.', 'The red reflex is visible in both eyes.'),
          p('Redupkan ruangan. Mulai dekat 0 D dan arahkan cahaya dari sekitar 15° temporal dengan pasien menatap jauh.',
            'Dim the room. Start near 0 D and direct the light from about 15° temporally while the patient fixates at a distance.'),
          { requires: examReady }),
        step('fundoscopy', p('Ikuti refleks merah dan fokuskan retina', 'Follow the red reflex and focus on the retina'),
          p('Pembuluh retina masuk ke bidang pandang.', 'Retinal vessels come into view.'),
          p('Gunakan mata dan tangan kanan untuk mata kanan pasien, lalu beralih sisi. Sesuaikan fokus dioptri seperlunya.',
            'Use your right eye and hand for the patient’s right eye, then switch sides. Adjust dioptre focus as needed.'), { requires: ['red-reflex'] }),
        step('optic-disc', p('Nilai papil saraf optik', 'Inspect the optic disc'),
          swelling ? p('Batas kedua papil kabur, papil menonjol dan sebagian pembuluh tersamar ketika melintasi tepi.',
            'Both discs are elevated with blurred margins and obscuration of vessels crossing the margins.')
            : p('Papil berwarna merah muda dengan batas tajam; tidak tampak pembengkakan.',
              'Discs are pink and sharply demarcated, with no visible swelling.'),
          p('Ikuti pembuluh ke papil. Nilai warna, batas, elevasi dan rasio cup-to-disc.',
            'Follow a vessel to the disc. Assess colour, margins, elevation and cup-to-disc ratio.'), { requires: ['fundoscopy'] }),
        step('retinal-vessels', p('Telusuri pembuluh dan retina sekitar', 'Trace the retinal vessels and surrounding retina'),
          swelling ? p('Tampak kongesti vena dan perdarahan berbentuk nyala di sekitar papil.',
            'Venous congestion and flame-shaped haemorrhages are visible around the discs.')
            : p('Kaliber pembuluh tampak wajar tanpa perdarahan atau eksudat yang terlihat.',
              'Vessels appear of usual calibre with no visible haemorrhage or exudate.'),
          p('Ikuti arkade pembuluh dan jelaskan batas area retina yang terlihat.', 'Trace vascular arcades and document the extent of retina visualised.'),
          { requires: ['fundoscopy'] }),
        step('macula', p('Nilai makula di akhir pemeriksaan', 'Inspect the macula last'),
          p('Tidak tampak lesi makula pada bidang pandang simulasi.', 'No macular lesion is visible in the simulated field.'),
          p('Minta pasien sebentar melihat cahaya karena langkah ini sering paling menyilaukan.', 'Ask the patient to briefly look into the light, as this step may be most uncomfortable.'),
          { requires: ['fundoscopy'] }),
      ]),
      closing(['optic-disc', 'swinging-light'], neuropathy
        ? p('Ketajaman dan saturasi warna menurun di kiri dengan RAPD kiri. Diskus dapat tampak normal pada neuropati optik retrobulbar.',
          'Left acuity and colour saturation are reduced with a left RAPD. The disc can look normal with retrobulbar optic neuropathy.')
        : swelling ? p('Edema papil bilateral dan keluhan meningkatkan kecurigaan terhadap tekanan intrakranial yang meningkat.',
          'Bilateral disc oedema and symptoms raise concern for raised intracranial pressure.')
          : p('Fungsi penglihatan dan fundus dalam batas yang diharapkan pada simulasi.', 'Visual function and the fundus are within expected limits in this encounter.'),
        swelling || neuropathy ? p('Atur penilaian akut oleh tim mata atau tim gawat darurat sesuai temuan dan jalur lokal.',
          'Arrange urgent ophthalmic or emergency assessment appropriate to the findings and local pathway.')
          : p('Jelaskan temuan dan kapan pasien perlu kembali jika penglihatan berubah.', 'Explain the findings and when to return for changes in vision.')),
    ],
    references: [video('Eye examination and vision assessment', 'YqL6IMGE5os'), video('Direct ophthalmoscopy', 'SVuP5Td23AQ'),
      video('Pupillary reflexes', 'R4e7vcvDgHw'), pupil, eyeGuide],
  });
}

const tari = { patient: 'Tari Kinasih', age: 29, dob: p('11 September 1997', '11 September 1997') };
const eyeNormal = eyeExam({
  ...tari, id: 'eye-fundoscopy',
  complaint: p('Pemeriksaan penglihatan rutin.', 'Routine vision assessment.'),
  opening: p('Saya diminta datang untuk memeriksa kesehatan mata. Saya merasa penglihatan masih seperti biasa.',
    'I was asked to have my eyes checked. My vision feels the same as usual.'),
  questions: { vision: q(p('Biasanya memakai kacamata?', 'Do you usually wear glasses?'),
    p('Ya, saya pakai kacamata untuk melihat jauh.', 'Yes, I wear them for distance.')) },
}, 'normal');
const eyeNeuropathy = eyeExam({
  ...tari, id: 'eye-fundoscopy-rapd',
  complaint: p('Pandangan mata kiri memburuk selama empat hari.', 'Left vision worsening over four days.'),
  opening: p('Mata kiri saya terasa lebih buram beberapa hari ini.', 'My left eye has been blurry for several days.'),
  questions: {
    onset: q(p('Sejak kapan penglihatan berubah?', 'When did your vision change?'), p('Empat hari lalu, lalu makin buram.', 'Four days ago, and it has gradually blurred.')),
    vision: q(p('Apakah warna terlihat berbeda?', 'Do colours look different?'), p('Merah tampak lebih pudar di kiri.', 'Red looks duller on the left.'), ['warna', 'merah', 'colour', 'colors', 'red']),
    pain: q(p('Apakah nyeri saat menggerakkan mata?', 'Does it hurt to move your eyes?'), p('Ya, terutama jika melirik dengan mata kiri.', 'Yes, especially when I look to the side.')),
  },
}, 'neuropathy');
const eyePapilloedema = eyeExam({
  ...tari, id: 'eye-fundoscopy-disc-oedema',
  complaint: p('Sakit kepala progresif dan pandangan menggelap sesaat.', 'Progressive headache and brief visual blackouts.'),
  opening: p('Saya sering sakit kepala belakangan ini. Kadang pandangan gelap sebentar saat berubah posisi.',
    'I’ve been getting headaches, and sometimes my vision goes dark briefly when I change position.'),
  questions: {
    onset: q(p('Sejak kapan sakit kepala muncul?', 'When did the headaches begin?'), p('Sekitar dua minggu lalu dan makin sering.', 'Two weeks ago, and they’re getting more frequent.')),
    vision: q(p('Berapa lama pandangan menggelap?', 'How long does the dimming last?'), p('Hanya beberapa detik, terasa pada kedua mata.', 'Only a few seconds, in both eyes.')),
  },
}, 'papilloedema');

function vestibularExam(side) {
  const [idSide, enSide] = sideNames[side];
  const [idOther, enOther] = sideNames[side === 'right' ? 'left' : 'right'];
  const bima = { patient: 'Bima Iskandar', age: 41, dob: p('12 Maret 1985', '12 March 1985') };
  const equipment = [p('tempat periksa dengan penyangga kepala', 'examination couch with head support'), p('pengatur waktu', 'timer')];
  const movement = (id, label, observation, instruction, requires) => step(id, label, observation, instruction, { requires, pose: 'effort' });
  return createCase({
    ...bima, id: side === 'right' ? 'dix-hallpike-epley' : 'dix-hallpike-epley-left', track: 'neuro',
    title: p('Dix–Hallpike dan manuver Epley', 'Dix–Hallpike test and Epley manoeuvre'),
    room: ent, background: 'room-eye-ent', sprite: 'bima', equipment,
    focus: p('Vertigo posisional dan nistagmus kanal posterior.', 'Positional vertigo and posterior canal nystagmus.'),
    complaint: p('Vertigo singkat saat berguling di tempat tidur.', 'Brief vertigo when rolling in bed.'),
    opening: p('Kamar terasa berputar kalau saya miring ke ' + idSide + ' saat di tempat tidur.', 'The room spins when I roll onto my ' + enSide + ' side in bed.'),
    brief: p('Saring kontraindikasi, uji vertigo posisional, dan pilih manuver yang sesuai bila temuan mendukung BPPV kanal posterior.',
      'Screen for contraindications, test positional vertigo and choose the appropriate manoeuvre if findings support posterior canal BPPV.'),
    questions: {
      onset: q(p('Sejak kapan dan berapa lama tiap episode?', 'When did it start, and how long does each episode last?'),
        p('Mulai lima hari lalu. Tiap kali berputar kurang dari setengah menit.', 'It started five days ago. Each spell lasts less than half a minute.')),
      laterality: q(p('Berputar saat miring ke sisi mana?', 'Which way do you roll when the spinning starts?'),
        p('Terutama kalau miring ke ' + idSide + '.', 'Mainly when I roll onto my ' + enSide + ' side.')),
      hearing: q(p('Pernah ada suara berdenging atau pendengaran menurun?', 'Any ringing or loss of hearing?'),
        p('Tidak. Pendengaran saya seperti biasa.', 'No, my hearing is unchanged.')),
      neck: q(p('Apakah ada nyeri, cedera atau operasi leher?', 'Any neck pain, injury or surgery?'),
        p('Tidak ada masalah pada leher saya.', 'I’ve had no neck problems.'), ['leher', 'neck', 'cervical spine']),
      neurologic: q(p('Adakah pandangan ganda, sulit bicara atau kelemahan baru?', 'Any double vision, slurred speech or new weakness?'),
        p('Tidak ada keluhan seperti itu.', 'I’ve had none of those.'), ['pandangan ganda', 'sulit bicara', 'kelemahan baru', 'double vision', 'slurred speech', 'new weakness']),
    },
    simulation: { bppv: side },
    groups: [
      setup({ ...bima, equipment, position: p('Pasien duduk di tempat periksa, dengan ruang untuk menyangga bahu dan kepala.',
        'The patient is seated on the couch with room to support the shoulders and head.'),
      explanation: p('Jelaskan gerakan dan kemungkinan vertigo singkat. Minta pasien membuka mata selama observasi dan menghentikan bila perlu.',
        'Explain the movements and possible brief vertigo. Ask the patient to keep their eyes open for observation and stop if needed.'),
      safety: [step('safety-screen', p('Saring masalah servikal, pembuluh darah, dan tanda neurologis', 'Screen cervical, vascular and neurological safety'),
        p('Pasien menyangkal cedera atau operasi leher, keterbatasan gerak, dan gejala neurologis baru.',
          'The patient reports no neck injury, surgery, restricted movement or new neurological symptoms.'),
        p('Jangan lakukan manuver standar bila gerak leher tidak aman. Temuan neurologis baru atau nistagmus atipikal perlu pemeriksaan lain.',
          'Avoid the standard manoeuvre if neck movement is unsafe. New neurological signs or atypical nystagmus require a different assessment.'),
        { requires: ['consent'] })] }),
      group('dix-hallpike', 'technique', p('Uji Dix–Hallpike', 'Dix–Hallpike test'), [
        movement('dix-head-turn', p('Putar kepala 45° ke sisi yang diuji', 'Turn the head 45° toward the test side'),
          p('Kepala diputar ke ' + idSide + ' dan disangga.', 'The head is turned to the ' + enSide + ' and supported.'),
          p('Mulai pada sisi yang lebih mungkin menurut riwayat; pertahankan posisi duduk dan sangga kepala.',
            'Start on the more symptomatic side. Maintain seated posture and support the head.'), examReady),
        movement('dix-lower', p('Turunkan ke posisi telentang dengan kepala disangga', 'Lower to supine while supporting the head'),
          p('Pasien telentang dengan kepala ekstensi sekitar 20° dan masih menoleh ke ' + idSide + '.',
            'The patient lies supine, with about 20° of neck extension and the head still turned ' + enSide + '.'),
          p('Turunkan dengan cepat dan terkendali. Pertahankan rotasi dan sangga kepala sepanjang gerakan.',
            'Lower briskly and in a controlled manner. Maintain rotation and head support.'), ['dix-head-turn']),
        movement('dix-observe', p('Amati arah, latensi dan durasi nistagmus', 'Observe nystagmus direction, latency and duration'),
          p('Setelah beberapa detik, vertigo dan nistagmus torsional dengan komponen ke atas muncul pada posisi ' + idSide + ' lalu reda dalam 30 detik.',
            'After a brief latency, vertigo and torsional upbeating nystagmus occur on the ' + enSide + ' and fade within 30 seconds.'),
          p('Amati mata sambil menanyakan gejala. Bila negatif, pertimbangkan uji sisi lain sesuai riwayat.',
            'Watch the eyes and check symptoms. If negative, assess the other side if the history supports it.'), ['dix-lower']),
        movement('dix-sit', p('Bantu pasien kembali duduk dan tunggu sampai stabil', 'Assist back to sitting and wait until steady'),
          p('Pasien kembali duduk dengan bantuan; vertigo mereda.', 'The patient sits back up with assistance and the vertigo settles.'),
          p('Pertahankan penyangga kepala, awasi kemungkinan gejala berulang, dan cek kestabilan.',
            'Maintain head support, watch for recurrent symptoms and check stability.'), ['dix-observe']),
        step('interpret', p('Tentukan sisi dan kanal berdasarkan temuan', 'Identify the affected side and canal'),
          p('Temuan mendukung BPPV kanal posterior ' + idSide + '.', 'Findings support ' + enSide + ' posterior canal BPPV.'),
          p('Gabungkan vertigo singkat, keterlambatan dan nistagmus torsional ke atas; nilai tanda atipikal lebih lanjut.',
            'Integrate brief vertigo, latency and torsional upbeating nystagmus. Investigate atypical findings.'), { requires: ['dix-observe', 'dix-sit'] }),
      ]),
      group('epley', 'technique', p('Manuver reposisi Epley', 'Epley repositioning manoeuvre'), [
        movement('epley-start', p('Mulai kembali pada posisi Dix–Hallpike sisi yang terkena', 'Start in Dix–Hallpike position on the affected side'),
          p('Posisi awal dengan telinga ' + idSide + ' di bawah tercapai.', 'The starting position with the ' + enSide + ' ear down is reached.'),
          p('Terangkan dan minta persetujuan baru. Tunggu sedikitnya 30 detik setelah gejala mereda pada setiap posisi.',
            'Explain the repositioning and obtain renewed consent. Hold each position for at least 30 seconds after symptoms settle.'), ['interpret']),
        movement('epley-turn', p('Putar kepala 90° ke sisi lawan', 'Rotate the head 90° to the opposite side'),
          p('Kepala menghadap sekitar 45° ke ' + idOther + ' dengan ekstensi dipertahankan.', 'The head faces approximately 45° ' + enOther + ' and remains extended.'),
          p('Pertahankan penyangga kepala. Putar ke sisi lawan tanpa mengangkat kepala.', 'Keep the head supported. Turn toward the opposite side without lifting it.'), ['epley-start']),
        movement('epley-roll', p('Gulingkan pasien ke sisi lawan hingga hidung mengarah ke lantai', 'Roll to the opposite side with the nose toward the floor'),
          p('Pasien miring ke ' + idOther + ' dan menatap ke bawah.', 'The patient lies on the ' + enOther + ' side, looking down.'),
          p('Kepala dan tubuh berputar selaras. Pertahankan posisi hingga gejala reda.', 'Turn head and body in alignment. Hold until symptoms settle.'), ['epley-turn']),
        movement('epley-sit', p('Bantu duduk perlahan dan nilai kembali kestabilan', 'Assist slowly to sitting and reassess stability'),
          p('Pasien duduk dan merasa lebih stabil.', 'The patient is seated and feels steadier.'),
          p('Bantu pasien duduk dari sisi tempat periksa; tunggu sebelum pasien berdiri.', 'Assist to sitting at the edge of the couch. Allow time before standing.'), ['epley-roll']),
      ]),
      closing(['epley-sit'], p('Uji dan manuver reposisi tercatat bersama sisi dan respons.', 'Test and repositioning are documented with the affected side and response.'),
        p('Jelaskan kemungkinan kambuh dan rencana evaluasi bila menetap. Gejala neurologis baru memerlukan penilaian segera.',
          'Explain recurrence and follow-up if symptoms persist. New neurological symptoms require immediate assessment.')),
    ],
    references: [video('Dix–Hallpike test and Epley manoeuvre', 'D6qEdlFVxig'), bppvGuide],
  });
}

const optional = { optional: true, requires: ['hygiene', 'consent'] };
export const cranialAdditions = {
  cn5: [step('corneal-sim', p('Interpretasikan refleks kornea pada simulasi', 'Interpret a simulated corneal reflex'),
    p('Rangsang dari sisi luar pada simulasi diikuti kedipan kedua mata.', 'A lateral stimulus in the simulation elicits bilateral blinking.'),
    p('Aferen melalui V1 dan eferen melalui VII. Simulasikan temuan; pemeriksaan langsung memerlukan indikasi dan keterampilan yang sesuai.',
      'V1 is afferent and VII is efferent. Interpret the simulated response. Direct testing requires an indication and appropriate training.'), optional)],
  cn8: [step('hearing-interpret', p('Simpulkan pola Rinne dan Weber', 'Interpret Rinne and Weber together'),
    p('Hantaran udara lebih baik dari tulang bilateral dan Weber di tengah, sesuai hasil skrining simetris.',
      'Air conduction exceeds bone conduction bilaterally and Weber is midline, a symmetric screening result.'),
    p('Pada gangguan konduktif unilateral, Weber biasanya melateralisasi ke telinga yang terkena. Pada gangguan sensorineural unilateral, Weber biasanya ke telinga yang lebih baik.',
      'With unilateral conductive loss, Weber usually lateralises to the affected ear. With unilateral sensorineural loss, it usually lateralises to the better ear.'),
    { optional: true, requires: ['rinne', 'weber'] })],
};

export const cranialSources = [
  video('Cranial nerve examination', 'yZ5kV7dJoZw'),
  video('Corneal reflex assessment', 'H1lJ5VbJzQ0'),
  video('Pupillary reflexes', 'R4e7vcvDgHw'),
  video('Hearing and balance assessment', 'H-DVuHM0Bpo'),
  video('Rinne and Weber tests', 'qYaU5Xo2i58'),
  ref('MSD Manual · How to assess the cranial nerves', 'https://www.msdmanuals.com/professional/neurologic-disorders/neurologic-examination/how-to-assess-the-cranial-nerves'),
];

export const neuroCases = [upperNormal, lowerNormal, eyeNormal, vestibularExam('right')];
export const neuroVariants = [
  upperUmn, lowerS1, eyeNeuropathy, eyePapilloedema, vestibularExam('left'),
].map(entry => ({ ...entry, stationId: neuroCases.find(station => entry.id.startsWith(station.id + '-')).id }));
