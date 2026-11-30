import { assessAttempt, stationDuration } from './assessment.js';
import { artImage, patientArtFor, roomArtFor, stationDepartment } from './station-view.js';

const stationKey = encounter => encounter.stationId || encounter.id;
const tracks = [
  ['neuro','Neurologi','Neurology','stethoscope'],
  ['obgyn','Obstetri & Ginekologi','Obstetrics & Gynaecology','heart-pulse'],
  ['procedures','Prosedur & Lab','Procedures & Skills Lab','flask-conical'],
];

export function trackForStation(encounter) {
  return encounter.track || (encounter.kind === 'procedure' ? 'procedures' : 'neuro');
}

const focus = {
  'motor-reflex': ['Tonus, kekuatan, dan refleks', 'Tone, strength, and reflexes'],
  cranial: ['Fungsi saraf kepala dan leher', 'Cranial nerves of the head and neck'],
  implant: ['Konseling, persiapan, dan verifikasi implan', 'Implant counselling, preparation, and verification'],
  iud: ['Persiapan IUD, kenyamanan, dan persetujuan', 'IUD preparation, comfort, and consent'],
  apn: ['Dukungan persalinan dan perawatan awal ibu serta bayi', 'Birth support and early maternal and newborn care'],
};
const objectives = {
  'motor-reflex': ['Periksa fungsi motorik dan refleks. Bandingkan tonus, kekuatan, dan respons kedua sisi.', 'Examine motor function and reflexes. Compare tone, strength, and responses on both sides.'],
  cranial: ['Lakukan pemeriksaan saraf kranialis, termasuk persiapan dan penutupan.', 'Complete the cranial nerve examination, including preparation and closure.'],
  'cranial-hearing': ['Lakukan pemeriksaan saraf kranialis. Nilai pendengaran pada masing-masing sisi.', 'Perform the cranial nerve examination. Assess and compare hearing on each side.'],
  'cranial-face': ['Lakukan pemeriksaan saraf kranialis. Bandingkan gerak wajah kanan dan kiri.', 'Perform the cranial nerve examination. Compare facial movement on the right and left.'],
  'cranial-acuity': ['Lakukan pemeriksaan saraf kranialis. Catat apakah ketajaman penglihatan diuji dengan atau tanpa koreksi.', 'Perform the cranial nerve examination. Record whether visual acuity is tested with or without correction.'],
  implant: ['Latih komunikasi, persiapan alat, dan verifikasi penempatan implan pada maneken.', 'Practise communication, equipment setup, and implant placement verification on a manikin.'],
  iud: ['Siapkan alat dan latih alur pemasangan pada maneken. Tanggapi permintaan pasien untuk jeda.', 'Prepare the equipment and rehearse placement workflow on a manikin. Respond to a patient asking to pause.'],
  apn: ['Siapkan area ibu dan bayi. Latih pemantauan, keputusan meminta bantuan, dan perawatan awal.', 'Set up the maternal and newborn areas. Practise monitoring, requesting help, and early care.'],
};

export function stationObjective(L, encounter) {
  return L(...(objectives[encounter.id] || objectives[stationKey(encounter)] || [encounter.brief, encounter.briefEn || encounter.brief]));
}

export function stationPreview(encounter, patient = false) {
  const key = stationKey(encounter);
  const kit = encounter.kind === 'procedure' && !patient;
  const room = roomArtFor(encounter);
  const sprite = kit ? `kit-${key}` : patientArtFor(encounter);
  const type = kit ? 'kit' : sprite.startsWith('mira-') ? 'mira' : '';
  return `<span class="dossier-art ${type ? 'art-'+type : ''}" aria-hidden="true">
    ${artImage(room,'class="dossier-room" loading="lazy" decoding="async"',room === 'exam-room' ? '' : 'exam-room')}
    ${sprite ? artImage(sprite,'class="dossier-figure" loading="lazy" decoding="async"') : ''}
  </span>`;
}

function stationType(L, encounter) {
  return encounter.kind === 'exam' ? 'OSCE' : L('Prosedur','Procedure');
}

function percent(L, ratio) {
  return new Intl.NumberFormat(L('id-ID','en-GB'),{style:'percent',maximumFractionDigits:0}).format(ratio);
}

