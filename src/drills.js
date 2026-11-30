import { addedCards } from './drill-library.js';

const card = (id, question, choices, answer, rationale, source, image) => ({id, question, choices, answer, rationale, source, image});
const source = {
  eye:'https://aci.health.nsw.gov.au/__data/assets/pdf_file/0013/155011/ACI-Eye-Emergency-Manual.pdf',
  cranial:'https://www.msdmanuals.com/professional/neurologic-disorders/neurologic-examination/how-to-assess-the-cranial-nerves',
  mrc:'https://www.ukri.org/councils/mrc/facilities-and-resources/find-an-mrc-facility-or-resource/mrc-muscle-scale/',
  reflex:'https://www.ncbi.nlm.nih.gov/books/NBK396/',
  romberg:'https://www.ncbi.nlm.nih.gov/books/NBK563187/',
  hearing:'https://www.ncbi.nlm.nih.gov/books/NBK526135/',
  balance:'https://www.entnet.org/quality-practice/quality-products/clinical-practice-guidelines/bppv/',
  labour:'https://www.youtube.com/watch?v=ruIa1bC4tsw',
  hypertension:'https://www.nice.org.uk/guidance/ng133/chapter/recommendations',
  consent:'https://www.gmc-uk.org/professional-standards/the-professional-standards/intimate-examinations-and-Chaperones/intimate-examinations-and-chaperones',
  antenatal:'https://www.nice.org.uk/guidance/ng201/chapter/recommendations',
};

