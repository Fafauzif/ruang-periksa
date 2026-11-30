import { closing, createCase, examReady, group, pair as p, question as q, ref, setup, step, video } from './clinical-case.js';

const gmc = ref('GMC · Intimate examinations and chaperones', 'https://www.gmc-uk.org/professional-standards/the-professional-standards/intimate-examinations-and-chaperones/intimate-examinations-and-chaperones');
const pelvicGuide = ref('MSD Manual · Pelvic examination', 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/approach-to-the-gynecologic-patient/pelvic-examination');
const screeningGuide = ref('NHS Cervical Screening Programme · Taking cervical samples', 'https://www.gov.uk/government/publications/nhs-cervical-screening-cervical-sample-taker-training/topics-7-and-8-anatomy-physiology-and-taking-cervical-samples');
const stiGuide = ref('CDC · Chlamydial infections and specimen selection', 'https://www.cdc.gov/std/treatment-guidelines/chlamydia.htm');
const antenatalGuide = ref('NICE NG201 · Antenatal care', 'https://www.nice.org.uk/guidance/ng201/chapter/Recommendations');
const hypertensionGuide = ref('NICE NG133 · Hypertension in pregnancy', 'https://www.nice.org.uk/guidance/ng133/chapter/recommendations');
const maternalRoom = p('Poli Kebidanan', 'Antenatal clinic');
const gynaeRoom = p('Poli Ginekologi', 'Gynaecology clinic');
const consultationRoom = p('Ruang Konsultasi', 'Consultation room');
const clara = { patient: 'Clara Hutabarat', age: 34, dob: p('5 Februari 1992', '5 February 1992') };
const noPain = p('Tidak ada nyeri saat ini.', 'There is no pain at present.');
const speculumItem = p('spekulum tipe Cusco', 'Cusco-type speculum');

function pregnantExam(breech) {
  const maya = { patient: 'Maya Lestari', age: 28, dob: p('21 April 1998', '21 April 1998') };
  const equipment = [p('pita ukur nonelastis', 'non-stretch tape'), p('Doppler janin dan gel', 'fetal Doppler and gel'),
    p('bagan pertumbuhan antenatal', 'antenatal growth chart'), p('tensimeter', 'blood pressure cuff')];
  const simulation = { presentation: breech ? 'breech' : 'cephalic', sfh: breech ? 35 : 37, fhr: breech ? 144 : 138,
    fetalBack: breech ? 'right' : 'left', gestation: breech ? 36 : 38 };
  const { sfh, fhr, gestation } = simulation;
  const palpate = (id, label, observation, instruction, requires) => step(id, label, observation, instruction,
    { requires, pose: 'effort' });
  return createCase({
    ...maya, id: breech ? 'pregnant-abdomen-breech' : 'pregnant-abdomen', track: 'obgyn', room: maternalRoom,
    title: p('Abdomen ibu hamil', 'Obstetric abdominal examination'), background: 'room-antenatal', sprite: 'maya', equipment,
    focus: p('Tinggi fundus, empat manuver Leopold dan denyut jantung janin.', 'Fundal height, four Leopold manoeuvres and fetal heart rate.'),
    complaint: p('Kontrol kehamilan tunggal pada ' + gestation + ' minggu.', 'Routine singleton pregnancy review at ' + gestation + ' weeks.'),
    opening: breech ? p('Ini kontrol 36 minggu. Belakangan tendangannya terasa lebih rendah, tapi masih aktif seperti biasa.',
      'This is my 36-week visit. The kicks feel lower lately, but the baby is still as active as usual.')
      : p('Gerak bayinya seperti biasa. Hari ini saya ingin tahu apakah kepalanya sudah turun.',
        'The baby is moving as usual. I’m wondering whether the head has moved down yet.'),
    brief: p('Periksa abdomen obstetri dengan menjaga kenyamanan. Ukur tinggi fundus, nilai letak dan presentasi, dan catat denyut jantung janin.',
      'Examine the pregnant abdomen comfortably. Measure fundal height, assess lie and presentation, and record the fetal heart rate.'),
    questions: {
      gestation: q(p('Berapa minggu usia kehamilannya?', 'How many weeks pregnant are you?'),
        p('Menurut USG awal, sekarang ' + gestation + ' minggu. Perkiraan lahir sekitar ' + (40 - gestation) + ' minggu lagi.',
          'I’m ' + gestation + ' weeks according to the dating scan. My due date is about ' + (40 - gestation) + ' weeks away.'),
        ['usia kehamilan', 'minggu kehamilan', 'berapa minggu', 'berapa bulan', 'hpl', 'months pregnant', 'weeks pregnant', 'gestation', 'due date']),
      fetal_movement: q(p('Apakah gerakan bayi berubah?', 'Have the baby’s movements changed?'),
        p('Gerakannya masih sesering biasanya.', 'The baby is moving as often as usual.'),
        ['gerak bayi', 'gerakan bayi', 'janin bergerak', 'gerak janin', 'baby moving', 'movements', 'kicks']),
      pain: q(p('Ada nyeri atau kontraksi saat ini?', 'Any pain or contractions now?'), noPain),
      history: q(p('Bagaimana pemeriksaan kehamilan sejauh ini?', 'How have your antenatal checks been?'),
        p('Ini kehamilan pertama. Hasil kontrol sebelumnya baik.', 'This is my first pregnancy. Previous checks have been fine.')),
    },
    simulation,
    groups: [
      setup({ ...maya, equipment, position: p('Ibu setengah berbaring dengan sedikit kemiringan ke kiri; abdomen terbuka seperlunya.',
        'The patient is semi-recumbent with a slight left tilt and the abdomen exposed only as needed.'),
      explanation: p('Jelaskan pengamatan, perabaan, pengukuran dan pendengaran janin. Tanyakan bila ada rasa tidak nyaman.',
        'Explain inspection, palpation, measurement and fetal heart assessment. Ask the patient to report discomfort.'),
      safety: [step('safety-screen', p('Tanyakan nyeri dan gerak janin; tawarkan berkemih', 'Ask about pain and fetal movements; offer bladder emptying'),
        p('Gerak janin biasa, tanpa nyeri. Kandung kemih dikosongkan.', 'Fetal movements are usual and there is no pain. The bladder is empty.'),
        p('Tinjau usia gestasi dan bagan pertumbuhan. Bila ibu pusing atau mual dalam posisi telentang, geser ke sisi kiri.',
          'Review gestational age and the growth chart. If lying back causes dizziness or nausea, shift the patient onto her left side.'), { requires: ['consent'] })] }),
      group('abdomen', 'technique', p('Inspeksi dan pengukuran', 'Inspection and measurement'), [
        step('maternal-check', p('Amati keadaan umum ibu dan ukur nadi', 'Inspect maternal wellbeing and check pulse'),
          p('Ibu nyaman dan nadi teratur, 80 per menit.', 'The patient is comfortable with a regular pulse of 80 per minute.'),
          p('Cocokkan kondisi umum dan nadi ibu dengan konteks kunjungan.', 'Review maternal wellbeing and pulse in the context of the visit.'),
          { requires: examReady }),
        step('inspect', p('Inspeksi abdomen sebelum palpasi', 'Inspect the abdomen before palpation'),
          p('Abdomen gravid dengan linea nigra dan tanpa bekas sayatan yang terlihat.', 'Gravid abdomen with linea nigra and no visible surgical scars.'),
          p('Perhatikan bentuk abdomen, bekas operasi dan gerak janin yang tampak.', 'Note contour, scars and visible fetal movement.'), { requires: examReady }),
        palpate('sfh', p('Ukur tinggi fundus uteri dengan pita nonelastis', 'Measure symphysis–fundal height with non-stretch tape'),
          p('Tinggi simfisis–fundus ' + sfh + ' cm; catat pada grafik pertumbuhan yang sesuai.',
            'Symphysis–fundal height is ' + sfh + ' cm. Plot it on the appropriate growth chart.'),
          p('Temukan fundus dan tepi atas simfisis pubis. Rentangkan pita di sumbu uterus, angka menghadap ke bawah saat menempatkan pita.',
            'Locate the fundus and the upper border of the pubic symphysis. Align tape with the uterine axis and keep the scale facing down while positioning.'), ['inspect']),
      ]),
      group('leopold', 'findings', p('Manuver Leopold dan denyut janin', 'Leopold manoeuvres and fetal heart'), [
        palpate('leopold-fundal', p('Leopold I · Tentukan kutub di fundus', 'Leopold I · Identify the fundal pole'),
          breech ? p('Massa bulat, keras dan bergerak teraba di fundus.', 'A round, firm, mobile pole is felt in the fundus.')
            : p('Bagian lebih lunak, lebar dan kurang bulat teraba di fundus.', 'A broader, softer and less rounded pole is felt in the fundus.'),
          p('Raba fundus dengan kedua telapak. Bedakan karakter kepala dan bokong.', 'Palpate the fundus with both palms. Distinguish the head from the breech.'), ['inspect']),
        palpate('leopold-lateral', p('Leopold II · Temukan punggung dan bagian kecil', 'Leopold II · Identify the back and small parts'),
          breech ? p('Permukaan rata teraba di kanan; bagian kecil teraba di kiri.', 'A smooth surface is felt on the right, and small parts on the left.')
            : p('Permukaan rata teraba di kiri; bagian kecil teraba di kanan.', 'A smooth surface is felt on the left, and small parts on the right.'),
          p('Sangga satu sisi dan raba sisi lain bergantian. Nilai letak dari kedua kutub dan punggung.',
            'Stabilise one side and palpate the other, then switch. Infer lie from the poles and the back.'), ['leopold-fundal']),
        palpate('leopold-pawlik', p('Leopold III · Tentukan bagian terbawah', 'Leopold III · Identify the presenting part'),
          breech ? p('Bagian lunak dan tidak bulat berada di atas simfisis.', 'A soft, less rounded pole lies above the symphysis.')
            : p('Bagian keras dan bulat teraba di atas simfisis.', 'A firm, rounded pole is felt above the symphysis.'),
          p('Raba perlahan tepat di atas simfisis. Nilai bentuk dan mobilitas bagian terbawah.', 'Palpate gently just above the symphysis. Assess the presenting part and its mobility.'), ['leopold-lateral']),
        palpate('leopold-pelvic', p('Leopold IV · Nilai bagian yang turun ke panggul', 'Leopold IV · Assess descent into the pelvis'),
          breech ? p('Temuan mendukung letak longitudinal dan presentasi bokong. Nilai presentasi dengan USG.',
            'Findings suggest longitudinal lie and breech presentation. Confirm presentation by ultrasound.')
            : p('Letak longitudinal, presentasi kepala; 2/5 kepala teraba di atas pintu atas panggul.',
              'Longitudinal lie and cephalic presentation; two-fifths of the head is palpable above the pelvic brim.'),
          p('Menghadap kaki ibu, raba pelan ke arah pintu atas panggul. Pada presentasi kepala, catat bagian kepala yang masih teraba dalam perlima.',
            'Face the patient’s feet and palpate gently toward the pelvic brim. For a cephalic presentation, record fifths of the head still palpable.'), ['leopold-pawlik']),
        palpate('fetal-heart', p('Dengarkan denyut jantung janin', 'Auscultate the fetal heart'),
          p('Denyut janin ' + fhr + ' per menit, teratur dan berbeda dari nadi ibu.',
            'The fetal heart rate is ' + fhr + ' per minute, regular and distinct from the maternal pulse.'),
          p('Arahkan Doppler ke daerah punggung janin; biasanya di bawah pusat pada presentasi kepala dan di atas pusat pada bokong. Bedakan dari nadi ibu.',
            'Place the Doppler over the fetal back, generally below the umbilicus in cephalic presentation and above it in breech. Distinguish it from maternal pulse.'), ['leopold-lateral', 'leopold-pelvic']),
      ]),
      closing(['sfh', 'fetal-heart'], breech ? p('Diduga presentasi bokong pada usia 36 minggu. Perlu konfirmasi dengan USG.',
        'Breech presentation is suspected at 36 weeks. Confirm by ultrasound.')
        : p('Presentasi kepala dengan punggung di kiri. Denyut janin teridentifikasi dan tinggi fundus dicatat pada grafik.',
          'Cephalic presentation with the back on the left. Fetal heart rate is identified and fundal height plotted.'),
        p('Tinjau tekanan darah dan urin sesuai kunjungan. Jelaskan kapan harus segera menghubungi layanan maternitas bila gerak janin berkurang.',
          'Review blood pressure and urine as appropriate. Explain when to contact maternity services immediately if fetal movements decrease.')),
    ],
    references: [video('Obstetric abdominal examination', '-pkkgBX7OFQ'), video('Types of fetal position', '-CLxiLOXdH4'), antenatalGuide],
  });
}

const pelvicSafety = step('safety-screen', p('Tanyakan nyeri dan kemungkinan hamil; tawarkan berkemih',
  'Ask about pain and pregnancy; offer bladder emptying'),
p('Pasien menyangkal kemungkinan hamil. Ia dapat berkemih dan bersiap dengan privasi.',
  'The patient reports no possibility of pregnancy and can empty her bladder and get ready in private.'),
p('Tanyakan nyeri, perdarahan dan alergi terhadap perlengkapan. Tawarkan kesempatan berkemih dan beri kain penutup.',
  'Ask about pain, bleeding and allergies to equipment. Offer bladder emptying and a cover.'), { requires: ['consent'] });

const external = step('external-inspect', p('Periksa vulva dan perineum', 'Inspect vulva and perineum'),
  p('Tidak tampak lesi atau iritasi pada genitalia eksterna.', 'No external genital lesions or irritation are seen.'),
  p('Jaga area lain tetap tertutup. Perhatikan kulit, sekret, lesi, dan prolaps bila relevan.',
    'Keep other areas covered. Note skin changes, discharge, lesions and prolapse if relevant.'), { requires: examReady });

const confirmInternal = step('confirm-internal', p('Jelaskan langkah internal dan konfirmasi izin', 'Explain the internal step and reconfirm consent'),
  p('Pasien ingin melanjutkan pemeriksaan internal.', 'The patient wishes to proceed with the internal examination.'),
  p('Jelaskan langkah berikutnya sebelum menyentuh. Hentikan bila diminta atau timbul nyeri bermakna.',
    'Explain the next step before contact. Stop if requested or if substantial pain occurs.'),
  { requires: ['external-inspect'], pose: 'speak' });

const pelvicQuestions = {
  chaperone: q(p('Apakah Anda ingin pendamping klinis terlatih hadir?', 'Would you like a trained chaperone present?'),
    p('Ya, saya lebih nyaman jika ada pendamping.', 'Yes. I’d feel more comfortable with a chaperone.'),
    ['pendamping', 'chaperone']),
  pregnancy: q(p('Apakah ada kemungkinan sedang hamil?', 'Is there any chance you might be pregnant?'),
    p('Tidak, Dok.', 'No.'), ['kemungkinan hamil', 'mungkin hamil', 'hamil', 'pregnant', 'pregnancy test']),
  medications: q(p('Apakah Anda sedang minum obat atau memakai obat vagina?', 'Do you take any medicines or use vaginal treatments?'),
    p('Tidak ada obat rutin atau obat vagina yang sedang saya gunakan.', 'I’m not taking any regular medicines or using vaginal treatments.'),
    ['obat', 'obat vagina', 'medicines', 'medications', 'vaginal treatments']),
  allergies: q(p('Apakah ada alergi terhadap lateks atau pelumas?', 'Are you allergic to latex or lubricant?'),
    p('Sejauh ini saya tidak pernah bereaksi terhadap lateks atau pelumas.', 'I haven’t had a reaction to latex or lubricant.'),
    ['alergi', 'lateks', 'pelumas', 'latex', 'lubricant', 'allergy', 'allergies']),
  concerns: q(p('Ada yang membuat Anda khawatir tentang pemeriksaan ini?', 'Is there anything that worries you about this examination?'),
    p('Tolong beri tahu sebelum alat atau tangan masuk. Saya akan bilang kalau terasa sakit.',
      'Please tell me before inserting anything. I’ll speak up if it hurts.')),
};

function cervicalExam(type, changed) {
  const titles = {
    speculum: p('Pemeriksaan spekulum', 'Speculum examination'),
    smear: p('Skrining serviks', 'Cervical screening'),
    swabs: p('Swab vagina dan serviks', 'Vaginal and cervical swabs'),
  };
  const id = { speculum: 'speculum-exam', smear: 'cervical-smear', swabs: 'vaginal-swabs' }[type];
  const equipment = [speculumItem, p('lampu periksa', 'examination light'), p('sarung tangan dan pelumas yang sesuai', 'gloves and compatible lubricant')];
  const source = {
    speculum: [video('Speculum examination', 'NEVyzP82T1U')],
    smear: [video('Cervical screening sample', 'XllmA5dLPqs'), screeningGuide],
    swabs: [video('Vaginal swabs', 'DdWVmIBhMn0'), stiGuide],
  }[type];
  const notes = {
    speculum: {
      focus: p('Persetujuan, visualisasi serviks dan pelepasan aman.', 'Consent, cervical visualisation and safe withdrawal.'),
      complaint: changed ? p('Bercak darah berulang setelah berhubungan.', 'Recurrent light bleeding after sex.')
        : p('Pemeriksaan sebelum pembahasan kontrasepsi.', 'Examination for a planned contraceptive review.'),
      opening: changed ? p('Dua kali ada bercak setelah berhubungan. Saya ingin tahu penyebabnya.',
        'I’ve had spotting after sex twice. I’d like to find out why.')
        : p('Dokter sebelumnya menjelaskan bahwa serviks saya perlu diperiksa sebelum rencana pemasangan kontrasepsi.',
          'The other doctor explained that my cervix needs checking before the planned contraception fitting.'),
    },
    smear: {
      focus: p('Pilih kit, ambil sampel dan pastikan tindak lanjut.', 'Confirm kit, take a sample and arrange follow-up.'),
      complaint: p('Memenuhi syarat skrining HPV rutin, tanpa keluhan aktif.', 'Eligible for routine HPV screening, with no current symptoms.'),
      opening: changed ? p('Saya pernah tidak nyaman waktu skrining. Boleh pelan-pelan dan beri tahu sebelum mulai?',
        'My last screen was uncomfortable. Could you take it slowly and tell me before you start?')
        : p('Saya dapat undangan skrining HPV rutin. Saya tidak ada keluhan.', 'I received an invitation for routine HPV screening. I haven’t had any symptoms.'),
    },
    swabs: {
      focus: p('Tentukan lokasi dan jenis sampel untuk masing-masing uji.', 'Match the site and specimen to each requested test.'),
      complaint: changed ? p('Sekret mukopurulen diduga setelah pajanan IMS.', 'Possible mucopurulent discharge following STI exposure.')
        : p('Keputihan berubah setelah pasangan melaporkan IMS.', 'Change in discharge after a partner reported an STI.'),
      opening: changed ? p('Keputihan lebih banyak dan warnanya berubah. Pasangan saya bilang dia sedang diperiksa untuk IMS.',
        'There’s more discharge than usual and the colour has changed. My partner says they’re being assessed for an STI.')
        : p('Saya ingin diperiksa setelah pasangan bilang hasil tes gonorenya positif. Sekret saya berbeda dari biasanya.',
          'My partner had a positive gonorrhoea test. I’d like testing because my discharge has changed.'),
    },
  }[type];
  const smear = type === 'smear';
  const swabs = type === 'swabs';
  if (smear) equipment.push(p('sikat berbentuk sapu Cervex-Brush dan vial kit', 'Cervex-Brush broom and kit vial'));
  if (swabs) equipment.push(p('media swab vagina dan endoserviks sesuai uji', 'vaginal and endocervical swabs with test-specific media'));
  const isPolyp = type === 'speculum' && changed;
  const discharge = swabs && changed;
  const cervix = isPolyp ? p('Terlihat lesi bertangkai halus yang menonjol dari ostium serviks. Bercak ringan terlihat.',
    'A smooth pedunculated lesion protrudes from the cervical os, with light spotting.')
    : discharge ? p('Sekret kuning mukopurulen tampak pada ostium; serviks mudah berdarah saat tersentuh.',
      'Yellow mucopurulent discharge is visible at the os and the cervix bleeds readily on contact.')
      : smear && changed ? p('Seluruh zona transformasi terlihat; tampak ektropion halus tanpa lesi mencurigakan.',
        'The whole visible transformation zone is exposed; a smooth ectropion is present without a suspicious lesion.')
        : p('Dinding vagina tampak sehat. Serviks tampak halus dengan ostium tertutup.',
          'The vaginal walls look healthy. The cervix is smooth with a closed os.');
  const retain = swabs ? ['high-vaginal-swab', 'endocervical-swab'] : smear ? ['fix-sample'] : ['inspect-cervix'];
  const inSpeculum = [
    step('prepare-speculum', p('Pilih ukuran dan siapkan spekulum', 'Select the size and prepare the speculum'),
      p('Ukuran sesuai dan spekulum siap digunakan.', 'The speculum is appropriately sized and ready.'),
      p('Cek suhu yang nyaman. Gunakan sedikit pelumas yang kompatibel dengan pemeriksaan dan kit, jauh dari ujung. Jangan mengontaminasi bilah.',
        'Check for a comfortable temperature. Use a small amount of test-compatible lubricant away from the tip. Keep the blades uncontaminated.'),
      { requires: smear ? ['confirm-internal', 'verify-screening'] : ['confirm-internal'] }),
    step('insert-speculum', p('Masukkan bilah tertutup secara perlahan', 'Insert the closed blades gently'),
      p('Spekulum masuk tanpa dorongan paksa; pasien masih nyaman.', 'The speculum advances without force and the patient remains comfortable.'),
      p('Pisahkan labia. Arahkan bilah tertutup ke posterior mengikuti sumbu vagina, dari posisi miring. Jangan memaksa bila nyeri atau ada tahanan.',
        'Separate the labia. Introduce the closed blades posteriorly along the vaginal axis from an oblique orientation. Do not force through pain or resistance.'),
      { requires: ['prepare-speculum'] }),
    step('rotate-speculum', p('Sejajarkan bilah setelah masuk', 'Align the blades after insertion'),
      p('Bilah diputar perlahan hingga orientasi horizontal untuk melihat serviks.', 'The blades are gently rotated to align horizontally for cervical visualisation.'),
      p('Arah rotasi bergantung orientasi awal dan alat. Sesuaikan tanpa menekan jaringan.',
        'Rotation depends on initial orientation and instrument. Adjust without pressing on tissue.'), { requires: ['insert-speculum'] }),
    step('open-speculum', p('Buka perlahan dan kunci saat serviks terlihat', 'Open slowly and secure when the cervix is visible'),
      p('Serviks terlihat utuh; posisi bilah stabil.', 'The full cervix is visible and the blades are stable.'),
      p('Beri tahu pasien bahwa tekanan dapat terasa. Buka secukupnya, lalu gunakan pengunci dengan lembut.',
        'Warn that pressure may be felt. Open only as far as needed, then secure gently.'), { requires: ['rotate-speculum'] }),
    step('inspect-cervix', p('Nilai serviks, ostium dan dinding vagina', 'Inspect the cervix, os and vaginal walls'),
      cervix, p('Catat lokasi, bentuk, sekret dan perdarahan. Penampakan saja tidak memastikan diagnosis.',
        'Document location, appearance, discharge and bleeding. Appearance alone cannot establish the diagnosis.'), { requires: ['open-speculum'] }),
  ];
  if (smear) inSpeculum.push(
    step('collect-smear', p('Ambil sampel dengan lima putaran penuh sesuai kit', 'Collect the sample with five complete turns for this kit'),
      p('Sikat berbentuk sapu menyentuh zona transformasi serviks dan menyelesaikan lima putaran searah jarum jam.',
        'The broom contacts the cervical transformation zone and completes five clockwise turns.'),
      p('Pusatkan bulu tengah pada ostium dan pastikan bulu luar menyentuh ektoserviks. Lima putaran berlaku untuk Cervex-Brush dalam skenario ini; ikuti petunjuk kit lokal.',
        'Centre the inner bristles in the os and keep the outer bristles in contact with the ectocervix. Five turns apply to the Cervex-Brush in this scenario. Follow the local kit instructions.'), { requires: ['inspect-cervix', 'verify-screening'] }),
    step('fix-sample', p('Pindahkan sampel segera ke vial kit', 'Transfer the sample immediately to the kit vial'),
      p('Sampel masuk ke media dan vial ditutup rapat.', 'The sample is transferred into medium and the vial is sealed.'),
      p('Pada kit simulasi ini bilas bulu ke dalam media sebelum spekulum dilepas. Kit lain mungkin meminta kepala sikat dipatahkan ke vial.',
        'For this simulated kit, rinse the bristles into the medium before removing the speculum. Other kits may require detaching the brush head into the vial.'), { requires: ['collect-smear'] }),
  );
  if (swabs) inSpeculum.push(
    step('high-vaginal-swab', p('Ambil swab vagina bagian atas sesuai permintaan', 'Take the requested high vaginal swab'),
      p('Sampel diambil dari dinding vagina bagian atas dan masuk media yang sesuai.', 'The sample is taken from the upper vaginal wall and placed in the appropriate medium.'),
      p('Ambil sampel untuk evaluasi keputihan dari lokasi yang diminta laboratorium. Jaga ujung swab tetap bersih sampai menyentuh lokasi sampel.',
        'Use the site requested by the laboratory for discharge evaluation. Keep the swab tip clean until contact with the sampling site.'), { requires: ['inspect-cervix'] }),
    step('endocervical-swab', p('Ambil swab endoserviks sesuai uji yang diminta', 'Take the test-specific endocervical swab'),
      p('Sampel endoserviks masuk ke media uji yang terpisah.', 'The endocervical specimen is placed in separate test medium.'),
      p('Pada skenario ini laboratorium meminta sampel endoserviks untuk kultur gonokokus. Bila kit mengharuskan, singkirkan mukus dengan swab terpisah. Ikuti petunjuk setempat.',
        'Here the laboratory requests an endocervical sample for gonococcal culture. If the kit specifies it, remove excess mucus with a separate swab. Follow local instructions.'), { requires: ['high-vaginal-swab'] }),
  );
  inSpeculum.push(step('remove-speculum', p('Buka kunci dan tarik spekulum dengan aman', 'Release the lock and withdraw the speculum safely'),
    p('Spekulum dilepas tanpa menjepit jaringan. Pasien ditutup kembali, ditawari tisu, dan diberi privasi untuk berpakaian.',
      'The speculum clears the tissue. The patient is covered, offered wipes and given privacy to dress.'),
    p('Lepaskan kunci dan tarik perlahan dengan bilah masih sedikit terbuka sampai melewati serviks. Amati dinding vagina, lalu tawarkan tisu dan waktu berpakaian.',
      'Unlock and withdraw with the blades still partly open until the cervix is clear. Inspect the vaginal walls, then offer wipes and privacy to dress.'), { requires: retain }));
  const specimens = smear || swabs ? [group('specimens', 'safety', p('Identifikasi dan pengiriman sampel', 'Specimen identification and transport'), [
    step(smear ? 'label-sample' : 'label-samples', p('Labeli sampel dan cocokkan formulir', 'Label the specimen and verify the request'),
      p('Identitas, lokasi, waktu pengambilan dan uji sesuai dengan permintaan laboratorium.',
        'Identifiers, site, collection time and test match the laboratory request.'),
      p('Gunakan identitas yang sudah dicocokkan. Untuk swab, bedakan lokasi dan media. Jelaskan mekanisme hasil dan buat rencana tindak lanjut.',
        'Use verified patient identifiers. For swabs, distinguish sites and media. Explain results delivery and arrange follow-up.'), { requires: ['remove-speculum'] }),
  ])] : [];
  return createCase({
    ...clara, id: changed ? id + '-' + { speculum: 'spotting', smear: 'repeat', swabs: 'cervicitis' }[type] : id,
    track: 'obgyn', title: titles[type], room: gynaeRoom, background: 'room-antenatal', sprite: 'clara', equipment, ...notes,
    brief: p('Siapkan alat, jaga privasi dan persetujuan, lalu lakukan pemeriksaan dan tindak lanjut yang sesuai dengan permintaan.',
      'Prepare equipment, maintain privacy and consent, and perform the examination and follow-up indicated by the request.'),
    questions: {
      ...pelvicQuestions,
      bleeding: q(p('Apakah ada perdarahan di luar haid atau setelah berhubungan?', 'Any bleeding between periods or after sex?'),
        isPolyp ? p('Ada bercak ringan dua kali seusai berhubungan. Di luar itu tidak ada.',
          'I’ve had slight spotting twice after sex. No bleeding otherwise.')
          : p('Tidak, siklus saya seperti biasa.', 'No, my periods are as usual.'),
        ['perdarahan', 'bercak', 'flek', 'haid', 'menstruasi', 'spotting', 'bleeding', 'period', 'periods', 'postcoital']),
      discharge: q(p('Apakah ada perubahan keputihan?', 'Have you noticed a change in discharge?'),
        discharge ? p('Keputihan lebih banyak dan agak kuning.', 'There is more discharge and it is a little yellow.')
          : swabs ? p('Agak lebih banyak dari biasanya. Tidak ada nyeri panggul.', 'A little more than usual. There’s no pelvic pain.')
            : p('Tidak ada perubahan.', 'No change.'), ['keputihan', 'sekret', 'discharge']),
      pain: q(p('Apakah sekarang ada nyeri?', 'Are you in any pain now?'), noPain),
    },
    simulation: { cervix: isPolyp ? 'polyp' : discharge ? 'cervicitis' : smear && changed ? 'ectropion' : 'normal' },
    groups: [
      setup({ ...clara, equipment, intimate: true, safety: [pelvicSafety],
        position: p('Setelah berganti dengan privasi, pasien telentang dengan lutut ditekuk dan terbuka perlahan. Penutup dan lampu siap.',
          'After changing in private, the patient lies with knees bent and gently apart. Draping and examination light are ready.'),
        explanation: p('Jelaskan inspeksi luar, spekulum dan sampel bila diperlukan. Jelaskan bahwa tindakan dapat dihentikan kapan pun.',
          'Explain external inspection, the speculum and any samples required. Make clear the examination can stop at any point.') }),
      group('external', 'technique', p('Penilaian sebelum pemeriksaan internal', 'Assessment before internal examination'), [
        ...(smear ? [step('verify-screening', p('Konfirmasi peserta memenuhi syarat skrining', 'Confirm screening eligibility'),
          p('Undangan dan riwayat skrining cocok. Pasien tidak melaporkan gejala yang memerlukan evaluasi diagnostik.',
            'The invitation and screening history are verified. No symptoms require diagnostic assessment.'),
          p('Tinjau hasil sebelumnya, kemungkinan hamil dan gejala. Perdarahan yang menetap atau serviks yang mencurigakan perlu evaluasi diagnostik melalui jalur setempat.',
            'Review previous results, pregnancy possibility and symptoms. Persistent bleeding or a suspicious cervix requires diagnostic assessment through the local pathway.'), { requires: ['safety-screen'] })] : []),
        external,
        ...(type === 'speculum' ? [
          step('groin-nodes', p('Periksa kelenjar inguinal di kedua sisi bila relevan', 'Palpate inguinal nodes on both sides when appropriate'),
            p('Tidak teraba kelenjar inguinal yang membesar atau nyeri tekan.', 'There are no enlarged or tender inguinal nodes.'),
            p('Jelaskan palpasi lipat paha, lanjutkan hanya dengan izin, dan bandingkan kedua sisi.',
              'Explain groin palpation, proceed with permission and compare sides.'), { requires: ['external-inspect'], optional: true }),
          step('cough-prolapse', p('Minta pasien batuk bila perlu untuk menilai prolaps', 'Ask the patient to cough when assessing for prolapse'),
            p('Tidak tampak penonjolan dinding vagina saat batuk.', 'No vaginal wall bulge is visible on coughing.'),
            p('Jelaskan tujuannya. Perhatikan apakah dinding vagina turun ketika pasien batuk.',
              'Explain the purpose. Look for vaginal wall descent when the patient coughs.'), { requires: ['external-inspect'], optional: true }),
        ] : []),
        ...(swabs ? [step('lower-vaginal-swab', p('Ambil swab vagina bawah untuk NAAT', 'Take a lower vaginal swab for NAAT'),
          p('Sampel vagina bawah dipindahkan ke media NAAT.', 'The lower vaginal specimen is transferred to NAAT medium.'),
          p('Swab vagina merupakan spesimen NAAT yang lazim untuk klamidia dan gonore. Gunakan kit yang sesuai; swab mandiri dapat menjadi pilihan bila pemeriksaan internal tidak diperlukan.',
            'Vaginal swabs are commonly used for chlamydia and gonorrhoea NAAT. Use the correct kit. Self-collection is an option when internal examination is unnecessary.'), { requires: ['external-inspect'] })] : []),
        { ...confirmInternal, requires: swabs ? ['lower-vaginal-swab'] : ['external-inspect'] },
      ]),
      group('speculum', 'technique', p('Pemeriksaan dengan spekulum', 'Speculum examination'), inSpeculum),
      ...specimens,
      closing([smear ? 'label-sample' : swabs ? 'label-samples' : 'remove-speculum'],
        isPolyp ? p('Lesi dan riwayat bercak dijelaskan. Pasien perlu evaluasi ginekologi sesuai jalur setempat.',
          'The lesion and spotting are discussed. The patient needs gynaecological assessment through the local pathway.')
          : smear ? p('Sampel skrining siap dikirim. Penampakan serviks tidak menentukan hasil HPV.',
            'The screening sample is ready for the laboratory. Cervical appearance does not determine the HPV result.')
            : swabs ? p('Sampel dikirim. Evaluasi IMS dan rencana penanganan dilakukan sesuai riwayat serta temuan.',
              'Specimens are sent. STI assessment and management planning follow the history and findings.')
              : p('Tidak terlihat kelainan pada pemeriksaan ini. Temuan dan rencana dilaporkan.',
                'No abnormality is visible in this examination. Findings and the next steps are explained.'),
        smear ? p('Beri tahu kapan dan bagaimana hasil disampaikan; minta pasien mencari pertolongan bila perdarahan banyak atau menetap.',
          'Explain how and when results will arrive. Advise review if bleeding is heavy or persistent.')
          : swabs ? p('Bahas kerahasiaan hasil, tindak lanjut pasangan dan penilaian segera bila demam atau nyeri panggul muncul.',
            'Discuss confidential results, partner follow-up and urgent assessment if fever or pelvic pain develops.')
            : p('Catat temuan dan identitas pendamping. Atur penilaian lanjutan bila ada perdarahan berulang atau temuan mencurigakan.',
              'Document findings and the chaperone’s identity. Arrange further evaluation for persistent bleeding or suspicious findings.')),
    ],
    references: [...source, pelvicGuide, gmc, ...(type === 'speculum' ? [
      ref('Geeky Medics · Speculum examination checklist', 'https://geekymedics.com/wp-content/uploads/2025/02/Speculum-Examination-OSCE-Checklist-Geeky-Medics.pdf'),
    ] : [])],
  });
}

function bimanualExam(fibroid) {
  const equipment = [p('sarung tangan', 'gloves'), p('pelumas yang sesuai', 'compatible lubricant'), p('lampu dan kain penutup', 'light and drape')];
  return createCase({
    ...clara, id: fibroid ? 'bimanual-pv-bulky-uterus' : 'bimanual-pv', track: 'obgyn', room: gynaeRoom,
    title: p('Pemeriksaan bimanual', 'Bimanual examination'), background: 'room-antenatal', sprite: 'clara', equipment,
    focus: p('Palpasi serviks, uterus dan adneksa.', 'Palpation of the cervix, uterus and adnexa.'),
    complaint: fibroid ? p('Haid lebih banyak dengan rasa penuh di panggul.', 'Heavier periods with pelvic fullness.')
      : p('Keluhan tekanan panggul sesekali tanpa nyeri akut.', 'Intermittent pelvic pressure without acute pain.'),
    opening: fibroid ? p('Haid saya makin banyak beberapa bulan ini. Bagian bawah perut juga terasa penuh.',
      'My periods have become heavier over the past few months. My lower abdomen also feels full.')
      : p('Kadang terasa seperti ada tekanan di bawah perut. Hari ini tidak sakit.',
        'I sometimes feel pressure in my lower abdomen. There’s no pain today.'),
    brief: p('Lakukan pemeriksaan bimanual dengan pendamping klinis dan izin. Nilai nyeri, ukuran dan mobilitas sebelum merangkum.',
      'Perform a chaperoned bimanual examination with consent. Assess tenderness, size and mobility before summarising.'),
    questions: {
      ...pelvicQuestions,
      bleeding: q(p('Apakah jumlah darah haid berubah?', 'Has the amount of menstrual bleeding changed?'),
        fibroid ? p('Dua hari pertama lebih banyak dari biasanya dalam empat siklus terakhir.',
          'The first two days have been heavier than usual for the last four cycles.')
          : p('Tidak, jumlah dan jadwalnya seperti biasa.', 'No, the amount and timing are unchanged.'),
        ['perdarahan', 'haid', 'menstruasi', 'periods', 'bleeding', 'menstrual']),
      pain: q(p('Apakah ada nyeri panggul atau perut sekarang?', 'Do you have any pelvic or abdominal pain now?'), noPain),
    },
    groups: [
      setup({ ...clara, equipment, intimate: true, safety: [pelvicSafety],
        position: p('Pasien telentang dengan lutut ditekuk dan disangga, serta tubuh tertutup seperlunya.',
          'The patient lies supine with knees bent and supported, with appropriate draping.'),
        explanation: p('Jelaskan bahwa dua jari bersarung masuk untuk meraba, dengan tangan lain di abdomen bawah. Pasien dapat meminta berhenti.',
          'Explain that two gloved fingers will be used internally, with the other hand on the lower abdomen. The patient can ask to stop.') }),
      group('external', 'technique', p('Abdomen dan inspeksi luar', 'Abdomen and external inspection'), [
        step('abdominal-check', p('Raba abdomen dan nilai nyeri sebelum pemeriksaan internal', 'Palpate the abdomen and assess tenderness before internal examination'),
          p('Abdomen lunak dan tidak nyeri tekan. Pemeriksaan dilakukan perlahan.', 'The abdomen is soft and non-tender. Examination proceeds gently.'),
          p('Mulai jauh dari lokasi nyeri. Nyeri berat, instabilitas atau dugaan kehamilan memerlukan evaluasi yang sesuai.',
            'Start away from painful areas. Severe pain, instability or suspected pregnancy requires appropriate assessment.'), { requires: examReady }),
        { ...external, requires: ['abdominal-check'] }, confirmInternal,
      ]),
      group('bimanual', 'findings', p('Palpasi bimanual', 'Bimanual palpation'), [
        step('insert-fingers', p('Masukkan dua jari bersarung dan berpelumas', 'Insert two lubricated gloved fingers'),
          p('Pemeriksaan internal dimulai tanpa nyeri. Dinding vagina teraba tanpa massa.',
            'Internal examination starts without pain. No mass is felt along the vaginal walls.'),
          p('Gunakan sarung tangan baru dan pelumas yang sesuai. Lanjut perlahan hanya dengan persetujuan yang tetap.',
            'Use new gloves and suitable lubricant. Proceed slowly and only with ongoing consent.'), { requires: ['confirm-internal'] }),
        step('assess-cervix', p('Nilai serviks dan nyeri pada pergerakannya', 'Assess the cervix and cervical motion tenderness'),
          p('Serviks halus dan tidak nyeri saat digerakkan lembut.', 'The cervix is smooth and gentle movement does not cause tenderness.'),
          p('Tanyakan apakah terasa nyeri saat menggerakkan serviks secara lembut. Hentikan pemeriksaan bila pasien meminta.',
            'Ask whether gentle cervical movement causes pain. Stop if the patient asks.'), { requires: ['insert-fingers'] }),
        step('assess-uterus', p('Nilai ukuran, posisi dan mobilitas uterus', 'Assess uterine size, position and mobility'),
          fibroid ? p('Uterus membesar, permukaan tidak rata, masih bergerak dan tidak nyeri tekan.',
            'The uterus is enlarged and irregular, remains mobile and is non-tender.')
            : p('Uterus anteversi, ukuran wajar, mobil dan tidak nyeri tekan.',
              'The uterus is anteverted, of usual size, mobile and non-tender.'),
          p('Dengan tangan di suprapubik, dekatkan uterus ke jari internal secara lembut agar posisi dan batas dapat dinilai.',
            'With the abdominal hand above the pubis, gently bring the uterus toward the internal fingers to assess its position and outline.'), { requires: ['assess-cervix'] }),
        step('assess-adnexa', p('Nilai kedua adneksa', 'Assess both adnexa'),
          p('Tidak teraba massa adneksa dan tidak ada nyeri tekan.', 'No adnexal mass or tenderness is detected.'),
          p('Pindahkan tangan abdominal dan jari internal ke sisi yang sama serta bandingkan kanan-kiri. Ovarium tidak selalu teraba.',
            'Move the abdominal hand and internal fingers to the same side, then compare sides. Ovaries are not always palpable.'), { requires: ['assess-uterus'] }),
        step('withdraw', p('Akhiri pemeriksaan dan beri privasi', 'Complete examination and provide privacy'),
          p('Jari ditarik perlahan dan pasien ditutup kembali.', 'Fingers are withdrawn gently and the patient is covered again.'),
          p('Jelaskan pemeriksaan selesai, tawarkan tisu dan beri waktu berpakaian.', 'Explain that the examination is complete, offer tissues and allow privacy to dress.'), { requires: ['assess-adnexa'] }),
      ]),
      closing(['withdraw'], fibroid ? p('Uterus membesar dan tidak rata. Leiomioma mungkin; pemeriksaan ini tidak memastikan penyebab.',
        'The uterus is enlarged and irregular. Leiomyoma is possible; examination does not establish the cause.')
        : p('Tidak ditemukan nyeri gerak serviks atau massa adneksa pada pemeriksaan ini.',
          'No cervical motion tenderness or adnexal mass was found on this examination.'),
        p('Sesuaikan USG pelvis, tes kehamilan dan penilaian perdarahan dengan gejala serta temuan; catat pendamping klinis.',
          'Choose pelvic ultrasound, pregnancy testing and bleeding assessment based on symptoms and findings. Document the chaperone.')),
    ],
    references: [video('Vaginal and bimanual examination', 'mhA7W-XNDso'), video('Uterus and ovaries anatomy', 'J3oky60tXCc'), pelvicGuide, gmc],
  });
}

const breastRegions = [
  ['upper-outer', 'kuadran luar atas dan ekor aksila', 'upper outer quadrant and axillary tail'],
  ['upper-inner', 'kuadran dalam atas', 'upper inner quadrant'],
  ['lower-outer', 'kuadran luar bawah', 'lower outer quadrant'],
  ['lower-inner', 'kuadran dalam bawah', 'lower inner quadrant'],
  ['nipple', 'retroareolar dan puting', 'retroareolar tissue and nipple'],
  ['axilla', 'kelenjar aksila', 'axillary nodes'],
];

function breastExam(hasMass) {
  const equipment = [p('gaun atau kain penutup', 'gown or drape'), p('tempat periksa', 'examination couch')];
  const zones = breastRegions.flatMap(([id, idName, enName]) => [['right', 'kanan'], ['left', 'kiri']].map(([side, idSide]) => {
    const mass = hasMass && side === 'left' && id === 'upper-outer';
    return step('palpate-' + id + '-' + side, p('Palpasi ' + idName + ' · ' + idSide, 'Palpate ' + enName + ' · ' + side),
      mass ? p('Massa padat tidak beraturan, sekitar 3 cm, teraba di kiri arah pukul 2, 4 cm dari puting. Mobilitas berkurang.',
        'An irregular firm mass around 3 cm is felt at 2 o’clock on the left, 4 cm from the nipple, with reduced mobility.')
        : id === 'axilla' ? p('Tidak ada kelenjar yang membesar teraba.', 'No enlarged nodes are palpable.')
          : p('Tidak teraba massa fokal atau nyeri tekan di area ini.', 'No focal mass or tenderness is felt in this area.'),
      id === 'axilla' ? p('Sangga lengan yang rileks. Periksa kelompok anterior, posterior, lateral, sentral dan apikal pada kedua sisi.',
        'Support the relaxed arm. Examine anterior, posterior, lateral, central and apical groups bilaterally.')
        : id === 'nipple' ? p('Nilai jaringan di belakang areola dan tanyakan sekret spontan. Evaluasi sekret sesuai indikasi serta persetujuan.',
          'Assess tissue behind the areola and ask about spontaneous discharge. Evaluate discharge as indicated and with consent.')
          : p('Gunakan bantalan jari dengan pola konsisten. Jelaskan ukuran, lokasi, konsistensi dan mobilitas bila teraba massa.',
            'Use finger pads in a consistent pattern. Describe size, location, consistency and mobility of any mass.'),
      { requires: [id === 'axilla' ? 'inspect-position' : 'position-supine'], side, pose: 'effort' });
  }));
  return createCase({
    ...clara, id: hasMass ? 'breast-exam-lump' : 'breast-exam', track: 'obgyn', room: gynaeRoom,
    title: p('Pemeriksaan payudara', 'Breast examination'), background: 'room-consultation', sprite: 'clara', equipment,
    focus: p('Inspeksi, palpasi sistematis dan kelenjar regional.', 'Inspection, systematic palpation and regional nodes.'),
    complaint: hasMass ? p('Benjolan baru di payudara kiri.', 'New left breast lump.')
      : p('Rasa penuh bilateral sebelum haid yang hilang setelahnya.', 'Bilateral fullness before periods that resolves afterward.'),
    opening: hasMass ? p('Sekitar tiga minggu lalu saya menemukan benjolan di bagian luar payudara kiri.',
      'About three weeks ago I noticed a lump on the outer part of my left breast.')
      : p('Payudara saya terasa penuh sebelum haid. Setelah haid rasa penuhnya hilang.',
        'My breasts feel full before my period. The fullness goes away afterward.'),
    brief: p('Periksa kedua payudara dan kelenjar regional dengan persetujuan. Jelaskan temuan dan tindak lanjut.',
      'Examine both breasts and regional lymph nodes with consent. Explain the findings and follow-up.'),
    questions: {
      concerns: q(p('Apa yang paling Anda khawatirkan?', 'What worries you most?'),
        hasMass ? p('Saya khawatir karena benjolannya tidak hilang setelah haid.', 'I’m worried because the lump did not go away after my period.')
          : p('Saya ingin tahu apakah ada benjolan yang tidak saya sadari.', 'I’d like to know whether there’s a lump I haven’t noticed.')),
      discharge: q(p('Apakah ada cairan yang keluar dari puting?', 'Has there been any nipple discharge?'),
        p('Tidak ada cairan yang keluar.', 'No discharge.'), ['cairan puting', 'sekret', 'nipple discharge']),
      laterality: q(p('Payudara sebelah mana yang menjadi perhatian?', 'Which breast is affected?'),
        hasMass ? p('Sebelah kiri, agak ke arah ketiak.', 'The left one, a little toward my armpit.')
          : p('Rasa penuh biasanya di kedua sisi.', 'The fullness is usually on both sides.')),
      pain: q(p('Apakah sekarang terasa nyeri?', 'Does it hurt now?'), noPain),
    },
    simulation: { breastMass: hasMass ? 'upper-outer-left' : null },
    groups: [
      setup({ ...clara, intimate: true, equipment,
        position: p('Pasien memakai gaun, duduk dan siap membuka bagian yang diperiksa sesuai izin.',
          'The patient is seated in a gown and ready to expose only the areas needed with permission.'),
        explanation: p('Jelaskan pengamatan dan perabaan kedua payudara serta kelenjar sekitar; tanyakan sisi yang dikeluhkan dan nyeri.',
          'Explain inspection and palpation of both breasts and regional nodes. Ask about the side of concern and pain.') }),
      group('inspection', 'technique', p('Inspeksi dan posisi', 'Inspection and positioning'), [
        step('inspect-seated', p('Inspeksi kedua payudara dengan pasien duduk', 'Inspect both breasts with the patient seated'),
          hasMass ? p('Puting kiri sedikit tertarik baru menurut pasien; kulit lain tampak utuh pada simulasi.',
            'The left nipple is slightly retracted, which the patient reports is new. The remaining skin appears intact.')
            : p('Kontur dan puting simetris. Tidak ada perubahan kulit yang terlihat.',
              'Contours and nipples are symmetric, with no visible skin changes.'),
          p('Bandingkan bentuk, kulit, puting dan bekas operasi pada kondisi istirahat.',
            'Compare contour, skin, nipples and scars at rest.'), { requires: examReady }),
        step('inspect-position', p('Amati perubahan dengan tangan di pinggang, terangkat dan membungkuk', 'Inspect with hands on hips, raised, and leaning forward'),
          hasMass ? p('Tarikan kulit sisi luar atas kiri lebih nyata saat otot dada dikencangkan.',
            'Tethering over the upper outer left breast is more apparent with pectoral contraction.')
            : p('Tidak tampak tarikan kulit ketika posisi berubah.', 'There is no visible tethering with positional changes.'),
          p('Amati perubahan simetri dan tarikan kulit saat otot dada berkontraksi atau payudara bergerak.',
            'Observe changes in symmetry and skin tethering with pectoral contraction or movement.'), { requires: ['inspect-seated'] }),
        step('position-supine', p('Atur posisi berbaring untuk palpasi payudara', 'Position supine for breast palpation'),
          p('Pasien berbaring dengan lengan sisi yang diperiksa di belakang kepala.',
            'The patient lies supine with the arm on the side being examined supported behind the head.'),
          p('Mulai dari sisi yang tidak dikeluhkan. Buka dan tutup setiap sisi dengan izin.',
            'Start on the side without symptoms. Expose and re-cover each side with permission.'), { requires: ['inspect-position'] }),
      ]),
      group('palpation', 'findings', p('Palpasi sistematis dan kelenjar', 'Systematic palpation and nodes'), [
        ...zones,
        step('regional-nodes', p('Raba kelenjar supra- dan infraklavikula', 'Palpate supra- and infraclavicular nodes'),
          p('Tidak teraba kelenjar membesar pada kedua sisi.', 'No enlarged nodes are palpable on either side.'),
          p('Bandingkan kedua sisi dan catat lokasi, ukuran serta konsistensi bila teraba.',
            'Compare sides and document site, size and consistency of any palpable node.'), { requires: ['palpate-axilla-right', 'palpate-axilla-left'] }),
      ]),
      closing([...zones.map(row => row.id), 'regional-nodes'], hasMass
        ? p('Massa tidak beraturan dengan tarikan kulit memerlukan evaluasi klinik payudara melalui jalur rujukan setempat.',
          'An irregular mass with tethering needs breast clinic evaluation through the local referral pathway.')
        : p('Tidak teraba massa fokal pada pemeriksaan ini; pola keluhan mengikuti siklus.',
          'No focal mass is felt on this examination. Symptoms follow the menstrual cycle.'),
        hasMass ? p('Jelaskan evaluasi lebih lanjut dengan pencitraan diagnostik sesuai usia dan jalur klinis, disertai sampel jaringan bila diindikasikan.',
          'Explain further evaluation with age-appropriate diagnostic imaging and tissue sampling if indicated.')
          : p('Anjurkan kembali bila timbul benjolan baru yang menetap, perubahan kulit atau puting, atau sekret spontan.',
            'Advise return for a persistent new lump, skin or nipple changes, or spontaneous discharge.')),
    ],
    references: [video('Breast examination', '76g_tNWMhCE'), gmc,
      ref('ACR and RSNA · Palpable breast masses', 'https://www.radiologyinfo.org/en/info/acs-palpable-breast-masses')],
  });
}

function obstetricHistory(urgent) {
  const nadia = { patient: 'Nadia Rahman', age: 28, dob: p('9 Januari 1998', '9 January 1998') };
  const equipment = [p('tensimeter tervalidasi untuk kehamilan', 'blood pressure device validated for use in pregnancy'),
    p('strip pemeriksaan urin', 'urine dipstick'), p('catatan antenatal', 'antenatal record')];
  const questions = {
    gestation: q(p('Berapa minggu usia kehamilan saat ini?', 'How many weeks pregnant are you now?'),
      p('Sekarang 31 minggu menurut USG awal, jadi perkiraan lahir sekitar sembilan minggu lagi.',
        'Thirty-one weeks according to the dating scan. My due date is about nine weeks away.'),
      ['usia kehamilan', 'berapa minggu', 'minggu usia', 'berapa bulan', 'hpl', 'months pregnant', 'weeks pregnant', 'gestation', 'due date']),
    onset: q(p('Sejak kapan sakit kepala dan bagaimana perubahannya?', 'When did the headache start and how has it changed?'),
      urgent ? p('Mulai lima hari lalu, makin berat. Mula-mula parasetamol membantu, sekarang tidak.',
        'It started five days ago and has got worse. Paracetamol helped at first, but it doesn’t now.')
        : p('Mulai kemarin sore setelah bekerja lama di depan layar. Mereda setelah istirahat.',
          'It started yesterday after working at a screen for hours. It eased with rest.'),
      ['sifat sakit kepala', 'sakit kepala mulai', 'onset', 'headache start', 'headache last']),
    pain: q(p('Seperti apa nyerinya dan seberapa berat?', 'What does it feel like, and how severe is it?'),
      urgent ? p('Berdenyut di seluruh kepala dan terus terasa. Sekarang sekitar tujuh dari sepuluh, kadang mual.',
        'It’s a constant throbbing pain all over my head. About seven out of ten now, with some nausea.')
        : p('Terasa seperti tertekan di kedua pelipis, sekitar tiga dari sepuluh. Tidak mual.',
          'It feels like pressure at both temples, about three out of ten. I’m not nauseated.'),
      ['skala nyeri', 'sifat nyeri', 'sakit kepala', 'seberapa berat', 'severity', 'pain score', 'throbbing']),
    vision: q(p('Apakah penglihatan kabur, muncul kilatan atau bercak gelap?', 'Any blurred vision, flashing lights or dark spots?'),
      urgent ? p('Mata kanan kadang terasa buram, baru beberapa hari ini.', 'My right eye has been blurry at times for the last few days.')
        : p('Tidak, penglihatan saya tidak berubah.', 'No, my vision is unchanged.'),
      ['kilatan', 'bercak gelap', 'buram', 'pandangan kabur', 'flashing lights', 'dark spots', 'blurred vision']),
    upper_abdominal_pain: q(p('Apakah ada nyeri ulu hati atau di bawah iga kanan?', 'Any upper abdominal pain or pain under the right ribs?'),
      urgent ? p('Sejak pagi terasa nyeri di bawah iga kanan.', 'I’ve had pain under my right ribs since this morning.')
        : p('Tidak ada nyeri di perut atau di bawah iga.', 'There’s no abdominal pain or pain under my ribs.'),
      ['ulu hati', 'iga kanan', 'perut kanan atas', 'nyeri perut atas', 'epigastric', 'ruq', 'under your ribs', 'right ribs', 'upper abdominal pain']),
    swelling: q(p('Apakah wajah, tangan, atau kaki tiba-tiba bengkak?', 'Any sudden swelling of your face, hands or feet?'),
      urgent ? p('Pergelangan kaki membengkak belakangan. Cincin juga terasa lebih sempit sejak kemarin.',
        'My ankles have swollen recently. My rings have felt tighter since yesterday.')
        : p('Tidak ada bengkak baru.', 'No new swelling.'),
      ['bengkak', 'edema', 'swelling', 'swollen', 'oedema']),
    fetal_movement: q(p('Apakah bayi bergerak seperti biasanya?', 'Is the baby moving as much as usual?'),
      p('Ya, gerak bayi masih seperti biasanya.', 'Yes, the baby is moving as usual.'),
      ['gerak bayi', 'gerakan bayi', 'gerak janin', 'janin bergerak', 'bayi bergerak', 'fetal movement', 'baby moving', 'movements', 'kicks']),
    obstetric_warning: q(p('Ada perdarahan, ketuban merembes, kontraksi, perubahan berkemih atau BAB, nyeri dada, atau sesak?',
      'Any bleeding, fluid leakage, contractions, urinary or bowel changes, chest pain or breathlessness?'),
      p('Tidak ada perdarahan, cairan merembes, atau kontraksi. Buang air kecil dan besar seperti biasa. Tidak ada nyeri dada atau sesak.',
        'No bleeding, fluid leakage or contractions. I’ve been passing urine and opening my bowels as usual. No chest pain or breathlessness.'),
      ['perdarahan', 'ketuban', 'kontraksi', 'berkemih', 'buang air', 'kemih', 'bab', 'nyeri dada', 'sesak', 'bleeding', 'fluid leakage',
        'waters broke', 'contractions', 'urine', 'urinary', 'bowel', 'chest pain', 'breathlessness', 'short of breath']),
    neurologic: q(p('Nyeri muncul mendadak atau setelah benturan? Ada demam, ruam, silau, leher kaku, kelemahan atau kejang?',
      'Did it start suddenly or after a head injury? Any fever, rash, light sensitivity, neck stiffness, weakness or seizure?'),
      p('Mulainya perlahan dan kepala tidak terbentur. Saya tidak demam, tidak ruam, dan tidak silau. Leher saya tidak kaku, dan tidak ada kelemahan atau kejang.',
        'It came on gradually and I haven’t hit my head. No fever, rash or light sensitivity. No stiff neck, weakness or seizures.'),
      ['mendadak', 'benturan', 'terbentur', 'cedera kepala', 'demam', 'ruam', 'silau', 'fotofobia', 'leher kaku', 'kejang', 'kelemahan',
        'sudden', 'head injury', 'hit your head', 'fever', 'rash', 'photophobia', 'light sensitivity', 'stiff neck', 'weakness', 'seizure']),
    history: q(p('Apakah ini kehamilan pertama? Bagaimana hasil kontrol sebelumnya?', 'Is this your first pregnancy, and how have previous checks been?'),
      p('Ini kehamilan pertama. Pemeriksaan dan tekanan darah terakhir tiga minggu lalu baik.',
        'This is my first pregnancy. The checks and blood pressure three weeks ago were fine.'),
      ['kehamilan pertama', 'kontrol sebelumnya', 'first pregnancy', 'previous checks', 'last visit']),
    medications: q(p('Apakah ada obat, alergi, atau kondisi medis sebelumnya?', 'Any medicines, allergies or previous conditions?'),
      p('Tidak ada obat rutin selain suplemen kehamilan. Saya tidak tahu ada alergi atau penyakit yang pernah didiagnosis.',
        'I take no regular medicines except pregnancy supplements. No known allergies or previous medical diagnosis.')),
    family_history: q(p('Adakah hipertensi kehamilan atau migrain dalam keluarga?', 'Any pregnancy hypertension or migraines in the family?'),
      urgent ? p('Ibu saya mengalami preeklamsia saat hamil. Kakak saya sering migrain.',
        'My mother had pre-eclampsia, and my sister gets migraines.')
        : p('Tidak ada riwayat yang saya ketahui.', 'None that I know of.'),
      ['keluarga', 'ibu anda', 'family', 'your mother', 'migrain', 'migraine']),
    social: q(p('Siapa yang mendampingi Anda, dan apakah Anda merasa aman di rumah?', 'Who supports you, and do you feel safe at home?'),
      p('Saya tinggal dengan pasangan dan merasa aman. Dia bisa menjemput atau menemani kapan pun.',
        'I live with my partner and feel safe. They can pick me up or come with me at any time.'),
      ['aman di rumah', 'dukungan', 'pasangan', 'safe at home', 'partner', 'support']),
    concerns: q(p('Apa yang paling membuat Anda khawatir?', 'What concerns you most?'),
      p('Saya ingin memastikan bayinya baik-baik saja dan tahu apa yang perlu saya lakukan.',
        'I want to make sure the baby is all right and to know what I should do.')),
  };
  const historyPrompt = (intent, instruction) => step('ask-' + intent.replaceAll('_', '-'),
    questions[intent].prompt, questions[intent].answer, instruction,
    { intent, pose: 'speak' });
  return createCase({
    ...nadia, id: urgent ? 'obstetric-history' : 'obstetric-history-mild-headache', track: 'obgyn', room: consultationRoom,
    title: p('Riwayat obstetri · Sakit kepala', 'Obstetric history · Headache'), background: 'room-consultation', sprite: 'nadia', equipment,
    focus: p('Tanda bahaya, tekanan darah dan rencana evaluasi.', 'Red flags, blood pressure and assessment planning.'),
    complaint: urgent ? p('Sakit kepala makin berat pada kehamilan 31 minggu.', 'Worsening headache at 31 weeks of pregnancy.')
      : p('Sakit kepala ringan pada kehamilan 31 minggu.', 'Mild headache at 31 weeks of pregnancy.'),
    opening: urgent ? p('Bidan menyarankan saya datang. Sudah beberapa hari kepala saya sakit dan tidak kunjung reda.',
      'My midwife asked me to come in. My head has been hurting for several days and it won’t go away.')
      : p('Kemarin kepala saya terasa tegang setelah bekerja. Hari ini sudah berkurang, tapi saya ingin memastikan semuanya baik.',
        'My head felt tight after work yesterday. It’s eased today, but I wanted to check that everything is all right.'),
    brief: p('Ambil riwayat terarah dan atur penilaian ibu serta janin sesuai temuan. Tentukan apakah diperlukan rujukan segera.',
      'Take a focused history and arrange maternal and fetal assessment based on the findings. Decide whether urgent referral is needed.'),
    questions,
    simulation: { gestation: 31, urgent },
    groups: [
      group('opening', 'communication', p('Awal konsultasi', 'Opening the consultation'), [
        step('introduction', p('Perkenalkan diri, konfirmasi identitas dan sepakati wawancara', 'Introduce yourself, confirm identity and agree to the interview'),
          p('Nama lengkap dan tanggal lahir terkonfirmasi. Pasien bersedia menjawab secara privat.',
            'Full name and date of birth are confirmed. The patient agrees to a private interview.'),
          p('Mulai dengan pertanyaan terbuka. Jika ada tanda bahaya yang jelas, lakukan penilaian awal tanpa menunggu semua pertanyaan.',
            'Start with an open question. If an obvious red flag is present, begin assessment without waiting to finish the interview.'), { pose: 'speak' }),
        historyPrompt('gestation', p('Catat usia gestasi dan sumber penanggalan.', 'Record gestation and its dating source.')),
        historyPrompt('onset', p('Tentukan onset, pola perubahan, pencetus dan respons terhadap tindakan sebelumnya.',
          'Clarify onset, progression, triggers and the response to measures already tried.')),
        historyPrompt('pain', p('Nilai lokasi, sifat, durasi, intensitas, mual dan muntah.',
          'Assess site, character, duration, intensity, nausea and vomiting.')),
      ]),
      group('red-flags', 'findings', p('Tanda bahaya ibu dan janin', 'Maternal and fetal red flags'), [
        historyPrompt('vision', p('Tanyakan penglihatan kabur, kilatan dan skotoma baru.', 'Ask about new blurred vision, flashes and scotomata.')),
        historyPrompt('upper_abdominal_pain', p('Cari nyeri menetap di epigastrium atau kuadran kanan atas.', 'Check for persistent epigastric or right upper quadrant pain.')),
        historyPrompt('swelling', p('Tanyakan perubahan bengkak mendadak. Temuan ini perlu ditafsirkan bersama gejala dan tekanan darah.',
          'Ask about sudden swelling. Interpret this with the symptoms and blood pressure.')),
        historyPrompt('neurologic', p('Tanyakan cedera kepala, onset mendadak, fotofobia, ruam dan gejala neurologis atau infeksi akut.',
          'Ask about head injury, sudden onset, photophobia, rash and signs of an acute neurological or infectious cause.')),
        historyPrompt('fetal_movement', p('Bandingkan dengan pola gerak yang biasa dirasakan ibu. Penurunan perlu penilaian segera.',
          'Compare movements with the patient’s usual pattern. A reduction needs prompt assessment.')),
        historyPrompt('obstetric_warning', p('Tanyakan gejala persalinan prematur, keluhan berkemih atau BAB, nyeri dada dan sesak.',
          'Ask about preterm labour symptoms, urinary or bowel changes, chest pain and breathlessness.')),
      ]),
      group('background', 'communication', p('Riwayat dan kebutuhan pasien', 'Background and patient priorities'), [
        historyPrompt('history', p('Tinjau gravida, para, komplikasi, tekanan darah, skrining dan hasil USG sebelumnya.',
          'Review gravida, parity, complications, blood pressure, screening and prior ultrasound.')),
        historyPrompt('medications', p('Cocokkan obat, suplemen, alergi dan penyakit penyerta.', 'Check medicines, supplements, allergies and comorbidities.')),
        historyPrompt('family_history', p('Tanyakan preeklamsia, hipertensi dan migrain dalam keluarga.',
          'Check for pre-eclampsia, hypertension and migraine in the family.')),
        historyPrompt('social', p('Tanyakan keamanan dan dukungan secara privat; hindari asumsi.', 'Ask privately about safety and support without making assumptions.')),
        historyPrompt('concerns', p('Cari pemahaman, kekhawatiran dan harapan pasien, lalu rangkum kembali.',
          'Ask about the patient’s understanding, concerns and expectations, then summarise back.')),
      ]),
      group('assessment', 'technique', p('Pemeriksaan awal', 'Initial assessment'), [
        step('blood-pressure', p('Ukur tekanan darah sekarang', 'Measure blood pressure now'),
          urgent ? p('Tekanan darah 164/112 mmHg dengan manset sesuai. Temuan membutuhkan respons obstetri segera.',
            'Blood pressure is 164/112 mmHg using an appropriate cuff. This requires an immediate obstetric response.')
            : p('Tekanan darah 112/74 mmHg, dengan nadi dan kondisi umum stabil.',
              'Blood pressure is 112/74 mmHg with stable pulse and general condition.'),
          p('Gunakan manset sesuai ukuran dan teknik yang benar. Ulangi pengukuran tinggi menurut protokol, sambil memulai eskalasi bila parah.',
            'Use the correct cuff and technique. Repeat an elevated reading according to protocol while escalating immediately if severe.'), { requires: ['introduction'] }),
        step('urine-protein', p('Periksa protein urin sesuai prosedur', 'Assess urine protein according to protocol'),
          urgent ? p('Dipstick urin 2+ protein. Kirim penilaian kuantitatif sesuai jalur setempat.',
            'Urine dipstick shows 2+ protein. Send for quantification through the local pathway.')
            : p('Dipstick urin negatif protein.', 'The urine dipstick is negative for protein.'),
          p('Nilai urin bersama tekanan darah dan temuan lain. Preeklamsia dapat terjadi tanpa proteinuria bila ada bukti disfungsi organ.',
            'Interpret urine alongside blood pressure and other findings. Pre-eclampsia can occur without proteinuria if there is evidence of organ dysfunction.'), { requires: ['introduction'] }),
        step('escalation', p('Tentukan urgensi dan pemeriksaan selanjutnya', 'Decide urgency and further assessment'),
          urgent ? p('Direncanakan eskalasi obstetri sekarang dan penilaian ibu serta janin tanpa menunggu hasil lengkap.',
            'Immediate obstetric escalation and maternal and fetal assessment are planned without waiting for all results.')
            : p('Penilaian awal tidak menunjukkan hipertensi atau tanda bahaya. Rencana tinjauan dan petunjuk kembali disepakati.',
              'Initial assessment shows no hypertension or red flags. A review and return plan is agreed.'),
          urgent ? p('Dugaan preeklamsia dengan hipertensi berat memerlukan penilaian segera. Tinjau pemeriksaan darah, fungsi hati dan ginjal, trombosit, serta penilaian janin dengan tim obstetri.',
            'Suspected pre-eclampsia with severe hypertension requires immediate assessment. Review blood work, liver and renal function, platelets and fetal assessment with the obstetric team.')
            : p('Tinjau keluhan yang menetap atau berubah. Bila sakit kepala menjadi berat, pandangan berubah, timbul nyeri di bawah iga atau gerak janin berkurang, hubungi layanan maternitas segera.',
              'Review persistent or changing symptoms. Severe headache, visual changes, pain under the ribs or reduced fetal movements warrant immediate contact with maternity services.'),
          { requires: ['blood-pressure'], domain: 'safety' }),
      ]),
      closing(['blood-pressure', 'urine-protein', 'escalation'], urgent
        ? p('Keluhan progresif dan hipertensi berat dibahas. Tim obstetri akan menilai sekarang.',
          'Progressive symptoms and severe hypertension are discussed. The obstetric team will assess now.')
        : p('Keluhan ringan membaik dan penilaian awal normal. Diberikan rencana tindak lanjut dan tanda kembali.',
          'Mild symptoms are improving and initial assessment is normal. Follow-up and return precautions are discussed.'),
        p('Periksa kembali paham pasien dan jelaskan langkah berikutnya dengan bahasa yang mudah dipahami.',
          'Check the patient’s understanding and explain the next steps in plain language.')),
    ],
    references: [video('Obstetric history: headache in pregnancy', 'rDjqScVskcA'), hypertensionGuide, antenatalGuide],
  });
}

export const obgynCases = [
  pregnantExam(false), cervicalExam('speculum', false), bimanualExam(false), cervicalExam('smear', false),
  cervicalExam('swabs', false), breastExam(false), obstetricHistory(true),
];
export const obgynVariants = [
  pregnantExam(true), cervicalExam('speculum', true), bimanualExam(true), cervicalExam('smear', true),
  cervicalExam('swabs', true), breastExam(true), obstetricHistory(false),
].map(entry => ({ ...entry, stationId: obgynCases.find(station => entry.id.startsWith(station.id + '-')).id }));
