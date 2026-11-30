export const fetalPositions = [
  { id: 'loa', type: 'vertex', angle: -45, label: ['LOA · Oksiput kiri depan', 'LOA · Left occiput anterior'], note: ['Belakang kepala mengarah ke sisi kiri depan panggul ibu.', 'The back of the fetal head faces the left anterior quadrant of the maternal pelvis.'] },
  { id: 'roa', type: 'vertex', angle: 45, label: ['ROA · Oksiput kanan depan', 'ROA · Right occiput anterior'], note: ['Belakang kepala mengarah ke sisi kanan depan panggul ibu.', 'The back of the fetal head faces the right anterior quadrant of the maternal pelvis.'] },
  { id: 'lop', type: 'vertex', angle: -135, label: ['LOP · Oksiput kiri belakang', 'LOP · Left occiput posterior'], note: ['Belakang kepala mengarah ke sisi kiri belakang panggul ibu.', 'The back of the fetal head faces the left posterior quadrant of the maternal pelvis.'] },
  { id: 'rop', type: 'vertex', angle: 135, label: ['ROP · Oksiput kanan belakang', 'ROP · Right occiput posterior'], note: ['Belakang kepala mengarah ke sisi kanan belakang panggul ibu.', 'The back of the fetal head faces the right posterior quadrant of the maternal pelvis.'] },
  { id: 'oa', type: 'vertex', angle: 0, label: ['OA · Oksiput anterior', 'OA · Occiput anterior'], note: ['Belakang kepala mengarah ke simfisis pubis.', 'The back of the fetal head faces the pubic symphysis.'] },
  { id: 'op', type: 'vertex', angle: 180, label: ['OP · Oksiput posterior', 'OP · Occiput posterior'], note: ['Belakang kepala mengarah ke sakrum.', 'The back of the fetal head faces the sacrum.'] },
  { id: 'lot', type: 'vertex', angle: -90, label: ['LOT · Oksiput kiri lintang', 'LOT · Left occiput transverse'], note: ['Kepala tetap di bawah dan oksiput mengarah ke sisi kiri ibu. Letak janin tetap memanjang.', 'The head leads and the occiput faces the maternal left. The fetal lie remains longitudinal.'] },
  { id: 'rot', type: 'vertex', angle: 90, label: ['ROT · Oksiput kanan lintang', 'ROT · Right occiput transverse'], note: ['Kepala tetap di bawah dan oksiput mengarah ke sisi kanan ibu. Letak janin tetap memanjang.', 'The head leads and the occiput faces the maternal right. The fetal lie remains longitudinal.'] },
  { id: 'frank', type: 'breech', angle: 0, label: ['Sungsang murni', 'Frank breech'], note: ['Bokong menjadi bagian terendah. Paha tertekuk di sendi panggul, lutut lurus, dan kaki dekat kepala.', 'The buttocks lead. The hips are flexed and the knees extended, with the feet near the head.'] },
  { id: 'complete', type: 'breech', angle: 0, label: ['Sungsang lengkap', 'Complete breech'], note: ['Bokong menjadi bagian terendah. Kedua sendi panggul dan lutut tertekuk.', 'The buttocks lead. Both hips and knees are flexed.'] },
  { id: 'transverse', type: 'transverse', angle: 0, label: ['Letak lintang', 'Transverse lie'], note: ['Sumbu panjang janin melintang terhadap sumbu panjang ibu. Bahu dapat berada di dekat pintu atas panggul.', 'The fetal long axis lies across the maternal long axis. A shoulder may lie near the pelvic inlet.'] },
];