const originalDecks = [
  {id:'cranial-pupils', title:['Saraf kranialis dan pupil','Cranial nerves and pupils'], cards:[
    card('rapd', ['Kedua pupil melebar saat cahaya dipindah dari mata kanan ke mata kiri. Lesi aferen relatif di sisi mana?', 'Both pupils dilate when the light moves from the right eye to the left. Which side has the relative afferent defect?'],
      [['Kiri','Left'],['Kanan','Right'],['Kedua sisi sama','Both sides equally']], 0,
      ['Cahaya pada mata kiri menghasilkan sinyal aferen yang lebih lemah sehingga konstriksi kedua pupil berkurang.', 'Light in the left eye produces a weaker afferent signal and less constriction in both pupils.'],source.eye,'plate-pupils-rapd'),
    card('corneal-pathway',['Apa jalur aferen dan eferen refleks kornea?','What are the afferent and efferent limbs of the corneal reflex?'],
      [['CN II dan III','CN II and III'],['CN V1 dan VII','CN V1 and VII'],['CN VII dan IX','CN VII and IX']],1,
      ['Cabang oftalmikus nervus trigeminus membawa rangsang. Nervus fasialis menggerakkan kelopak mata.', 'The ophthalmic division of the trigeminal nerve senses the stimulus. The facial nerve closes the eyelids.'],source.cranial),
    card('disc-swelling',['Diskus optik pada ilustrasi tampak bengkak. Pada pasien dengan tekanan intrakranial tinggi, apa nama temuan ini?','The optic disc in the illustration looks swollen. In a patient with raised intracranial pressure, what is this finding called?'],
      [['Pucat diskus','Disc pallor'],['Perdarahan vitreus','Vitreous haemorrhage'],['Papiledema','Papilloedema']],2,
      ['Papiledema merujuk pada edema diskus akibat peningkatan tekanan intrakranial. Penyebab lain juga dapat membuat diskus membengkak.', 'Papilloedema means disc oedema due to raised intracranial pressure. Other causes can also swell the disc.'],source.eye,'plate-fundus-papilloedema'),
  ]},
  {id:'motor-sensory', title:['Dermatom, miotom, refleks dan MRC','Dermatomes, myotomes, reflexes and MRC'], cards:[
    card('mrc-two',['Pasien dapat menggerakkan lengan setelah pengaruh gravitasi dihilangkan. Berapa nilai MRC?','A patient can move the arm with gravity eliminated. What is the MRC grade?'],
      [['1','1'],['2','2'],['3','3']],1,['Derajat 2 berarti ada gerak aktif dengan gravitasi dieliminasi. Derajat 3 membutuhkan gerak melawan gravitasi.','Grade 2 is active movement with gravity eliminated. Grade 3 requires active movement against gravity.'],source.mrc),
    card('ankle-reflex',['Akar saraf mana yang terutama diuji oleh refleks Achilles?','Which nerve root is primarily assessed by the Achilles tendon reflex?'],
      [['L3','L3'],['L5','L5'],['S1','S1']],2,['Refleks Achilles terutama menilai S1. Bandingkan respons di kedua sisi.','The Achilles reflex primarily assesses S1. Compare the response on both sides.'],source.reflex),
    card('plantar',['Pada orang dewasa, ibu jari kaki berekstensi setelah sisi lateral telapak dirangsang. Apa temuan ini?','In an adult, the great toe extends after stimulation of the lateral sole. What is this finding?'],
      [['Respons plantar ekstensor','Extensor plantar response'],['Respons plantar fleksor','Flexor plantar response'],['Klonus pergelangan kaki','Ankle clonus']],0,
      ['Ekstensi ibu jari yang konsisten pada pemeriksaan plantar adalah tanda Babinski. Bedakan dari tarikan kaki karena geli atau nyeri.','Consistent great toe extension on plantar testing is the Babinski sign. Distinguish it from a withdrawal response.'],source.reflex),
    card('romberg',['Pasien berdiri stabil dengan mata terbuka, lalu mulai kehilangan keseimbangan saat mata ditutup. Apa temuan ini?','The patient is steady with eyes open and loses balance after closing them. What is the finding?'],
      [['Romberg positif','Positive Romberg'],['Refleks vestibulo-okular normal','Normal vestibulo-ocular reflex'],['Dismetria pada uji tumit-lutut','Dysmetria on heel-to-shin testing']],0,
      ['Uji Romberg membandingkan keseimbangan dengan mata terbuka dan tertutup. Pemeriksa berjaga dekat pasien untuk mencegah jatuh.', 'Romberg compares balance with eyes open and closed. The examiner stays close to guard against a fall.'],source.romberg,'plate-gait-romberg'),
  ]},
  {id:'hearing-balance',title:['Rinne, Weber dan vertigo posisional','Rinne, Weber and positional vertigo'],cards:[
    card('conductive',['Weber terdengar lebih keras di telinga kiri. Rinne kiri menunjukkan hantaran tulang lebih kuat daripada hantaran udara. Apa pola yang paling cocok?','Weber is louder on the left. Left Rinne shows bone conduction greater than air conduction. Which pattern fits best?'],
      [['Gangguan sensorineural kiri','Left sensorineural loss'],['Gangguan konduktif kiri','Left conductive loss'],['Pendengaran normal bilateral','Normal bilateral hearing']],1,
      ['Pada pola konduktif unilateral, Weber berpihak ke telinga yang terdampak. Rinne dapat menunjukkan hantaran tulang lebih kuat pada sisi itu.','With unilateral conductive loss, Weber lateralises to the affected ear. Rinne may show bone conduction greater than air conduction on that side.'],source.hearing),
    card('posterior-bppv',['Vertigo singkat disertai nistagmus torsional ke atas muncul saat Dix–Hallpike kanan. Kanal mana yang paling mungkin terlibat?','Brief vertigo with upbeating torsional nystagmus appears during right Dix–Hallpike. Which canal is most likely involved?'],
      [['Posterior kanan','Right posterior'],['Horizontal kiri','Left horizontal'],['Anterior kiri','Left anterior']],0,
      ['Vertigo dan nistagmus torsional ke atas saat telinga kanan berada di bawah menunjang BPPV kanal posterior kanan.','Vertigo and upbeating torsional nystagmus with the right ear down support right posterior canal BPPV.'],source.balance),
    card('horizontal-roll',['Riwayat cocok dengan BPPV, tetapi Dix–Hallpike menimbulkan nistagmus horizontal. Pemeriksaan apa yang sesuai untuk kanal horizontal?','The history fits BPPV, but Dix–Hallpike provokes horizontal nystagmus. What test assesses the horizontal canal?'],
      [['Rinne','Rinne'],['Romberg','Romberg'],['Uji putar kepala terlentang','Supine roll test']],2,
      ['Uji putar kepala terlentang membantu menilai BPPV kanal horizontal.','The supine roll test helps assess horizontal canal BPPV.'],source.balance),
  ]},
  {id:'labour',title:['Posisi janin dan mekanisme persalinan','Fetal positions and cardinal movements'],cards:[
    card('loa',['Pada posisi LOA, ke mana oksiput janin mengarah?','In LOA, where does the fetal occiput point?'],
      [['Kiri depan panggul ibu','Left anterior maternal pelvis'],['Kiri belakang panggul ibu','Left posterior maternal pelvis'],['Kanan depan panggul ibu','Right anterior maternal pelvis']],0,
      ['LOA berarti left occipitoanterior. Posisi mengacu pada arah oksiput terhadap panggul ibu.','LOA means left occipitoanterior. Position describes the direction of the occiput in relation to the maternal pelvis.'],source.labour),
    card('engagement',['Kapan kepala janin dianggap engaged pada presentasi verteks?','When is the fetal head engaged in vertex presentation?'],
      [['Setelah kepala lahir','Once the head is born'],['Saat diameter biparietal telah melewati pintu atas panggul','When the biparietal diameter has passed through the pelvic inlet'],['Saat kepala kembali sejajar dengan bahu','When the head realigns with the shoulders']],1,
      ['Engagement merujuk pada lewatnya diameter biparietal kepala melalui pintu atas panggul.','Engagement occurs when the biparietal diameter passes through the pelvic inlet.'],source.labour),
    card('restitution',['Setelah lahir, kepala berputar sedikit untuk kembali sejajar dengan bahu. Apa nama gerakan ini?','After birth of the head, it turns slightly to realign with the shoulders. What is this movement?'],
      [['Fleksi','Flexion'],['Rotasi internal','Internal rotation'],['Restitusi','Restitution']],2,
      ['Restitusi mengoreksi puntiran leher setelah kepala lahir. Rotasi luar berikutnya mengikuti rotasi bahu.','Restitution releases neck torsion after the head is born. External rotation then follows rotation of the shoulders.'],source.labour),
  ]},
  {id:'obgyn-safety',title:['Tanda bahaya kehamilan dan pemeriksaan ginekologi','Pregnancy red flags and gynaecological examination'],cards:[
    card('pregnancy-headache',['Hamil 32 minggu dengan sakit kepala berat, kilatan pada penglihatan dan nyeri bawah iga kanan. Apa prioritas?','At 32 weeks, a patient reports severe headache, flashing vision and right subcostal pain. What is the priority?'],
      [['Tunggu kunjungan berikutnya','Wait for the next appointment'],['Minta penilaian obstetri segera','Arrange urgent obstetric assessment'],['Lakukan pemeriksaan spekulum dahulu','Do a speculum examination first']],1,
      ['Gejala ini memerlukan penilaian segera untuk kemungkinan preeklamsia. Tekanan darah dan evaluasi proteinuria menjadi bagian dari penilaian.','These symptoms warrant urgent assessment for possible pre-eclampsia. Blood pressure and evaluation for proteinuria are part of that assessment.'],source.hypertension),
    card('chaperone',['Pasien meminta pemeriksaan spekulum dihentikan. Apa respons pertama?','A patient asks you to stop during a speculum examination. What is the first response?'],
      [['Lanjutkan sampai sampel diambil','Continue until the sample is collected'],['Minta pendamping memberi izin','Ask the chaperone to give permission'],['Hentikan pemeriksaan dan lepaskan alat dengan aman','Stop the examination and remove the instrument safely']],2,
      ['Persetujuan berlaku sepanjang pemeriksaan. Segera tanggapi permintaan berhenti dan periksa kenyamanan pasien.','Consent is ongoing. Respond promptly to the request to stop and check the patient is comfortable.'],source.consent),
    card('sfh',['Mengapa hasil pengukuran tinggi fundus uteri dicatat pada grafik pertumbuhan?','Why is the symphysis–fundal height plotted on a growth chart?'],
      [['Untuk memantau tren pertumbuhan dan menilai perlunya pemeriksaan lanjut','To track growth and assess the need for further investigation'],['Untuk memastikan posisi oksiput','To confirm occiput position'],['Untuk menggantikan penilaian gerak janin','To replace checking fetal movements']],0,
      ['Tren pada grafik membantu mengenali ukuran yang perlu dinilai lebih jauh. Manuver lain diperlukan untuk menilai letak dan presentasi.','The trend helps identify measurements that warrant follow-up. Separate manoeuvres assess lie and presentation.'],source.antenatal),
  ]},
];