function scoreRatio(result) {
  return result.total ? result.points / result.total : null;
}

function scoreText(L, result) {
  return `${new Intl.NumberFormat(L('id-ID','en-GB'),{maximumFractionDigits:1}).format(result.points)}/${result.total}`;
}

function records(attempts, recordCase) {
  return attempts.flatMap(attempt => {
    const encounter = recordCase(attempt);
    return encounter ? [{attempt,encounter,result:attempt.endedAt ? assessAttempt(encounter,attempt) : null}] : [];
  });
}

function scoreStamp(L, cardRecords) {
  const completed = cardRecords.filter(row => row.result && row.attempt.mode !== 'drill')
    .map(row => scoreRatio(row.result)).filter(value => value !== null);
  const underway = cardRecords.some(row => !row.result);
  if (!completed.length && !underway) return '';
  return `<span class="dossier-progress">
    ${underway ? `<span class="status-stamp is-active">${L('Berlangsung','In progress')}</span>` : ''}
    ${completed.length ? `<span class="status-stamp is-complete">${L('Terbaik','Best')} <b>${percent(L,Math.max(...completed))}</b></span>` : ''}
  </span>`;
}

const pickerFilters = [
  ['all','Semua','All'],
  ['unpractised','Belum dilatih','Not yet practised'],
  ['osce','OSCE','OSCE'],
  ['procedure','Prosedur','Procedures'],
];
const normalizeSearch = value => String(value || '').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();

export function renderPickerResults({L,field,icon,escape}, {cases,attempts,recordCase,track = 'neuro',filter = 'all',query = ''}) {
  const progress = records(attempts,recordCase);
  const search = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const render = (entry, completed) => `<li>
    <button type="button" class="dossier-card" data-act="brief" data-id="${escape(entry.id)}">
      ${stationPreview(entry)}
      <span class="dossier-card-body">
        <strong>${escape(field(entry,'title'))}</strong>
        <span class="dossier-focus">${escape(field(entry,'focus') || L(...(focus[stationKey(entry)] || [entry.brief,entry.briefEn || entry.brief])))}</span>
        <span class="dossier-type">${icon(entry.kind === 'exam' ? 'clock' : 'clipboard')}
          ${stationType(L,entry)} <span aria-hidden="true">·</span>
          ${entry.kind === 'exam' ? L('7 / 14 mnt','7 / 14 min') : L('Tanpa batas waktu','Untimed')}
        </span>
        ${scoreStamp(L,completed)}
      </span>
      <span class="dossier-corner">${icon('chevron-right')}</span>
    </button>
  </li>`;
  const selected = cases.filter(entry => trackForStation(entry) === track);
  const cards = selected.flatMap(entry => {
    const history = progress.filter(row => stationKey(row.encounter) === entry.id);
    if (filter === 'unpractised' && history.some(row => row.result && row.attempt.mode !== 'drill')) return [];
    if (filter === 'osce' && entry.kind !== 'exam' || filter === 'procedure' && entry.kind !== 'procedure') return [];
    const searchable = normalizeSearch([entry.title,entry.titleEn,entry.focus,entry.focusEn,entry.room,entry.roomEn,entry.name,entry.id].join(' '));
    return search.every(token => searchable.includes(token)) ? [render(entry,history)] : [];
  });
  const count = L(`${cards.length} stasiun`,`${cards.length} ${cards.length === 1 ? 'station' : 'stations'}`);
  return `<p class="picker-count" role="status">${count}</p>
    ${cards.length ? `<ul class="dossier-grid">${cards.join('')}</ul>` : `<p class="picker-empty">${L('Tidak ada stasiun yang cocok. Coba kata lain atau ubah filter.','No stations match. Try another search term or change the filter.')}</p>`}`;
}

