import { circuitTracks, domainNames, scorePercent } from './circuit.js';
import { cardById, deckForCard, decks, drillResults } from './drills.js';
import { trackNames } from './study-loop.js';
import { artImage } from './station-view.js';

export const trackTitles = {...trackNames, mixed:['Sirkuit campuran','Mixed circuit']};
const title = (L, pair) => L(...pair);
const drillArtLabels = {
  'plate-fundus-papilloedema':['Diskus optik bengkak dengan batas kabur','Swollen optic disc with blurred margins'],
  'plate-pupils-rapd':['Kedua pupil berukuran lebih besar pada panel kedua','Both pupils are larger in the second panel'],
  'plate-gait-romberg':['Pasien berdiri dengan kaki rapat dan mata tertutup, pemeriksa berjaga di samping','Patient standing with feet together and eyes closed, guarded by the examiner'],
};
const timer = (L, value, kind) => `<time id="${kind}-clock" class="study-clock numerals" role="timer" aria-label="${L('Sisa waktu','Time remaining')}">${clock(value)}</time>`;
export function clock(ms) {
  const seconds = Math.max(0, Math.ceil(ms/1000));
  return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}

export function renderCircuitSetup({L, escape}) {
  return `<form id="circuit-start" class="study-form">
    <p>${L('Baca instruksi selama satu menit. Anda mendapat tujuh menit untuk setiap stasiun. Hasil lengkap muncul setelah stasiun terakhir.', 'Read the brief for one minute. You have seven minutes per station. Your full report appears after the last station.')}</p>
    <label>${L('Jalur sirkuit','Circuit track')}<select name="track">${Object.keys(circuitTracks).map(key => `<option value="${key}" ${key === 'mixed' ? 'selected' : ''}>${escape(title(L,trackTitles[key]))}</option>`).join('')}</select></label>
    <label>${L('Jumlah stasiun','Station count')}<select name="count"><option>3</option><option>5</option></select></label>
    <div class="study-actions"><button class="gold">${L('Mulai sirkuit','Start circuit')}</button></div>
  </form>`;
}

export function renderCircuitPhase({L, field, escape, btn}, circuit, chart, remaining) {
  const count = circuit.steps.length;
  const index = circuit.index + 1;
  const reading = circuit.phase === 'reading';
  return `<div class="study-screen">
    <div class="study-header"><p>${L('Stasiun','Station')} ${index} / ${count} · ${escape(title(L,trackTitles[circuit.track]))}</p>${reading ? timer(L,remaining,'circuit') : ''}</div>
    <progress value="${reading ? index - 1 : index}" max="${count}" aria-label="${L('Stasiun selesai','Stations completed')}"></progress>
    ${reading ? `<section class="study-paper">
      <h3>${escape(field(chart,'title'))}</h3>
      <p>${escape(field(chart,'complaint'))}</p><p>${escape(field(chart,'brief'))}</p>
    </section>` : `<p>${L('Jawaban stasiun ini sudah disimpan. Siapkan diri untuk membaca instruksi stasiun berikutnya.','This station has been saved. Get ready to read the next brief.')}</p>`}
    <div class="study-actions">${btn(reading ? L('Masuk sekarang','Enter now') : L('Buka instruksi berikutnya','Open next brief'),reading ? 'circuit-enter' : 'circuit-next','arrow-right','class="gold"')}</div>
  </div>`;
}

