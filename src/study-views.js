import { circuitTracks, domainNames, readingDuration, scorePercent } from './circuit.js';
import { cardById, deckById, deckForCard, decks, drillDuration, drillResults } from './drills.js';
import { trackNames } from './study-loop.js';
import { artImage, stationDepartment } from './station-view.js';
import { stationDuration } from './assessment.js';
import { caseById } from './cases.js';
import { stationPreview } from './surfaces.js';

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

const trackCopy = {
  neuro:['Saraf kranialis, anggota gerak, mata dan vestibular.','Cranial nerves, limbs, eyes and the vestibular system.'],
  obgyn:['Pemeriksaan kehamilan dan keterampilan ginekologi.','Antenatal examination and gynaecological skills.'],
  mixed:['Gabungan stasiun neurologi dan obstetri.','A mix of neurology and obstetric stations.'],
};
const trackFallback = {neuro:'room-neuro-clinic',obgyn:'room-antenatal',mixed:'exam-room'};
const countChoice = [3,5];
const artwork = (name, fallback, attributes = '') =>
  artImage(name,`loading="lazy" decoding="async" ${attributes}`,fallback);

export function renderCircuitSetup({L,field,icon,escape}, {track = 'mixed',count = 3,stationFor = id => caseById.get(id)} = {}) {
  const options = Object.keys(circuitTracks);
  const perStation = (readingDuration + stationDuration('exam')) / 60_000;
  return `<form id="circuit-start" class="study-form">
    <p class="study-intro">${L('Satu menit untuk membaca instruksi, tujuh menit untuk memeriksa. Hasil lengkap tersedia setelah stasiun terakhir.',
      'One minute to read, seven minutes to examine. See your full results after the last station.')}</p>
    <fieldset class="circuit-tracks">
      <legend>${L('Jalur sirkuit','Circuit track')}</legend>
      <div class="editorial-grid circuit-track-grid">${options.map(key => `<label class="editorial-select">
        <input type="radio" class="sr-only" name="track" value="${key}" ${track === key ? 'checked' : ''}>
        <span class="editorial-face">
          <span class="editorial-cover">${artwork('thumb-circuit-'+key,trackFallback[key])}<span class="editorial-check">${icon('check')}</span></span>
          <span class="editorial-copy"><strong>${escape(title(L,trackTitles[key]))}</strong><small>${escape(title(L,trackCopy[key]))}</small></span>
        </span>
      </label>`).join('')}</div>
    </fieldset>
    <fieldset class="circuit-count"><legend>${L('Jumlah stasiun','Station count')}</legend>
      <div class="count-choices">${countChoice.map(size => `<label class="editorial-select">
        <input type="radio" class="sr-only" name="count" value="${size}" ${count === size ? 'checked' : ''}>
        <span class="editorial-face count-option"><strong>${size} ${L('stasiun','stations')}</strong>
          <small class="numerals">${size} × ${perStation} ${L('mnt','min')} = ${size * perStation} ${L('mnt','min')}</small>
          <span class="editorial-check">${icon('check')}</span>
        </span>
      </label>`).join('')}</div>
    </fieldset>
    <section class="circuit-preview" aria-labelledby="circuit-preview-heading">
      <h3 id="circuit-preview-heading">${L('Urutan stasiun','Station order')}</h3>
      ${options.map(key => `<ol class="circuit-preview-list" data-preview-track="${key}" aria-label="${escape(title(L,trackTitles[key]))}">
        ${circuitTracks[key].slice(0,5).map(id => `<li>${escape(field(stationFor(id),'title') || id)}</li>`).join('')}
      </ol>`).join('')}
    </section>
    <div class="study-actions"><button class="gold" type="submit">${icon('play')}${L('Mulai sirkuit','Start circuit')}</button></div>
  </form>`;
}