export function renderPicker(viewUI, options) {
  const {L,icon,escape} = viewUI;
  const {cases,track = 'neuro',filter = 'all',query = ''} = options;
  return `<div class="picker-controls">
    <div class="picker-index" role="group" aria-label="${L('Jalur latihan','Training tracks')}">
      ${tracks.map(([id,name,nameEn,symbol]) => `<button type="button" data-act="picker-track" data-id="${id}" aria-pressed="${track === id}" aria-controls="picker-results">${icon(symbol)}<span>${L(name,nameEn)}</span><small class="numerals">${cases.filter(entry => trackForStation(entry) === id).length}</small></button>`).join('')}
    </div>
    <div class="picker-tools">
      <label class="picker-search" for="picker-search">${icon('search')}<span class="sr-only">${L('Cari stasiun','Search stations')}</span>
        <input id="picker-search" type="search" autocomplete="off" placeholder="${L('Cari stasiun…','Search stations…')}" value="${escape(query)}">
      </label>
      <div class="surface-filters picker-filters" role="group" aria-label="${L('Saring stasiun','Filter stations')}">
        ${pickerFilters.map(([id,name,nameEn]) => `<button type="button" data-act="picker-filter" data-id="${id}" aria-pressed="${filter === id}" aria-controls="picker-results">${L(name,nameEn)}</button>`).join('')}
      </div>
    </div>
  </div>
  <div id="picker-results">${renderPickerResults(viewUI,options)}</div>`;
}

export function renderTicket({L,labels,btn,icon,escape,field}, encounter) {
  const choices = [
    ['practice',L('Latihan','Practice'),L('Tanpa batas waktu','Untimed')],
    ['exam',L('OSCE preklinik','Preclinical OSCE'),L('7 menit','7 minutes')],
    ['competition',L('Simulasi lomba','Competition practice'),L('14 menit + laporan','14 min + report')],
  ];
  return `<form class="station-ticket" id="station-ticket" data-id="${escape(encounter.id)}">
    <div class="ticket-chart">
      <div class="ticket-preview">
        ${stationPreview(encounter,true)}
        <span class="ticket-caption"><strong>${escape(encounter.name)}</strong><small>${escape(stationDepartment(L,encounter))}</small></span>
      </div>
      <dl class="ticket-notes">
        <div><dt>${labels().chief}</dt><dd>${escape(field(encounter,'complaint'))}</dd></div>
        <div><dt>${labels().task}</dt><dd>${escape(stationObjective(L,encounter))}</dd></div>
      </dl>
    </div>
    ${encounter.equipment?.length ? `<details class="ticket-equipment"><summary>${L('Peralatan di ruang periksa','Equipment in the exam room')}${icon('chevron-down')}</summary>
      <ul>${encounter.equipment.map(([name,nameEn]) => `<li>${escape(L(name,nameEn))}</li>`).join('')}</ul></details>` : ''}
    ${encounter.kind === 'exam' ? `<fieldset class="ticket-modes"><legend>${L('Mode stasiun','Station mode')}</legend>
      <div>${choices.map(([value,label,duration]) => `<label class="ticket-mode">
        <input type="radio" name="station-mode" value="${value}" ${value === 'practice' ? 'checked' : ''}>
        <span class="ticket-mode-face"><span class="ticket-mode-symbol">${icon(value === 'practice' ? 'notebook-pen' : value === 'exam' ? 'timer' : 'clipboard')}</span><span><strong>${label}</strong><small>${duration}</small></span><span class="ticket-mode-check">${icon('check')}</span></span>
      </label>`).join('')}</div></fieldset>`
      : `<input type="hidden" name="station-mode" value="practice">
        <p class="ticket-practice">${icon('clipboard')} ${L('Latihan maneken dengan pembimbing, tanpa batas waktu.','Untimed manikin practice with supervisor support.')}</p>`}
    <div class="dialog-actions ticket-actions">
      ${btn(L('Berkas pasien','Patient files'),'files','arrow-left','class="paper-control" type="button"')}
      ${btn(L('Masuk ruang periksa','Enter exam room'),'start','door-open',`class="gold" type="submit" data-id="${escape(encounter.id)}"`)}
    </div>
  </form>`;
}