export const decks = originalDecks.map(deck => ({...deck, cards:[...deck.cards,...addedCards[deck.id]]}));

export const drillDuration = 120_000;
export const deckById = id => decks.find(deck => deck.id === id);
export const cardById = id => decks.flatMap(deck => deck.cards).find(entry => entry.id === id);
export const deckForCard = id => decks.find(deck => deck.cards.some(entry => entry.id === id));

export function startDrill(deck, now = Date.now(), first) {
  const ids = deck.cards.map(entry => entry.id);
  const selected = ids.includes(first) ? [first, ...ids.filter(id => id !== first)] : ids;
  return {deckId:deck.id, ids:selected, index:0, answers:{}, deadline:now+drillDuration};
}

export function pauseDrill(run, now = Date.now()) {
  if (!run || run.finished || run.pausedMs !== undefined) return run;
  return {...run, pausedMs:Math.max(0, run.deadline - now)};
}

export function resumeDrill(run, now = Date.now()) {
  if (!run || run.pausedMs === undefined) return run;
  const {pausedMs, ...active} = run;
  return {...active, deadline:now + pausedMs};
}

export function answerDrill(run, selected, now = Date.now()) {
  const id = run.ids[run.index];
  const entry = cardById(id);
  if (run.finished || run.pausedMs !== undefined || now >= run.deadline || !entry || Object.hasOwn(run.answers,id) || !Number.isInteger(selected)
      || selected < 0 || selected >= entry.choices.length) return run;
  return {...run, answers:{...run.answers, [id]:selected}};
}

export function drillResults(run) {
  const entries = Object.entries(run.answers);
  return {points:entries.filter(([id, selected]) => cardById(id)?.answer === selected).length, answered:entries.length, total:run.ids.length};
}