export function renderCircuitReport({L, field, escape, btn}, report) {
  return `<div class="study-screen">
    <div class="study-header"><p>${report.stations.length} ${L('stasiun selesai','stations completed')}</p><strong class="study-clock numerals">${report.percent}%</strong></div>
    <div class="study-meters">${Object.entries(report.domains).map(([id, item]) => `<div class="study-meter">
      <span>${escape(title(L,domainNames[id]))}</span><strong>${item.total ? `${scorePercent(item)}%` : '–'}</strong>
      <progress value="${item.points}" max="${item.total || 1}" aria-label="${escape(title(L,domainNames[id]))}"></progress></div>`).join('')}</div>
    <section class="study-paper"><h3>${L('Hasil per stasiun','Station results')}</h3><ul class="study-list">
      ${report.stations.map(({chart,attempt,percent}) => `<li><span>${escape(field(chart,'title'))}</span>${btn(`${L('Buka hasil','Open results')} · ${percent}%`,'result','arrow-right',`class="paper-control" data-id="${escape(attempt.id)}"`)}</li>`).join('')}</ul>
    </section>
    ${report.weak.length ? `<section class="study-paper"><h3>${L('Kriteria yang perlu dilatih','Criteria to revisit')}</h3><ul class="study-list">
      ${report.weak.slice(0,5).map(row => `<li><span>${escape(field(row,'label'))}<small>${escape(field(row.chart,'title'))}</small></span></li>`).join('')}</ul></section>` : ''}
    <div class="study-actions">${btn(L('Sirkuit baru','New circuit'),'circuit-new','repeat-2','class="paper-control"')}</div>
  </div>`;
}

export function renderDecks({L, escape, btn}, study, active) {
  return `<div class="study-screen">
    <p>${L('Pilih satu set. Anda punya dua menit untuk menjawab dan membaca alasan klinisnya.', 'Choose a deck. You have two minutes to answer and read the clinical rationale.')}</p>
    ${active ? btn(L('Lanjutkan latihan','Continue drill'),'drill-resume','arrow-right','class="gold"') : ''}
    <ul class="study-list study-decks">${decks.map(deck => {
      const previous = study.decks[deck.id];
      return `<li>${btn(title(L,deck.title),'deck','notebook-pen',`class="paper-control" data-id="${deck.id}"`)}
      <small>${previous ? `${L('Skor terakhir','Last score')} · ${previous.points}/${previous.total}` : `${deck.cards.length} ${L('kartu','cards')}`}</small></li>`;
    }).join('')}</ul>
  </div>`;
}

export function renderDrill({L, escape, btn}, run, now = Date.now()) {
  const entry = cardById(run.ids[run.index]);
  if (!entry || now >= run.deadline) {
    const result = drillResults(run);
    return `<div class="study-screen"><p class="study-clock numerals">${result.points} / ${result.total}</p>
      <p>${L('Jawaban benar','Correct answers')} · ${result.answered} / ${result.total} ${L('kartu dijawab','cards answered')}</p>
      <div class="study-actions">${btn(L('Pilih set lain','Choose another deck'),'flash-drills','arrow-left','class="paper-control"')}${btn(L('Ulangi set','Repeat deck'),'deck','repeat-2',`class="gold" data-id="${run.deckId}"`)}</div></div>`;
  }
  const selected = run.answers[entry.id];
  return `<div class="study-screen"><div class="study-header"><p>${L('Kartu','Card')} ${run.index + 1} / ${run.ids.length}</p>${timer(L,run.deadline-now,'drill')}</div>
    <progress value="${Object.keys(run.answers).length}" max="${run.ids.length}" aria-label="${L('Kartu dijawab','Cards answered')}"></progress>
    ${entry.image ? `<div class="drill-art" role="img" aria-label="${title(L,drillArtLabels[entry.image])}">${artImage(entry.image)}</div>` : ''}
    <h3>${escape(title(L,entry.question))}</h3>
    <div class="answer-options">${entry.choices.map((choice,index) => btn(title(L,choice),'drill-answer',selected !== undefined && index===entry.answer ? 'check' : null,
      `class="paper-control" data-id="${index}" ${selected === undefined ? '' : `disabled data-choice="${index===entry.answer ? 'correct' : index===selected ? 'incorrect' : 'other'}"`}`)).join('')}</div>
    ${selected !== undefined ? `<section class="study-paper"><h3>${selected===entry.answer ? L('Tepat','Correct') : L('Perhatikan temuan ini','Review the finding')}</h3><p>${escape(title(L,entry.rationale))}</p>
      <a href="${escape(entry.source)}" target="_blank" rel="noopener noreferrer">${L('Rujukan','Reference')}</a></section>
      <div class="study-actions">${btn(run.index === run.ids.length-1 ? L('Lihat skor','See score') : L('Kartu berikutnya','Next card'),'drill-next','arrow-right','class="gold"')}</div>` : ''}</div>`;
}