export function renderLogbook({L,btn,icon,escape,field,modeName,displayDate}, {attempts,recordCase,filter = 'all'}) {
  const history = records(attempts,recordCase);
  const completed = history.filter(row => row.result && row.attempt.mode !== 'drill');
  const distinct = new Set(completed.map(row => stationKey(row.encounter))).size;
  const scores = completed.map(row => scoreRatio(row.result)).filter(value => value !== null);
  const metrics = [
    [L('Percobaan','Attempts'), history.length],
    [L('Stasiun selesai','Stations completed'), distinct],
    [L('Skor terbaik','Best score'), scores.length ? percent(L,Math.max(...scores)) : ''],
    [L('Rata-rata','Average'), scores.length ? percent(L,scores.reduce((sum,current) => sum + current,0) / scores.length) : ''],
  ];
  const filters = [['all',L('Semua','All')],['active',L('Berlangsung','In progress')],['complete',L('Selesai','Complete')]];
  const visible = history.filter(row => filter === 'all' || (filter === 'complete' ? row.result : !row.result));
  const empty = filter === 'active' ? L('Tidak ada stasiun yang sedang berlangsung.','No stations in progress.') :
    filter === 'complete' ? L('Belum ada sesi yang selesai.','No completed sessions yet.') :
    L('Riwayat muncul setelah Anda memulai stasiun.','Your history appears once you start a station.');
  return `<dl class="journal-overview">
    ${metrics.map(([label,value]) => `<div><dt>${label}</dt><dd>${value === '' ? `<small>${L('Belum ada','None yet')}</small>` : escape(value)}</dd></div>`).join('')}
  </dl>
  <div class="journal-controls">
    <div class="surface-filters" aria-label="${L('Saring buku jaga','Filter shift journal')}">
      ${filters.map(([id,label]) => btn(label,'journal-filter',null,`aria-pressed="${filter === id}" data-id="${id}"`)).join('')}
    </div>
    ${btn(L('Kesiapan OSCE','OSCE readiness'),'readiness','heart-pulse','class="paper-control"')}
  </div>
  ${visible.length ? `<ul class="journal-list">
    ${visible.map(({attempt,encounter,result}) => {
      const ratio = result ? scoreRatio(result) : null;
      return `<li>
      <button type="button" class="journal-entry" data-act="${result ? 'result' : 'continue'}" data-id="${escape(attempt.id)}">
        ${stationPreview(encounter,true)}
        <span class="journal-entry-info"><strong>${escape(field(encounter,'title'))}</strong>
          <span>${escape(encounter.name)} · ${escape(modeName(attempt.mode))}</span>
          <small>${escape(displayDate(attempt.updatedAt))}${attempt.checklistSeen && stationDuration(attempt.mode) ? ' · '+L('Checklist dibuka','Checklist viewed') : ''}</small>
        </span>
        ${ratio === null ? `<span class="status-stamp ${result ? 'is-complete' : 'is-active'}">${icon(result ? 'check' : 'clock')}${result ? L('Selesai','Complete') : L('Berlangsung','In progress')}</span>`
          : `<span class="journal-score">
              <span class="journal-ring" aria-hidden="true" style="--journal-ratio:${ratio * 100}%">${icon('check')}</span>
              <span><small>${L('Selesai','Complete')}</small><b class="numerals">${scoreText(L,result)}</b></span>
            </span>`}
      </button>
    </li>`;
    }).join('')}
  </ul>` : `<div class="journal-empty"><p>${empty}</p>${!history.length ? btn(L('Pilih stasiun','Choose a station'),'files','folder-open','class="gold"') : ''}</div>`}`;
}

const modelPlayStyles = [
  ['Standar','Standard'],
  ['Hemat','Economy'],
  ['Cepat','Fast'],
  ['Mendalam','In depth'],
];