export function renderCircuitPhase({L,field,escape,btn,icon}, circuit, chart, remaining) {
  const index = circuit.index + 1;
  const reading = circuit.phase === 'reading';
  return `<div class="study-screen">
    <div class="study-header"><p>${escape(title(L,trackTitles[circuit.track]))}</p>${reading ? timer(L,remaining,'circuit') : ''}</div>
    <ol class="study-stepper" aria-label="${L('Urutan stasiun','Station sequence')}">${circuit.steps.map((_,step) => {
      const number = step + 1;
      const complete = number < index || (number === index && !reading);
      return `<li ${number === index ? 'aria-current="step"' : ''} data-step="${complete ? 'complete' : number === index ? 'current' : 'pending'}">
        <span class="sr-only">${L('Stasiun','Station')}</span><span class="step-number numerals">${number}</span>${complete ? icon('check') : ''}
      </li>`;
    }).join('')}</ol>
    <section class="study-paper circuit-brief">
      ${stationPreview(chart,true)}
      <div class="circuit-brief-copy">
        <p class="circuit-room">${escape(stationDepartment(L,chart))}</p>
        <h3>${escape(field(chart,'title'))}</h3>
        ${reading ? `<p>${escape(field(chart,'complaint'))}</p><p>${escape(field(chart,'brief'))}</p>`
          : `<p>${L('Jawaban stasiun ini sudah disimpan. Siapkan diri untuk membaca instruksi stasiun berikutnya.','This station has been saved. Get ready to read the next brief.')}</p>`}
      </div>
    </section>
    <div class="study-actions circuit-actions">
      ${btn(L('Hentikan sirkuit','Abandon circuit'),'circuit-abandon',null,'type="button" class="plain danger-control"')}
      ${btn(reading ? L('Masuk sekarang','Enter now') : L('Buka instruksi berikutnya','Open next brief'),reading ? 'circuit-enter' : 'circuit-next','arrow-right','type="button" class="gold"')}
    </div>
  </div>`;
}