export const labourMovements = [
  { id: 'engagement', label: ['Engagement', 'Engagement'], note: ['Diameter biparietal kepala melewati pintu atas panggul.', 'The biparietal diameter passes through the pelvic inlet.'], y: .39, z: -.10, rotation: -68, tilt: 0.12, bend: .1 },
  { id: 'descent', label: ['Penurunan', 'Descent'], note: ['Kepala bergerak turun mengikuti jalan lahir. Penurunan terus berlangsung selama beberapa gerak berikutnya.', 'The head descends along the birth canal. Descent continues during several of the following movements.'], y: .00, z: -.25, rotation: -65, tilt: .16, bend: .18 },
  { id: 'flexion', label: ['Fleksi', 'Flexion'], note: ['Dagu mendekati dada sehingga diameter kepala yang melewati panggul lebih kecil.', 'The chin tucks towards the chest, allowing a smaller head diameter to pass through the pelvis.'], y: -.23, z: -.25, rotation: -60, tilt: .2, bend: .53 },
  { id: 'internal-rotation', label: ['Rotasi internal', 'Internal rotation'], note: ['Dalam contoh ini, oksiput berputar ke anterior dan mendekati arkus pubis.', 'In this example, the occiput turns anteriorly towards the pubic arch.'], y: -.47, z: -.03, rotation: 0, tilt: .44, bend: .43 },
  { id: 'extension', label: ['Ekstensi', 'Extension'], note: ['Oksiput bertumpu di bawah arkus pubis saat kepala ekstensi mengikuti lengkung jalan lahir.', 'The occiput pivots under the pubic arch as the head extends along the curve of the birth canal.'], y: -.79, z: .25, rotation: 0, tilt: .57, bend: -.65 },
  { id: 'restitution', label: ['Restitusi', 'Restitution'], note: ['Setelah lahir, kepala berputar untuk kembali sejajar dengan bahu.', 'After birth of the head, it turns back into alignment with the shoulders.'], y: -.98, z: .37, rotation: -28, tilt: .58, bend: -.45 },
  { id: 'delivery', label: ['Rotasi eksternal dan kelahiran', 'External rotation and delivery'], note: ['Kepala ikut berputar saat bahu mengambil posisi anteroposterior. Bahu dan badan kemudian lahir.', 'The head turns as the shoulders rotate into the anteroposterior diameter. The shoulders and body then deliver.'], y: -1.45, z: .60, rotation: -68, tilt: .72, bend: -.22 },
];

const structure = (id, family, label, note) => ({id, family, label, note});