export function renderSettings({L,btn,icon,escape,field}, {prefs,models,user,isCloudConfigured}) {
  const setting = (id,label) => `<label class="setting-row"><span>${label}</span><input id="${id}" type="checkbox" ${prefs[id] ? 'checked' : ''}></label>`;
  return `<div class="game-settings">
    <section class="settings-section">
      <h3>${L('Bahasa & Tampilan','Language & display')}</h3>
      <label class="setting-row" for="language"><span>${L('Bahasa permainan','Game language')}</span>
        <select id="language">
          <option value="id" ${prefs.language === 'id' ? 'selected' : ''}>Bahasa Indonesia</option>
          <option value="en" ${prefs.language === 'en' ? 'selected' : ''}>English</option>
        </select>
      </label>
      ${setting('sound',L('Efek suara','Sound effects'))}
      ${setting('reduce',L('Kurangi gerakan','Reduce motion'))}
    </section>
    <section class="settings-section">
      <h3>${L('Akun & Mode Latihan','Account & practice')}</h3>
      <div class="settings-account">
        <p>${icon(user ? 'cloud' : 'book-open')}
          ${user ? `<span>${escape(user.email || L('Akun terhubung','Account connected'))}</span>` : `<span>${L('Mode tamu · progres tersimpan di perangkat','Guest mode · progress saved on this device')}</span>`}
        </p>
        ${btn(user ? L('Akun dan sinkronisasi','Account and sync') : isCloudConfigured ? L('Masuk untuk AI dan mikrofon','Sign in for AI and microphone') : L('Akun Ruang Periksa','Ruang Periksa account'),'account','cloud','class="paper-control"')}
      </div>
      ${user ? setting('autoDebrief',L('Ulas dengan AI setelah stasiun','Review with AI after each station')) : ''}
    </section>
    <details class="settings-advanced"><summary>${L('Opsi AI Lanjutan','Advanced AI options')}${icon('chevron-down')}</summary>
      ${user ? `<fieldset class="settings-models"><legend>${L('Gaya model untuk sesi baru','Model style for new sessions')}</legend>
        ${models.map((model,index) => `<label class="model-choice">
          <input type="radio" name="model" value="${escape(model.id)}" ${prefs.model === model.id ? 'checked' : ''}>
          <span><strong>${L(...(modelPlayStyles[index] || [model.label,model.labelEn]))}</strong> <small>${escape(model.name || model.label)}</small>
            <span>${escape(field(model,'description') || '')}</span>
          </span>
        </label>`).join('')}
        <p class="settings-help">${L('Model membantu memahami pertanyaan. Temuan dan penilaian mengikuti kasus.','The model interprets questions. Findings and scoring follow the case.')}</p>
      </fieldset>` : `<p class="settings-help">${isCloudConfigured
        ? L('Masuk untuk memilih model AI. Latihan dan respons pasien tetap tersedia dalam mode tamu.','Sign in to select an AI model. Practice and patient replies are available in guest mode.')
        : L('Mode lokal aktif. Respons pasien berasal dari skenario latihan.','Local mode is active. Patient replies come from the practice scenario.')}</p>`}
    </details>
  </div>`;
}