export function renderCircuitAbandon({L,btn}, {exam} = {}) {
  return `<div class="study-screen abandon-confirmation"><p>${exam
    ? L('Stasiun ini akan ditutup dan sirkuit diakhiri. Sesi yang sudah selesai bisa dibuka dari Buku jaga.','This station and the circuit will end. Completed sessions remain available in the shift journal.')
    : L('Sirkuit ini akan diakhiri. Sesi yang sudah selesai bisa dibuka dari Buku jaga.','The circuit will end. Completed sessions remain available in the shift journal.')}</p>
    <div class="study-actions">
      ${btn(L('Kembali ke sirkuit','Back to circuit'),'circuit-abandon-back',null,'type="button" class="paper-control"')}
      ${btn(L('Hentikan dan mulai ulang','Abandon and restart'),'circuit-abandon-confirm','repeat-2','type="button" class="gold"')}
    </div></div>`;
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

const deckTracks = {'cranial-pupils':'neuro','motor-sensory':'neuro','hearing-balance':'neuro',labour:'obgyn','obgyn-safety':'obgyn'};
const deckFallback = {
  'cranial-pupils':'plate-fundus-normal', 'motor-sensory':'plate-gait-romberg', 'hearing-balance':'plate-dix-hallpike-steps',
  labour:'plate-fetal-positions', 'obgyn-safety':'plate-leopold-grips',
};
const courseTag = (L, escape, id) => `<span class="editorial-tag" data-track="${id}">${escape(title(L,trackNames[id]))}</span>`;

export function renderDecks({L,escape,btn,icon}, study, active) {
  return `<div class="study-screen">
    <div class="study-header"><p>${active ? L('Latihan dijeda. Sisa waktu tersimpan.','Drill paused. Your remaining time is saved.') : L('Jawab soal singkat dan lihat alasan klinis tiap jawaban.','Answer short questions and review the clinical rationale.')}</p>
      ${active ? btn(L('Lanjutkan latihan','Resume drill'),'drill-resume','arrow-right','class="gold"') : ''}</div>
    <ul class="editorial-grid editorial-decks">${decks.map(deck => {
      const previous = study.decks[deck.id];
      const bestPoints = previous?.bestPoints ?? previous?.points;
      const minutes = drillDuration / 60_000;
      return `<li><button type="button" class="editorial-face deck-card" data-act="deck" data-id="${escape(deck.id)}">
        <span class="editorial-cover">${artwork('thumb-'+deck.id,deckFallback[deck.id])}${courseTag(L,escape,deckTracks[deck.id] || 'neuro')}</span>
        <span class="editorial-copy"><strong>${escape(title(L,deck.title))}</strong>
          <span class="deck-meta"><small>${deck.cards.length} ${L('kartu','cards')}</small><small>${icon('clock')}${minutes} ${L('mnt','min')}</small></span>
          ${previous?.total ? `<span class="deck-mastery"><progress value="${bestPoints}" max="${previous.total}" aria-label="${L('Skor terbaik','Best score')}"></progress><span>${L('Terbaik','Best')} <b class="numerals">${bestPoints}/${previous.total}</b></span></span>`
            : `<small class="deck-new">${L('Belum dicoba','Unplayed')}</small>`}
          <span class="deck-link">${L('Mulai latihan','Start drill')} ${icon('arrow-right')}</span>
        </span></button></li>`;
    }).join('')}</ul>
  </div>`;
}

function renderMissed({L,escape},run) {
  const missed = run.ids.map(cardById).filter(entry => entry && run.answers[entry.id] !== entry.answer);
  if (!missed.length) return '';
  return `<section class="study-paper"><h3>${L('Kartu yang perlu ditinjau','Cards to review')}</h3>
    <ul class="missed-cards">${missed.map(entry => {
      const selected = run.answers[entry.id];
      const incorrect = Number.isInteger(selected) && entry.choices[selected];
      return `<li><strong>${escape(title(L,entry.question))}</strong>
        <div class="missed-answer">
          <span class="missed-status">${incorrect ? L('Jawabanmu','Your answer') : L('Belum dijawab','Unanswered')}${incorrect ? ` · ${escape(title(L,incorrect))}` : ''}</span>
          <span class="missed-solution">${L('Jawaban benar','Correct answer')} · ${escape(title(L,entry.choices[entry.answer]))}</span>
        </div>
        <p>${escape(title(L,entry.rationale))}</p>
        <a href="${escape(entry.source)}" target="_blank" rel="noopener noreferrer">${L('Rujukan','Reference')}</a>
      </li>`;
    }).join('')}</ul></section>`;
}

export function renderDrill(viewUI, run, now = Date.now()) {
  const {L,escape,btn,icon} = viewUI;
  const entry = cardById(run.ids[run.index]);
  if (!entry || now >= run.deadline || run.finished) {
    const result = drillResults(run);
    const deck = deckById(run.deckId);
    const expired = result.answered < result.total && (run.expired ?? Boolean(entry && now >= run.deadline));
    const perfect = result.total > 0 && result.points === result.total;
    return `<div class="study-screen">
      <div class="study-header drill-results"><div><h3>${escape(deck ? title(L,deck.title) : L('Latihan kilat','Flash drills'))}</h3>
        <p>${result.answered} / ${result.total} ${L('kartu dijawab','cards answered')}</p></div>
        <p class="study-clock numerals">${result.points} / ${result.total}</p></div>
      ${expired ? `<div class="drill-outcome" data-tone="expired" role="status">${icon('clock')}<div><strong>${L('Waktu habis','Time’s up')}</strong><p>${L('Tinjau kembali jawaban dan soal yang terlewat.','Review your answers and any cards you missed.')}</p></div></div>` : ''}
      ${perfect ? `<div class="drill-outcome" data-tone="perfect" role="status">${icon('star')}<div><strong>${L('Semua jawaban tepat','Every answer correct')}</strong><p>${L('Skor penuh untuk set ini.','You earned the full score on this deck.')}</p></div></div>` : ''}
      <div class="study-actions drill-actions">${btn(L('Daftar set','Deck list'),'drill-back','arrow-left','class="paper-control"')}${btn(L('Ulangi set','Repeat deck'),'deck','repeat-2',`class="gold" data-id="${escape(run.deckId)}"`)}</div>
      ${renderMissed(viewUI,run)}
    </div>`;
  }
  const selected = run.answers[entry.id];
  const artLabel = entry.imageAlt ?? drillArtLabels[entry.image] ?? ['Ilustrasi untuk pertanyaan ini','Illustration for this question'];
  return `<div class="study-screen"><div class="study-header">
    ${btn(L('Daftar set','Deck list'),'drill-back','arrow-left','type="button" class="plain drill-back"')}
    <p>${L('Kartu','Card')} ${run.index + 1} / ${run.ids.length}</p>${timer(L,run.deadline-now,'drill')}
    </div>
    <progress value="${Object.keys(run.answers).length}" max="${run.ids.length}" aria-label="${L('Kartu dijawab','Cards answered')}"></progress>
    ${entry.image ? `<div class="drill-art" role="img" aria-label="${escape(title(L,artLabel))}">${artImage(entry.image)}</div>` : ''}
    <h3>${escape(title(L,entry.question))}</h3>
    <div class="answer-options">${entry.choices.map((choice,index) => btn(title(L,choice),'drill-answer',selected !== undefined && index===entry.answer ? 'check' : null,
      `class="paper-control" data-id="${index}" ${selected === undefined ? '' : `disabled data-choice="${index===entry.answer ? 'correct' : index===selected ? 'incorrect' : 'other'}"`}`)).join('')}</div>
    ${selected !== undefined ? `<div class="drill-feedback"><section class="study-paper"><h3 id="drill-feedback-title" tabindex="-1">${selected===entry.answer ? L('Tepat','Correct') : L('Perhatikan temuan ini','Review the finding')}</h3><p>${escape(title(L,entry.rationale))}</p>
      <a href="${escape(entry.source)}" target="_blank" rel="noopener noreferrer">${L('Rujukan','Reference')}</a></section>
      <div class="study-actions">${btn(run.index === run.ids.length-1 ? L('Lihat skor','See score') : L('Kartu berikutnya','Next card'),'drill-next','arrow-right','class="gold"')}</div></div>` : ''}</div>`;
}

export function renderReadiness({L, field, escape, btn, icon}, stats, study, now = Date.now()) {
  const cards = Object.entries(study.cards).filter(([id,state]) => cardById(id) && state?.missed && Number.isFinite(state.dueAt)).map(([id,state]) => ({id, dueAt:state.dueAt}));
  const queue = [...stats.queue.map(row => ({...row, type:'skill'})), ...cards.map(row => ({...row, type:'card'}))].sort((a,b) => a.dueAt-b.dueAt);
  const due = queue.filter(row => row.dueAt <= now);
  const milestones = [
    [stats.practiced >= 5,'clipboard',L('Lima stasiun','Five stations'),L('Ingat langkah yang dulu terasa sulit dan kini mulai terbiasa.','Think back to the steps that used to feel unfamiliar.')],
    [study.circuitCount >= 1,'timer',L('Sirkuit pertama','First circuit'),L('Istirahat dulu, lalu pilih satu hal untuk dilatih lagi.','Take a breather, then pick one thing to practise again.')],
    [stats.mastery >= 80,'heart-pulse',L('Penguasaan 80%','80% mastery'),L('Kembali ke temuan yang paling sering terlewat, satu per satu.','Return to the findings you most often miss, one at a time.')],
  ].filter(([unlocked]) => unlocked);
  return `<div class="study-screen"><div class="study-mastery">${Object.entries(stats.tracks).map(([id, row]) => `<div class="study-paper mastery-card">
    <div class="mastery-ring" style="--mastery:${row.mastery}%" aria-hidden="true"><b>${row.mastery}%</b></div>
    <h3>${escape(title(L,trackNames[id]))}</h3><p><span class="sr-only">${row.mastery}% · </span>${row.practiced} / ${row.stations} ${L('stasiun dilatih','stations practised')}</p></div>`).join('')}</div>
    <section class="study-paper"><h3>${L('Perlu dilatih','Needs practice')}</h3>
      <p>${due.length ? L(`${due.length} latihan siap diulang.`,`${due.length} items are due for practice.`) : L('Belum ada latihan yang perlu diulang hari ini.','Nothing is due for review today.')}</p>
      <ul class="study-list">${due.slice(0,12).map(row => row.type === 'card' ? `<li><span>${escape(title(L,deckForCard(row.id).title))}<small>${escape(title(L,cardById(row.id).question))}</small></span>${btn(L('Latih kartu','Practise card'),'drill-card','repeat-2',`class="paper-control" data-id="${row.id}"`)}</li>`
        : `<li><span>${escape(field(row,'label'))}<small>${escape(field(row.chart,'title'))}</small></span>${btn(L('Latih langkah','Practise step'),'study-retry','repeat-2',`class="paper-control" data-id="${escape(row.attemptId)}" data-criterion="${escape(row.id)}"`)}</li>`).join('')}</ul>
    </section>
    ${milestones.length ? `<section class="study-achievements"><h3>${L('Untukmu','For you')}</h3><ul class="achievement-list">${milestones.map(([,symbol,headline,note]) => `<li>
      <span class="achievement-seal">${icon(symbol)}</span><div><strong>${headline}</strong><p>${note}</p></div></li>`).join('')}</ul></section>` : ''}</div>`;
}

export const labTitles = {
  labour:['Posisi janin dan mekanisme persalinan','Fetal positions and mechanism of labour'],
  uterus:['Anatomi uterus dan adneksa','Uterus and adnexa anatomy'],
};
const labSummaries = {
  labour:['Ikuti perubahan posisi janin di panggul ibu dan urutan gerak kepalanya selama persalinan.','Follow changes in fetal position in the maternal pelvis and trace the movements of the head during labour.'],
  uterus:['Amati uterus, adneksa dan ligamennya. Kenali hubungan struktur dari beberapa sudut pandang.','Examine the uterus, adnexa and ligaments. Trace how the structures relate from different angles.'],
};
const labModes = {
  explore:['Jelajah 3D','3D exploration'],
  movements:['Gerak persalinan','Labour movements'],
  quiz:['Kuis label','Label quiz'],
};

export function renderLabPicker({L,escape,btn,icon}) {
  return `<ul class="editorial-grid editorial-labs">${Object.entries(labTitles).map(([id, pair]) => `
    <li data-lab-card class="editorial-face lab-card">
      <div class="editorial-cover">${artwork('thumb-lab-'+id,id === 'labour' ? 'plate-fetal-positions' : 'plate-uterus-anatomy')}</div>
      <div class="lab-card-copy">
        <h3>${escape(title(L,pair))}</h3>
        <p>${escape(title(L,labSummaries[id]))}</p>
        <fieldset class="lab-card-options">
          <legend>${L('Pilih aktivitas','Choose an activity')}</legend>
          ${['explore',...(id === 'labour' ? ['movements'] : []),'quiz'].map(mode => `<label class="activity-choice">
            <input type="radio" class="sr-only" name="lab-mode-${id}" value="${mode}" ${mode === 'explore' ? 'checked' : ''}>
            <span>${mode === 'explore' ? icon('box') : ''}${escape(title(L,labModes[mode]))}</span>
          </label>`).join('')}
        </fieldset>
        ${btn(L('Buka lab','Open lab'),'lab-open','arrow-right',`class="gold" type="button" data-id="${id}"`)}
      </div>
    </li>`).join('')}</ul>`;
}