export const structures = [
  structure('fundus', 'uterus', ['Fundus', 'Fundus'], ['Bagian membulat di atas muara kedua tuba. Pada pemeriksaan obstetri, fundus menjadi titik atas pengukuran tinggi fundus.', 'The curved upper part above the tubal openings. In obstetric examination, it is the upper landmark for fundal height measurement.']),
  structure('body', 'uterus', ['Korpus uteri', 'Body of uterus'], ['Bagian utama uterus berisi rongga yang dilapisi endometrium. Miometrium berkontraksi selama persalinan.', 'The main portion surrounds the cavity, which is lined by endometrium. The myometrium contracts during labour.']),
  structure('isthmus', 'uterus', ['Istmus uteri', 'Uterine isthmus'], ['Bagian sempit antara korpus dan serviks. Daerah ini berperan dalam pembentukan segmen bawah uterus saat hamil.', 'The narrowed junction of the uterine body and cervix. It contributes to the lower uterine segment in pregnancy.']),
  structure('cervix', 'uterus', ['Serviks', 'Cervix'], ['Ostium internum menghadap rongga uterus. Ostium eksternum membuka ke vagina dan tampak saat pemeriksaan spekulum.', 'The internal os opens towards the uterine cavity. The external os opens into the vagina and is visible on speculum examination.']),
  structure('tubal-isthmus', 'adnexa', ['Istmus tuba', 'Tubal isthmus'], ['Bagian tuba yang sempit dan berotot, dekat uterus. Bedakan dari istmus uteri yang terletak di atas serviks.', 'The narrow muscular portion of the tube near the uterus. The uterine isthmus lies separately above the cervix.']),
  structure('ampulla', 'adnexa', ['Ampula tuba', 'Tubal ampulla'], ['Bagian tuba yang lebih lebar. Fertilisasi paling sering terjadi di sini.', 'The wider portion of the uterine tube. Fertilisation usually occurs here.']),
  structure('fimbriae', 'adnexa', ['Infundibulum dan fimbria', 'Infundibulum and fimbriae'], ['Rumbai pada ujung tuba membantu menangkap oosit yang dilepaskan ovarium. Tuba dan ovarium tidak menyatu.', 'Fringes at the open end of the tube help capture the released oocyte. The tube and ovary do not join directly.']),
  structure('ovaries', 'adnexa', ['Ovarium', 'Ovaries'], ['Ovarium menghasilkan oosit dan hormon. Saat pemeriksaan bimanual, nilai massa atau nyeri tekan di daerah adneksa.', 'Ovaries produce oocytes and hormones. During bimanual examination, assess the adnexal regions for masses or tenderness.']),
  structure('broad', 'support', ['Ligamen latum', 'Broad ligament'], ['Lipatan ganda peritoneum di kedua sisi uterus. Bagian di sekitar tuba disebut mesosalping.', 'A double fold of peritoneum alongside the uterus. The portion associated with the uterine tube is the mesosalpinx.']),
  structure('round', 'support', ['Ligamen rotundum', 'Round ligament'], ['Berjalan dari kornu uterus melalui kanalis inguinalis menuju labia mayora.', 'Runs from the uterine horn through the inguinal canal towards the labium majus.']),
  structure('ovarian-ligament', 'support', ['Ligamen ovarii proprium', 'Ovarian ligament'], ['Menghubungkan ovarium ke uterus. Pembuluh ovarika berjalan pada lipatan suspensorium menuju dinding pelvis.', 'Connects ovary to uterus. The ovarian vessels travel in the suspensory fold towards the pelvic wall.']),
  structure('uterosacral', 'support', ['Ligamen uterosakral', 'Uterosacral ligament'], ['Menyangga serviks ke arah sakrum. Pada pemeriksaan bimanual, nodul atau nyeri di daerah ini dapat ditemukan pada endometriosis.', 'Supports the cervix towards the sacrum. Nodularity or tenderness in this region can be a finding in endometriosis.']),
  structure('cardinal', 'support', ['Ligamen kardinal', 'Cardinal ligament'], ['Jaringan penyangga yang membentang dari serviks ke dinding samping panggul. Pembuluh uterina melintas di daerah ini.', 'Supportive tissue extending from the cervix towards the lateral pelvic wall. Uterine vessels travel in this region.']),
  structure('uterine-artery', 'vessels', ['Arteri uterina', 'Uterine artery'], ['Biasanya berasal dari arteri iliaka interna. Di dekat serviks, arteri ini melintas di atas ureter sebelum naik di sisi uterus.', 'Usually arises from the internal iliac artery. Near the cervix, it crosses above the ureter before ascending beside the uterus.']),
  structure('ovarian-artery', 'vessels', ['Arteri ovarika', 'Ovarian artery'], ['Berasal dari aorta abdominalis dan menuju ovarium melalui ligamen suspensorium.', 'Arises from the abdominal aorta and reaches the ovary through the suspensory ligament.']),
  structure('ureter', 'vessels', ['Ureter', 'Ureter'], ['Di dekat serviks, ureter lewat di bawah arteri uterina. Hubungan ini memperbesar risiko cedera ureter saat histerektomi.', 'Near the cervix, the ureter passes beneath the uterine artery, creating a potential site of injury during hysterectomy.']),
  structure('douglas', 'support', ['Kavum Douglas', 'Pouch of Douglas'], ['Reses peritoneum di antara uterus dan rektum. Cairan bebas dapat berkumpul di sini.', 'The peritoneal recess between the uterus and rectum. Free fluid may collect here.']),
];

export const adjacentStructures = [
  structure('bladder', 'support', ['Kandung kemih', 'Bladder'], ['Terletak di depan uterus. Rongga peritoneum di antara keduanya disebut kavum vesikouterina.', 'Lies anterior to the uterus. The peritoneal recess between them is the vesicouterine pouch.']),
  structure('rectum', 'support', ['Rektum', 'Rectum'], ['Terletak di belakang uterus. Kavum Douglas berada di antara kedua organ.', 'Lies posterior to the uterus. The pouch of Douglas is between the two organs.']),
];