export function renderDebrief({L,labels,btn,icon,escape,field,modeName}, {chosen,attempt,filter,coachSummary}) {
  const result = assessAttempt(chosen,attempt);
  const statusLabels = {done:L('Selesai','Complete'),partial:L('Sebagian','Partial'),missed:L('Terlewat','Missed'),optional:L('Tambahan','Optional')};
  const needsPractice = row => row.status === 'missed' || row.status === 'partial';
  const groups = result.groups.map(group => ({
    ...group, rows:filter === 'all' ? group.rows : group.rows.filter(needsPractice),
  })).filter(group => group.rows.length);
  const timeline = result.timeline.filter(event => event.type === 'action');
  const labelsById = new Map(chosen.groups.flatMap(group => group.actions).map(action => [action.id,field(action,'label')]));
  const modes = [['all',L('Semua','All')],['missed',L('Perlu dilatih','Needs practice')],['timeline',L('Urutan tindakan','Timeline')]];
  const score = new Intl.NumberFormat(L('id-ID','en-GB'),{maximumFractionDigits:1}).format(result.points);
  const statusCount = [[result.completed,'done'],[result.partial,'partial'],[result.missed,'missed']];
  return `<main id="game" class="review" tabindex="-1">
    <header class="review-top">${btn(L('Ke ruang jaga','Back to the desk'),'home','arrow-left','class="quiet"')}${btn(labels().book,'journal','book-open','class="quiet"')}</header>
    <div class="debrief">
      <aside class="debrief-summary">
        <div class="debrief-cover">
          <div><h1>${L('Hasil latihan','Practice results')}</h1>
            <p class="run-note">${escape(modeName(attempt.mode))}${attempt.reason === 'timeout' ? ' · '+L('Waktu habis','Time expired') : ''}${stationDuration(attempt.mode) && attempt.checklistSeen ? ' · '+L('Checklist dibuka','Checklist viewed') : ''}</p>
          </div>
          <div class="score">${score}<small>/${result.total}</small></div>
        </div>
        <dl class="score-breakdown">${statusCount.map(([count,status]) => `<div class="${status}"><dt>${statusLabels[status]}</dt><dd>${count}</dd></div>`).join('')}</dl>
        <div class="debrief-actions">
          ${result.retryIds.length ? btn(L('Ulangi langkah yang kurang','Retry incomplete actions'),'drill','repeat-2','class="gold"') : ''}
          ${btn(L('Ulangi kasus ini','Replay this case'),'replay','arrow-right','class="quiet"')}
          ${btn(L('Coba kasus lain','Try another case'),'next-case','folder-open','class="quiet"')}
          <button type="button" data-act="note" class="review-letter">${L('Pesan untukmu','A note for you')}</button>
        </div>
      </aside>
      <div class="debrief-sheet">
        <section class="debrief-card case-summary" aria-labelledby="case-summary-heading">
          ${stationPreview(chosen,true)}
          <div>
            <h2 id="case-summary-heading">${L('Ringkasan kasus','Case summary')}</h2>
            <p class="case-summary-patient">${escape(chosen.name)} · ${escape(field(chosen,'title'))}</p>
            <p>${escape(field(chosen,'complaint'))}</p>
            <p>${escape(stationObjective(L,chosen))}</p>
          </div>
        </section>
        ${coachSummary(result)}
        ${result.report ? `<section class="debrief-card findings-report">
          <h2>${L('Laporan temuan','Findings report')}</h2>
          <p>${result.report.status === 'recorded' ? L('Tersimpan untuk refleksi. Skor diambil dari tindakan yang tercatat.','Saved for reflection. The score comes from recorded actions.') : L('Belum ada laporan yang tercatat.','No report was recorded.')}</p>
          ${result.report.text ? `<pre>${escape(result.report.text)}</pre>` : ''}</section>` : ''}
        <section class="debrief-card debrief-rubric" aria-labelledby="debrief-checklist-heading">
          <div class="sheet-head"><h2 id="debrief-checklist-heading">${L('Checklist stasiun','Station checklist')}</h2>
            <div class="surface-filters view-toggle" aria-label="${L('Saring checklist','Filter checklist')}">${modes.map(([key,label]) => btn(label,'filter',null,`data-id="${key}" aria-pressed="${filter === key}"`)).join('')}</div>
          </div>
          ${filter === 'timeline' ? (timeline.length ? `<ol class="event-log">${timeline.map(event => `<li><strong>${escape(event.title)}</strong><span>${escape(event.text)}</span></li>`).join('')}</ol>` : `<p>${L('Belum ada tindakan.','No actions recorded.')}</p>`)
            : groups.length ? groups.map(group => `<section class="rubric-group"><h3>${escape(field(group,'title'))}</h3><ul>
              ${group.rows.map(row => `<li><span class="mark ${row.status}">${statusLabels[row.status]}</span><div>
                <strong>${escape(field(row,'label'))}</strong><p>${escape(field(row,'why') || '')}</p>
                ${row.violations.includes('awaiting-comparison') ? `<p>${L('Bandingkan juga dengan sisi lain.','Compare with the other side as well.')}</p>` : ''}
                ${row.violations.includes('before-required') ? `<p>${L('Selesaikan persiapan lebih dulu: ','Complete preparation first: ')}${escape(row.missing.map(id => labelsById.get(id)).filter(Boolean).join(', '))}</p>` : ''}
                ${needsPractice(row) ? btn(L('Latih langkah ini','Practice this action'),'drill','repeat-2',`class="plain row-retry" data-id="${escape(row.id)}"`) : ''}
                ${row.evidence.length ? `<details><summary>${L('Lihat bukti','See evidence')}</summary><ol class="event-log">${row.evidence.map(event => `<li>${escape(event.title)} · ${escape(event.text)}</li>`).join('')}</ol></details>` : ''}
              </div></li>`).join('')}</ul></section>`).join('')
              : `<p>${L('Semua langkah inti selesai.','All core actions are complete.')}</p>`}
          ${chosen.references?.length ? `<footer class="debrief-references"><strong>${L('Acuan latihan','Practice references')}</strong><ul>
            ${chosen.references.map(ref => `<li><a target="_blank" rel="noreferrer" href="${escape(ref.href)}">${escape(ref.title)}</a></li>`).join('')}</ul></footer>` : ''}
        </section>
      </div>
    </div>
  </main>`;
}