export function renderReadiness({L, field, escape, btn}, stats, study, now = Date.now()) {
  const cards = Object.entries(study.cards).filter(([id,state]) => cardById(id) && state?.missed && Number.isFinite(state.dueAt)).map(([id,state]) => ({id, dueAt:state.dueAt}));
  const queue = [...stats.queue.map(row => ({...row, type:'skill'})), ...cards.map(row => ({...row, type:'card'}))].sort((a,b) => a.dueAt-b.dueAt);
  const due = queue.filter(row => row.dueAt <= now);
  const milestones = [
    stats.practiced >= 5 && L('Lima stasiun sudah kamu selesaikan. Ingat langkah yang dulu terasa sulit dan kini mulai terbiasa.', 'You’ve completed five stations. Think back to the steps that used to feel unfamiliar.'),
    study.circuitCount >= 1 && L('Sirkuit pertama selesai. Istirahat dulu, lalu pilih satu hal untuk dilatih lagi.', 'Your first circuit is done. Take a breather, then pick one thing to practise again.'),
    stats.mastery >= 80 && L('Kamu sudah mencapai 80% penguasaan. Kembali ke temuan yang paling sering terlewat, satu per satu.', 'You’ve reached 80% mastery. Return to the findings you most often miss, one at a time.'),
  ].filter(Boolean);
  return `<div class="study-screen"><div class="study-mastery">${Object.entries(stats.tracks).map(([id, row]) => `<div class="study-paper mastery-card">
    <div class="mastery-ring" style="--mastery:${row.mastery}%" aria-hidden="true"><b>${row.mastery}%</b></div>
    <h3>${escape(title(L,trackNames[id]))}</h3><p><span class="sr-only">${row.mastery}% · </span>${row.practiced} / ${row.stations} ${L('stasiun dilatih','stations practised')}</p></div>`).join('')}</div>
    <section class="study-paper"><h3>${L('Perlu dilatih','Needs practice')}</h3>
      <p>${due.length ? L(`${due.length} latihan siap diulang.`,`${due.length} items are due for practice.`) : L('Belum ada latihan yang perlu diulang hari ini.','Nothing is due for review today.')}</p>
      <ul class="study-list">${due.slice(0,12).map(row => row.type === 'card' ? `<li><span>${escape(title(L,deckForCard(row.id).title))}<small>${escape(title(L,cardById(row.id).question))}</small></span>${btn(L('Latih kartu','Practise card'),'drill-card','repeat-2',`class="paper-control" data-id="${row.id}"`)}</li>`
        : `<li><span>${escape(field(row,'label'))}<small>${escape(field(row.chart,'title'))}</small></span>${btn(L('Latih langkah','Practise step'),'study-retry','repeat-2',`class="paper-control" data-id="${escape(row.attemptId)}" data-criterion="${escape(row.id)}"`)}</li>`).join('')}</ul>
    </section>
    ${milestones.length ? `<section class="study-paper study-note"><h3>${L('Untukmu','For you')}</h3>${milestones.map(note => `<p>${escape(note)}</p>`).join('')}</section>` : ''}</div>`;
}

export const labTitles = {
  labour:['Posisi janin dan mekanisme persalinan','Fetal positions and mechanism of labour'],
  uterus:['Anatomi uterus dan adneksa','Uterus and adnexa anatomy'],
};
export function renderLabPicker({L, btn}) {
  return `<ul class="study-list study-labs">${Object.entries(labTitles).map(([id, pair]) => `<li>${btn(title(L,pair),'lab-open','box',`class="paper-control" data-id="${id}"`)}</li>`).join('')}</ul>`;
}