export const cutawayStructures = [
  structure('endometrium', 'cutaway', ['Endometrium', 'Endometrium'], ['Lapisan yang melapisi rongga uterus. Ketebalannya berubah sepanjang siklus menstruasi.', 'The lining of the uterine cavity. Its thickness changes throughout the menstrual cycle.']),
  structure('myometrium', 'cutaway', ['Miometrium', 'Myometrium'], ['Lapisan otot polos uterus yang menebal saat hamil dan berkontraksi saat persalinan.', 'The smooth muscle layer of the uterus, which grows during pregnancy and contracts in labour.']),
  structure('endocervical-canal', 'cutaway', ['Kanal endoserviks', 'Endocervical canal'], ['Saluran dalam serviks yang menghubungkan rongga uterus dengan vagina.', 'The cervical passage connecting the uterine cavity and vagina.']),
  structure('internal-os', 'cutaway', ['Ostium internum', 'Internal os'], ['Muara bagian atas kanal serviks, pada peralihan ke rongga uterus.', 'The upper opening of the cervical canal into the uterine cavity.']),
  structure('external-os', 'cutaway', ['Ostium eksternum', 'External os'], ['Muara bawah serviks yang dapat terlihat saat pemeriksaan spekulum.', 'The lower opening of the cervix, visible during speculum examination.']),
];

export const structureGroups = {
  uterus: ['Uterus', 'Uterus'],
  adnexa: ['Tuba dan ovarium', 'Tubes and ovaries'],
  support: ['Penyangga dan relasi', 'Support and relations'],
  vessels: ['Pembuluh dan ureter', 'Vessels and ureter'],
  cutaway: ['Lapisan dan kanal', 'Layers and canal'],
};

export const labSources = {
  labour: [
    ['Geeky Medics · Mechanism of Labour & Fetal Positions', 'https://www.youtube.com/watch?v=ruIa1bC4tsw'],
    ['Geeky Medics · Types of Fetal Positions', 'https://www.youtube.com/watch?v=-CLxiLOXdH4'],
    ['MSD Manual · Fetal Presentation, Position, and Lie', 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/intrapartum-complications/fetal-presentation%2C-position%2C-and-lie-including-breech-presentation?langselector=1'],
    ['NCBI Bookshelf · Labor & Delivery Care', 'https://www.ncbi.nlm.nih.gov/books/NBK615337/'],
    ['WHO · Managing Complications in Pregnancy and Childbirth', 'https://iris.who.int/handle/10665/255760'],
  ],
  uterus: [
    ['Geeky Medics · Anatomy of the Uterus and Ovaries', 'https://www.youtube.com/watch?v=J3oky60tXCc'],
    ['NCBI Bookshelf · Anatomy of the Uterus', 'https://www.ncbi.nlm.nih.gov/books/NBK470297/'],
    ['NCBI Bookshelf · Pelvic Ligaments', 'https://www.ncbi.nlm.nih.gov/books/NBK493215/'],
    ['NCBI Bookshelf · Anatomy of the Fallopian Tube', 'https://www.ncbi.nlm.nih.gov/books/NBK547660/'],
    ['ESHRE · Endometriosis guideline', 'https://www.eshre.eu/Guidelines-and-Legal/Guidelines/Endometriosis-guideline'],
  ],
};

export const positionQuiz = ['lop', 'complete', 'roa', 'transverse', 'frank', 'loa', 'rop'];
export const labelQuiz = ['cervix', 'ampulla', 'uterosacral', 'ovaries', 'uterine-artery', 'round', 'douglas', 'fimbriae', 'isthmus', 'broad', 'ureter', 'fundus', 'body', 'tubal-isthmus', 'ovarian-ligament', 'cardinal', 'ovarian-artery'];
export const shuffledMovements = [3, 5, 1, 6, 0, 4, 2];

function shuffled(entries, random) {
  const result = [...entries];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function choiceOptions(entries, targetId, random = Math.random) {
  const target = entries.find(entry => entry.id === targetId);
  if (!target) return [];
  const others = entries.filter(entry => entry !== target);
  const related = others.filter(entry => (entry.family && entry.family === target.family) || (entry.type && entry.type === target.type));
  const mixed = others.filter(entry => !related.includes(entry));
  const similarCount = Math.min(related.length, 2);
  const similar = shuffled(related, random).slice(0, similarCount);
  const different = shuffled(mixed, random).slice(0, 3 - similarCount);
  const remaining = shuffled(others.filter(entry => !similar.includes(entry) && !different.includes(entry)), random);
  return shuffled([target, ...similar, ...different, ...remaining.slice(0, 3 - similar.length - different.length)], random);
}

export function gradeMovement(currentIndex, choiceId) {
  return labourMovements[currentIndex]?.id === choiceId && currentIndex < labourMovements.length
    ? currentIndex + 1
    : currentIndex;
}
