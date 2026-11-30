import '@fontsource-variable/newsreader';
import '@fontsource-variable/ibm-plex-sans';
import './styles.css';
import { cases, caseById } from './cases.js';
import { encounterById, pickEncounter } from './variants.js';
import { assessAttempt, recordStationAction, actionRequirements, stationDuration, retryTarget, RUBRIC_VERSION } from './assessment.js';
import { renderProcedureWorkbench, bindProcedureWorkbench, focusProcedureWorkbench, procedurePatientOverride } from './procedures.js';
import './procedures.css';
import { coachLocally, askCoach, coachPrompts } from './coaching.js';
import './station.css';
import { models, maxPatientText, patientLanguage, resolveLocal, sendPatient } from './patient.js';
import { createVoiceRecorder, canRecordVoice } from './voice.js';
import { setSound, playCue, animateLine, animateScene, setReducedMotion } from './effects.js';
import {
  loadLocal, saveLocal, mergeAttempts, isCloudConfigured, setupCloud,
  getCloudAttempts, putCloudAttempt, signIn, verifyCode, signOut, getAccessToken,
} from './storage.js';

const app = document.querySelector('#app');
const overlay = document.querySelector('#overlay');

const ui = {
  id: { clinic:'Ruang Periksa', start:'Buka berkas pasien', book:'Buku jaga', settings:'Pengaturan', resume:'Lanjutkan', exam:'Simulasi OSCE', practice:'Latihan', drill:'Latihan ulang', chief:'Keluhan utama', task:'Tugas stasiun', tray:'Periksa', back:'Kembali', log:'Riwayat dialog', ask:'Tulis pertanyaan untuk pasien…', send:'Kirim', finish:'Akhiri stasiun', ideas:'Ide pertanyaan', phrases:'Frasa pembuka', findings:'Temuan', ready:'Pasien menunggu pertanyaan Anda.', bedside:'Ruang pemeriksaan', saved:'Tersimpan di perangkat', synced:'Tersinkron', saving:'Menyinkronkan…', noTime:'Tanpa batas waktu', report:'Checklist latihan' },
  en: { clinic:'Ruang Periksa', start:'Open patient files', book:'Shift journal', settings:'Settings', resume:'Continue', exam:'OSCE simulation', practice:'Practice', drill:'Retry practice', chief:'Chief complaint', task:'Station task', tray:'Examine', back:'Back', log:'Dialogue history', ask:'Ask the patient a question…', send:'Send', finish:'End station', ideas:'Question ideas', phrases:'Opening phrases', findings:'Findings', ready:'The patient is waiting for your question.', bedside:'Examination room', saved:'Saved on this device', synced:'Synced', saving:'Syncing…', noTime:'Untimed', report:'Practice checklist' },
};
const escape = (value = '') => String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icons = import.meta.glob(['/node_modules/lucide-static/icons/{door-open,book-open,settings,arrow-right,arrow-left,clipboard,clock,mic,send,stethoscope,ear,history,chevron-right,chevron-down,x,check,folder-open,pause,volume-2,cloud,flask-conical,notebook-pen,repeat-2,headphones,scan-eye,square,circle-help}.svg'], {eager:true,query:'?raw',import:'default'});
function icon(name) {
  return (icons[`/node_modules/lucide-static/icons/${name}.svg`] || '').replace('<svg','<svg aria-hidden="true" focusable="false"');
}
let prefs = { language:'id', model:'deepseek/deepseek-v4.1-flash-1017', sound:false, reduce:false, autoDebrief:false, ...readPrefs() };
let user = null;
let attempts = loadLocal();
let attempt;
let scene = 'home';
let chosen = cases[0];
let panel = '';
let section = '';
let hint = '';
let arm = '';
let filter = 'all';
let dialogReturn;
let coachAbort;
let tutorBusy = false;
let tutorTurns = [];
const debriefs = new Map();
const debriefPending = new Set();
let draft = '';
let talkRequest;
let talkBusy = false;
let inputAssist = '';
let suggested;
let voiceState = 'idle';
let voiceError = '';
let localOK = true;
let cloudStatus = '';
let syncing = false;
let cloudFetching = false;
let email = '';
let authText = '';
const queue = new Map();
const labels = () => ui[prefs.language] || ui.id;
const L = (id,en) => prefs.language === 'en' ? en : id;
const field = (obj,key) => prefs.language === 'en' ? obj?.[key+'En'] || obj?.[key] : obj?.[key];
const modeName = mode => mode === 'competition' ? L('Simulasi lomba','Competition simulation') : labels()[mode] || labels().practice;
const stationId = () => chosen.stationId || chosen.id;
const timed = () => Boolean(attempt && stationDuration(attempt.mode));
const all = data => data.groups.flatMap(g => g.actions);
const recordCase = item => encounterById.get(item.caseId || 'cranial') || caseById.get('cranial');
const displayDate = t => new Date(t).toLocaleString(prefs.language === 'en' ? 'en-GB' : 'id-ID', {dateStyle:'medium',timeStyle:'short'});

function readPrefs() {
  try {
    const value = JSON.parse(localStorage.getItem('ruang-periksa:settings') || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch { return {}; }
}
function applyPrefs() {
  setSound(prefs.sound);
  setReducedMotion(prefs.reduce);
  document.documentElement.lang = prefs.language;
  document.querySelector('.skip').textContent=L('Langsung ke permainan','Skip to the game');
  document.documentElement.classList.toggle('app-reduced', prefs.reduce);
  try { localStorage.setItem('ruang-periksa:settings',JSON.stringify(prefs)); } catch {}
}
function btn(label, action, symbol, extra='') {
  return `<button ${extra} data-act="${action}">${symbol ? icon(symbol) : ''}<span>${escape(label)}</span></button>`;
}
function home() {
  const active = attempts.find(row => !row.endedAt);
  return `<main id="game" class="lobby desk" tabindex="-1">
    <div class="desk-frame">
      <img class="desk-art" src="/art/nurses-station.webp" alt="" fetchpriority="high">
      <button class="desk-object desk-files" data-act="files"><i></i><span>${icon('folder-open')}${L('Pilih stasiun','Choose a station')}</span></button>
      <button class="desk-object desk-book" data-act="journal"><i></i><span>${icon('book-open')}${labels().book}</span></button>
      ${active ? `<button class="desk-object desk-door" data-act="continue" data-id="${escape(active.id)}"><i></i><span>${icon('door-open')}${labels().resume}</span></button>` : ''}
    </div>
    <header class="desk-brand">
      <h1>Ruang<br>Periksa</h1>
      <p>${L('Simulasi stasiun keterampilan klinis','Clinical skills station simulator')}</p>
    </header>
    ${btn(labels().settings,'settings','settings','class="quiet desk-settings"')}
    <nav class="desk-shortcuts" aria-label="${L('Meja jaga','Nurses’ desk')}">
      ${btn(L('Pilih stasiun','Choose a station'),'files','folder-open','class="gold"')}
      ${btn(labels().book,'journal','book-open','class="quiet"')}
      ${active ? btn(labels().resume,'continue','door-open',`class="quiet" data-id="${escape(active.id)}"`) : ''}
    </nav>
  </main>`;
}
function showDialog(title,content,style='') {
  const previous = overlay.querySelector('dialog[open]');
  if (!previous) dialogReturn = document.activeElement;
  overlay.innerHTML = `<dialog class="dialog ${style}" aria-labelledby="dialog-title">
     <div class="dialog-head"><h2 id="dialog-title">${escape(title)}</h2><button class="icon-control" data-act="close" aria-label="${L('Tutup','Close')}">${icon('x')}</button></div>
     <div class="dialog-content">${content}</div></dialog>`;
  const dialog = overlay.firstElementChild;
  let outsidePress = false;
  const outside = event => {
    const r = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom);
  };
  dialog.addEventListener('pointerdown',event => {outsidePress=outside(event);});
  dialog.addEventListener('click',event => {
    if (outsidePress && outside(event)) closeDialog();
    outsidePress=false;
  });
  dialog.addEventListener('cancel',event => {event.preventDefault();closeDialog();});
  dialog.showModal();
  animateScene(dialog,'tray');
}
function closeDialog() {
  const dialog = overlay.querySelector('dialog');
  if (!dialog) return;
  if (dialog.classList.contains('tutor-dialog')) {
    coachAbort?.abort();
    coachAbort = null;
    tutorBusy = false;
  }
  dialog.close();
  overlay.innerHTML = '';
  if (dialogReturn?.isConnected) dialogReturn.focus({preventScroll:true});
  else app.querySelector('#game')?.focus({preventScroll:true});
  dialogReturn=undefined;
}
function files() {
  showDialog(L('Berkas pasien','Patient files'),`<div class="file-stack">${cases.map(entry => `<button class="case-file" data-act="brief" data-id="${entry.id}">
    <span class="case-icon">${icon(entry.kind === 'procedure' ? 'flask-conical' : 'clipboard')}</span>
    <span><strong>${escape(field(entry,'title'))}</strong><small>${entry.kind === 'exam'
      ? escape(entry.id === 'motor-reflex' ? L('Tonus, kekuatan dan refleks','Tone, power and reflexes') : L('Pemeriksaan saraf kranialis','Cranial nerve examination'))
      : L('Skenario keterampilan dengan maneken','Manikin skills scenario')}</small></span>
    <span class="file-kind">${entry.kind === 'exam' ? 'OSCE' : L('Keterampilan','Skills lab')}</span>${icon('chevron-right')}
  </button>`).join('')}</div>`,'case-dialog');
}
function brief(entry, replay = false) {
  const encounter = replay ? entry : pickEncounter(entry.stationId || entry.id, attempts) || entry;
  showDialog(field(encounter,'title'),`
    <div class="case-brief"><span>${labels().chief}</span><strong>${escape(field(encounter,'complaint'))}</strong></div>
    <p class="case-task"><strong>${labels().task}</strong><br>${escape(field(encounter,'brief'))}</p>
    <p class="secondary-copy">${encounter.kind === 'exam'
      ? L('Latihan tanpa batas waktu. OSCE preklinik 7 menit. Simulasi lomba 14 menit dengan laporan temuan.','Untimed practice, a 7-minute preclinical OSCE, and a 14-minute competition simulation with a findings report.')
      : L('Pilih alat, kerjakan skenario dan tinjau hasil. Gunakan maneken untuk latihan keterampilan.','Select equipment, work through the scenario, and review your results. Use a manikin for skills practice.')}</p>
    <div class="dialog-actions">
      ${btn(labels().practice,'start','book-open',`class="paper-control" data-mode="practice" data-id="${escape(encounter.id)}"`)}
      ${encounter.kind === 'exam' ? btn(L('OSCE 7 menit','7-minute OSCE'),'start','clock',`class="gold" data-mode="exam" data-id="${escape(encounter.id)}"`) + btn(L('Lomba 14 menit','14-minute competition'),'start','clock',`class="paper-control" data-mode="competition" data-id="${escape(encounter.id)}"`) : ''}
    </div>`,'case-dialog');
}
function sceneArt() {
  if (chosen.kind === 'procedure') return '/art/skills-lab.webp';
  if (stationId() !== 'cranial' || chosen.sprite) return '/art/exam-room.webp';
  const override = {'close-eyes':'closed','puff-cheeks':'cheeks','face-touch':'closed','tongue-out':'tongue',acuity:'acuity'};
  const pose = override[attempt.reaction?.action] || attempt.reaction?.pose;
  return ['/art/', ['smile','eyes','brows','acuity','cheeks','closed','hearing','tongue'].includes(pose) ? pose : 'room','.webp'].join('');
}
function motorPose() {
  const pose = attempt.reaction?.pose;
  if (pose === 'effort' || pose === 'hand') return 'effort';
  if (pose === 'reflex' || pose === 'stand') return 'turn';
  return pose === 'speak' ? 'speak' : 'neutral';
}
function patientSprite() {
  if (stationId() === 'cranial' && !chosen.sprite) return '';
  if (chosen.id === 'motor-reflex') return `/art/mira-${motorPose()}.webp`;
  if (chosen.sprite === 'nisa') {
    if (attempt.workbench?.pause === 'requested') return '/art/nisa-pause.webp';
    if (['stopped','ready'].includes(attempt.workbench?.pause)) return '/art/nisa-reassured.webp';
  }
  return chosen.sprite ? `/art/${chosen.sprite}.webp` : '';
}
function game() {
  const procedure = chosen.kind === 'procedure';
  return `<main id="game" class="encounter station ${procedure ? 'lab' : ''}" tabindex="-1">
    <header class="hud station-hud">
      ${btn(L('Ruang jaga','Nurses’ desk'),'home','arrow-left','class="quiet"')}
      <div class="station-title"><strong>${escape(field(chosen,'title'))}</strong><span>${escape(modeName(attempt.mode))}</span></div>
      <div class="hud-end">
        ${timed() ? `<div class="timer" id="timer" role="timer" aria-label="${L('Sisa waktu','Time remaining')}">${icon('clock')}<span></span></div>` : `<span class="untimed">${labels().noTime}</span>`}
        ${btn(labels().finish,'finish',null,'class="quiet end-control"')}<button data-act="settings" class="icon-control hud-settings" aria-label="${labels().settings}">${icon('settings')}</button>
      </div>
    </header>
    <div class="station-body">
      <aside class="station-side">
        <div class="clipboard">
          <div class="clipboard-head"><h2>${L('Lembar stasiun','Station sheet')}</h2></div>
          ${btn(attempt.checklistVisible ? L('Sembunyikan checklist','Hide checklist') : L('Tampilkan checklist','Show checklist'),'checklist','clipboard',`class="clipboard-toggle paper-control" aria-pressed="${Boolean(attempt.checklistVisible)}"`)}
          <div id="station-checklist"></div>
        </div>
        ${btn(labels().findings,'findings','notebook-pen','class="station-ledger quiet"')}
        ${btn(labels().log,'backlog','history','class="station-ledger quiet"')}
        ${attempt.mode === 'competition' ? btn(L('Laporan temuan','Findings report'),'report','clipboard','class="station-ledger quiet"') : ''}
        ${!timed() ? btn(L('Tanya pembimbing','Ask the tutor'),'tutor','circle-help','class="station-ledger quiet"') : ''}
      </aside>
      <div class="station-center">
        <div class="station-stage">
          <div class="view" aria-hidden="true"><img id="scene-art" src="${sceneArt()}" alt="" fetchpriority="high">
            ${patientSprite() ? `<img id="patient-sprite" class="sprite ${chosen.id === 'motor-reflex' ? 'mira' : 'cast-sprite'}" src="${patientSprite()}" alt="">` : ''}
            ${procedure ? `<div class="lab-kit"><img src="/art/kit-${stationId()}.webp" alt=""></div>` : ''}
          </div>
          <div class="stage-ident"><span>${escape(chosen.name)}</span><small>${escape(procedure ? L('Lab keterampilan','Skills lab') : L('Poli saraf','Neurology clinic'))}</small></div>
          <div id="observed" class="observed" role="status" hidden></div>
          ${procedure ? '' : `<div class="stage-control">${btn(labels().tray,'tray','stethoscope','class="gold" aria-expanded="false" aria-controls="tray"')}</div>
            <aside id="tray" class="tray" aria-label="${labels().tray}" hidden></aside>`}
        </div>
        <section class="instruction-chart">
          <div><strong>${labels().chief}</strong><p>${escape(field(chosen,'complaint'))}</p></div>
          <div><strong>${labels().task}</strong><p>${escape(field(chosen,'brief'))}</p></div>
        </section>
        <section class="dialogue" aria-label="${L('Percakapan','Conversation')}">
          <div class="dialogue-top"><strong id="speaker">${escape(chosen.name)}</strong><span id="save-status" role="status"></span></div>
          <p id="patient-line" aria-live="polite" aria-atomic="true"></p>
          <form id="chat">
            ${btn(timed() ? labels().phrases : labels().ideas,'ideas','circle-help','type="button" class="chat-ideas paper-control" aria-controls="ideas" aria-expanded="false"')}
            <label class="sr-only" for="utterance">${L('Pertanyaan untuk pasien','Question for patient')}</label>
            <input id="utterance" name="utterance" maxlength="${maxPatientText}" placeholder="${labels().ask}" autocomplete="off">
            <button type="button" id="mic" class="icon-control" data-act="mic" aria-label="${L('Rekam pertanyaan','Record question')}">${icon('mic')}</button>
            <button class="gold send" aria-label="${labels().send}">${icon('send')} <span>${labels().send}</span></button>
          </form><div id="ideas" hidden></div><p class="input-status" id="input-status" role="status"></p>
        </section>
      </div>
      ${procedure ? '<div id="procedure-workbench" class="station-workbench"></div>' : ''}
    </div>
  </main>`;
}
function renderChecklist() {
  const el = document.querySelector('#station-checklist');
  if (!el) return;
  const control = app.querySelector('[data-act="checklist"]');
  const visible = Boolean(attempt.checklistVisible);
  control.setAttribute('aria-pressed',String(visible));
  control.querySelector('span').textContent = visible ? L('Sembunyikan checklist','Hide checklist') : L('Tampilkan checklist','Show checklist');
  if (!visible) {
    el.innerHTML = `<p class="clipboard-note">${L('Checklist tersedia di akhir stasiun.','Review your checklist after the station.')}</p>`;
    return;
  }
  el.innerHTML = assessAttempt(chosen,attempt).groups.map(group => `<details ${el.querySelector(`details[data-group="${escape(group.id)}"]`)?.open ? 'open' : ''} data-group="${escape(group.id)}">
    <summary><span>${escape(field(group,'title'))}</span><small>${group.rows.filter(row => !row.optional && row.status === 'done').length}/${group.rows.filter(row => !row.optional).length}</small></summary>
    <ul>${group.rows.map(row => `<li>${icon(row.status === 'done' ? 'check' : row.status === 'partial' ? 'clock' : 'square')}<span>${escape(field(row,'label'))}</span></li>`).join('')}</ul>
  </details>`).join('');
}
function renderWorkbench() {
  const el = document.querySelector('#procedure-workbench');
  if (!el) return;
  el.innerHTML=renderProcedureWorkbench(chosen, attempt, prefs.language);
  bindProcedureWorkbench(el, chosen, attempt, prefs.language, ({workbench,actionId,patientLine,focus}) => {
    if (scene !== 'game' || attempt.endedAt) return;
    if (actionId) perform(actionId,{workbench,patientLine});
    else {
      const speech = patientLine ? {speaker:chosen.name,text:patientLine} : null;
      commit({workbench,...(speech ? {lastSpeech:speech,reaction:{pose:'speak'},
        transcript:[...attempt.transcript.slice(-119),speech]} : {})});
      if (speech) updateStage();
    }
    renderWorkbench();
    focusProcedureWorkbench(el,focus);
  });
}
function available(group) {
  return group.actions.filter(row => attempt.mode !== 'drill' || attempt.target.includes(row.id));
}
function viewGroups() {
  return chosen.groups.filter(group => available(group).length);
}
function renderTray(focus = '') {
  const tray = document.querySelector('#tray');
  if (!tray) return;
  const open = panel === 'tray';
  tray.hidden = !open;
  app.querySelector('.stage-control [data-act="tray"]').setAttribute('aria-expanded',String(open));
  if (!open) return;
  const rows = viewGroups();
  const group = rows.find(row => row.id === section);
  const actions = group ? available(group) : [];
  const sides = actions.some(row => row.side);
  const list = actions.filter(row => !row.side || !arm || row.side === arm);
  const guided = !timed();
  tray.innerHTML = `<div class="tray-head"><h2>${group ? escape(field(group,'title')) : labels().tray}</h2><button class="icon-control" data-act="tray" aria-label="${L('Tutup alat','Close exam tools')}">${icon('x')}</button></div>
    <div class="tray-scroll">${group
      ? `${btn(L('Semua bagian','All sections'),'group','arrow-left','class="plain" data-id=""')}
        ${sides ? `<div class="side-filter" aria-label="${L('Sisi pasien','Patient side')}">
          ${[['',L('Keduanya','Both')],['left',L('Kiri pasien','Patient’s left')],['right',L('Kanan pasien','Patient’s right')]].map(([id,text]) => btn(text,'side',null,`data-id="${id}" aria-pressed="${arm === id}"`)).join('')}
        </div>` : ''}
        ${list.map(row => `<div class="action-row">
           <button class="action-main" data-act="perform" data-id="${row.id}" ${attempt.reaction?.action === row.id ? 'aria-current="true"' : ''}>
              ${guided && attempt.done[row.id] ? icon('check') : icon('chevron-right')}<span>${escape(field(row,'label'))}</span>
           </button>
           ${guided ? `<button class="icon-control" data-act="hint" data-id="${row.id}" aria-label="${L('Lihat contoh','Show example')}: ${escape(field(row,'label'))}" aria-expanded="${hint === row.id}">${icon('book-open')}</button>` : ''}
           ${hint === row.id ? `<p class="hint">${escape(field(row,'practice') || field(row,'why'))}</p>` : ''}
        </div>`).join('')}`
      : rows.map(row => `<button class="tray-group" data-act="group" data-id="${row.id}"><span>${escape(field(row,'title'))}</span>${icon('chevron-right')}</button>`).join('')}</div>`;
  if (focus) {
    const target = [...tray.querySelectorAll('button')].find(node => node.dataset.act === focus && (focus !== 'side' || node.dataset.id === arm));
    target?.focus({preventScroll:true});
  }
}
function setPanel(value) {
  panel = value;
  if (attempt && scene === 'game') commit({view:{panel,section,arm}});
}
function updateStage(animate = true) {
  const art = document.querySelector('#scene-art');
  if (!art) return;
  const target = sceneArt();
  const sprite = document.querySelector('#patient-sprite');
  if (art.getAttribute('src') !== target) {
    art.src = target;
    if (animate) animateScene(art,'pose');
  }
  if (sprite && sprite.getAttribute('src') !== patientSprite()) {
    sprite.src = patientSprite();
    if (animate) animateScene(sprite,'pose');
  }
  if (sprite && animate && chosen.id !== 'motor-reflex' && attempt.reaction?.action
      && !prefs.reduce && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sprite.animate([
      {translate:'0 0',rotate:'0deg'},
      {translate:'0 -3px',rotate:attempt.reaction.pose === 'effort' ? '1.4deg' : '.4deg'},
      {translate:'0 0',rotate:'0deg'},
    ],{duration:440,easing:'ease-out'});
  }
  const line = document.querySelector('#patient-line');
  const reaction = attempt.reaction;
  const legacy = reaction && !reaction.action && reaction.speaker === chosen.name;
  const message = attempt.lastSpeech?.text || (legacy && reaction.text) || field(chosen,'opening') || labels().ready;
  document.querySelector('#speaker').textContent = chosen.name;
  if (line.dataset.line !== message) {
    line.dataset.line=message;
    if (animate) animateLine(line,message);
    else line.textContent = message;
  }
  const observed = document.querySelector('#observed');
  const finding = reaction?.observation || '';
  if (observed.textContent !== finding) observed.textContent = finding;
  observed.hidden = !finding;
  document.querySelector('#game').classList.toggle('closeup',stationId() === 'cranial' && !chosen.sprite && target !== '/art/room.webp');
}
function saveStatus() {
  const element = document.querySelector('#save-status');
  if (!element) return;
  const text = localOK ? cloudStatus ? labels()[cloudStatus] || labels().saved : labels().saved : L('Penyimpanan perangkat gagal','Device save failed');
  if (element.textContent !== text) element.textContent = text;
}
function render(forceFocus = true) {
  app.innerHTML = scene === 'game' ? game() : scene === 'review' ? review() : home();
  if (scene === 'game') {
    renderTray();
    renderChecklist();
    renderWorkbench();
    updateStage(false);
    const input = document.querySelector('#utterance');
    if (input) input.value = draft;
    renderIdeas(false);
    voiceUI();
    tick();
    saveStatus();
  }
  if (forceFocus) document.querySelector('#game')?.focus({preventScroll:true});
}
function historyDialog(kind) {
  const log = kind === 'backlog' ? attempt.transcript || [] : attempt.log || [];
  showDialog(kind === 'backlog' ? labels().log : labels().findings,
    log.length ? `<ol class="event-log">${log.map(row => `<li><strong>${escape(row.speaker || row.title || '')}</strong><span>${escape(row.text)}</span></li>`).join('')}</ol>`
      : `<p>${L('Belum ada catatan.','There are no entries yet.')}</p>`);
  const scroller = overlay.querySelector('.dialog-content');
  scroller.scrollTop = scroller.scrollHeight;
}
function journal() {
  const items = attempts.map(row => {
    const encounter = recordCase(row);
    const rubric = row.endedAt ? assessAttempt(encounter,row) : null;
    return `<button class="case-file" data-act="${row.endedAt ? 'result' : 'continue'}" data-id="${escape(row.id)}">
      ${icon(row.endedAt ? 'check' : 'arrow-right')}<span><strong>${escape(field(encounter,'title'))}</strong>
      <small>${escape(encounter.name)} · ${escape(modeName(row.mode))} · ${displayDate(row.updatedAt)}${row.checklistSeen && stationDuration(row.mode) ? ' · '+L('Checklist terlihat','Checklist viewed') : ''}</small></span>
      <span>${rubric ? `${rubric.points}/${rubric.total}` : labels().resume}</span></button>`;
  });
  showDialog(labels().book,items.length ? `<div class="file-stack">${items.join('')}</div>` : `<p>${L('Stasiun yang Anda kerjakan akan muncul di sini.','Your attempts will appear here.')}</p>`,'case-dialog');
}
const debriefKey = () => attempt.id + ':' + prefs.language;
const scoringCriteria = result => result.groups.flatMap(group => group.rows);
function coachSummary(result) {
  const key=debriefKey();
  const note=debriefs.get(key) || coachLocally(chosen,{kind:'debrief',language:prefs.language,criteria:scoringCriteria(result)});
  const strength=note.strengths[0];
  const priority=note.priorities[0];
  return `<section class="coach-summary" aria-labelledby="coach-summary-title">
    <h2 id="coach-summary-title">${L('Ulasan latihan','Practice debrief')}</h2>
    ${strength ? `<p><strong>${L('Sudah dilakukan','What you did')}.</strong> ${escape(strength.label)}${strength.evidence ? ' · '+escape(strength.evidence) : ''}</p>` : ''}
    ${priority ? `<p><strong>${L('Latihan berikutnya','Next skill to practice')}.</strong> ${escape(priority.label)}${priority.detail ? ' · '+escape(priority.detail) : ''}</p>` : `<p>${L('Semua langkah inti tercatat. Coba kasus lain untuk mengulang keterampilan ini.','All core actions were recorded. Try another case to revisit these skills.')}</p>`}
    <div class="coach-controls">
      ${note.next ? btn(L('Latih bagian ini','Practice this skill'),'drill','repeat-2',`class="gold" data-id="${escape(note.next.id)}"`) : ''}
      ${btn(L('Tanya pembimbing','Ask the tutor'),'tutor','circle-help','class="paper-control"')}
      ${user && !debriefs.has(key) ? btn(debriefPending.has(key) ? L('Menyiapkan ulasan…','Preparing debrief…') : L('Ulas dengan AI','Review with AI'),'ai-debrief',null,`class="paper-control" ${debriefPending.has(key) ? 'disabled' : ''}`) : ''}
      ${debriefs.has(key) ? `<small role="status">${note.source === 'ai' ? L('Prioritas dipilih AI','Priority selected by AI') : L('Ulasan lokal tersedia','Local debrief available')}</small>` : ''}
    </div>
  </section>`;
}
function review() {
  const result = assessAttempt(chosen,attempt);
  const statusLabels = {done:L('Selesai','Complete'),partial:L('Sebagian','Partial'),missed:L('Terlewat','Missed'),optional:L('Tambahan','Optional')};
  const groups = result.groups.map(group => ({
    ...group, rows:group.rows.filter(row => filter === 'all' || ['missed','partial'].includes(row.status)),
  })).filter(group => group.rows.length);
  const timeline = result.timeline.filter(event => event.type === 'action');
  const count = prefs.language === 'en' ? String(result.points) : String(result.points).replace('.',',');
  return `<main id="game" class="review" tabindex="-1">
    <header class="review-top">${btn(L('Ke ruang jaga','Back to the desk'),'home','arrow-left','class="quiet"')}${btn(labels().book,'journal','book-open','class="quiet"')}</header>
    <div class="debrief">
      <aside class="debrief-summary">
        <h1>${L('Hasil latihan','Practice results')}</h1><p>${escape(field(chosen,'title'))} · ${escape(chosen.name)}</p>
        <div class="score">${count}<small>/${result.total}</small></div>
        <p class="run-note">${result.completed} ${L('selesai','complete')} · ${result.partial} ${L('sebagian','partial')} · ${result.missed} ${L('terlewat','missed')}</p>
        <p class="run-note">${escape(modeName(attempt.mode))}${attempt.reason === 'timeout' ? ' · '+L('Waktu habis','Time expired') : ''}${stationDuration(attempt.mode) && attempt.checklistSeen ? ' · '+L('Checklist terlihat','Checklist viewed') : ''}</p>
        ${result.retryIds.length ? btn(L('Ulangi langkah yang kurang','Retry incomplete actions'),'drill','repeat-2','class="gold"') : ''}
        ${btn(L('Ulangi kasus ini','Replay this case'),'replay','arrow-right','class="quiet"')}
        ${btn(L('Coba kasus lain','Try another case'),'next-case','folder-open','class="quiet"')}
        <button data-act="note" class="review-letter">${L('Pesan untukmu','A note for you')}</button>
      </aside>
      <section class="debrief-sheet">
        ${coachSummary(result)}
        ${result.report ? `<section class="coach-summary"><h2>${L('Laporan temuan','Findings report')}</h2>
          <p>${result.report.status === 'recorded' ? L('Tersimpan untuk refleksi. Skor diambil dari tindakan yang tercatat.','Saved for reflection. The score comes from recorded actions.') : L('Belum ada laporan yang tercatat.','No report was recorded.')}</p>
          ${result.report.text ? `<pre>${escape(result.report.text)}</pre>` : ''}</section>` : ''}
        <div class="sheet-head"><h2>${L('Checklist stasiun','Station checklist')}</h2>
          <div class="view-toggle">${[['all',L('Semua','All')],['missed',L('Perlu dilatih','Needs practice')],['timeline',L('Urutan tindakan','Timeline')]].map(([key,label]) => btn(label,'filter',null,`data-id="${key}" aria-pressed="${filter === key}"`)).join('')}</div></div>
        ${filter === 'timeline' ? (timeline.length ? `<ol class="event-log">${timeline.map(event => `<li><strong>${escape(event.title)}</strong><span>${escape(event.text)}</span></li>`).join('')}</ol>` : `<p>${L('Belum ada tindakan.','No actions recorded.')}</p>`)
          : groups.length ? groups.map(group => `<section class="rubric-group"><h3>${escape(field(group,'title'))}</h3><ul>
              ${group.rows.map(row => `<li><span class="mark ${row.status}">${statusLabels[row.status]}</span><div>
                <strong>${escape(field(row,'label'))}</strong><p>${escape(field(row,'why') || '')}</p>
                ${row.violations.includes('awaiting-comparison') ? `<p>${L('Bandingkan juga dengan sisi lain.','Compare with the other side as well.')}</p>` : ''}
                ${row.violations.includes('before-required') ? `<p>${L('Selesaikan persiapan lebih dulu: ','Complete preparation first: ')}${escape(row.missing.map(id => field(all(chosen).find(action => action.id === id),'label')).join(', '))}</p>` : ''}
                ${filter === 'missed' ? btn(L('Latih langkah ini','Practice this action'),'drill','repeat-2',`class="plain row-retry" data-id="${escape(row.id)}"`) : ''}
                ${row.evidence.length ? `<details><summary>${L('Lihat bukti','See evidence')}</summary><ol class="event-log">${row.evidence.map(event => `<li>${escape(event.title)} · ${escape(event.text)}</li>`).join('')}</ol></details>` : ''}
              </div></li>`).join('')}</ul></section>`).join('')
            : `<p>${L('Semua langkah inti selesai.','All core actions are complete.')}</p>`}
        <footer>${L('Acuan latihan','Practice references')} · ${chosen.references.map(ref => `<a target="_blank" rel="noreferrer" href="${escape(ref.href)}">${escape(ref.title)}</a>`).join(' · ')}</footer>
      </section>
    </div>
  </main>`;
}
async function requestDebrief() {
  if (scene !== 'review' || !user) return;
  const key=debriefKey();
  if (debriefPending.has(key) || debriefs.has(key)) return;
  const encounter=chosen;
  const fields={kind:'debrief',language:prefs.language,model:attempt.model || prefs.model,criteria:scoringCriteria(assessAttempt(chosen,attempt))};
  debriefPending.add(key);
  render(false);
  try {
    debriefs.set(key,await askCoach(encounter,{...fields,accessToken:await getAccessToken()}));
  } catch {
    debriefs.set(key,coachLocally(encounter,fields));
  } finally {
    debriefPending.delete(key);
    if (scene === 'review' && debriefKey() === key) {
      const focusLost=document.activeElement === document.body;
      render(false);
      if (focusLost) app.querySelector('[data-act="tutor"]')?.focus({preventScroll:true});
    }
  }
}
function tutorDialog() {
  if (timed() && scene === 'game') return;
  tutorTurns=[];
  showDialog(L('Tanya pembimbing','Ask the tutor'),`
    <div class="coach-prompts">${coachPrompts(chosen,prefs.language).map(prompt => btn(prompt.label,'coach-topic',null,`class="paper-control" data-id="${escape(prompt.id)}"`)).join('')}</div>
    <div class="coach-turns" aria-live="polite" id="coach-turns"></div>
    <form id="coach-form" class="coach-form"><label class="sr-only" for="coach-question">${L('Pertanyaan untuk pembimbing','Question for the tutor')}</label>
      <input id="coach-question" name="question" placeholder="${L('Tanya tentang stasiun ini…','Ask about this station…')}" maxlength="420" required>
      <button class="gold">${labels().send}</button>
    </form><p class="input-status" id="coach-status" role="status"></p>`,'tutor-dialog');
  overlay.querySelector('#coach-question')?.focus();
}
async function tutorTurn(text, topic, level) {
  const dialog=overlay.querySelector('.tutor-dialog[open]');
  if (!dialog || tutorBusy || (timed() && scene === 'game')) return;
  const turnArea=dialog.querySelector('#coach-turns');
  const prev=tutorTurns.at(-1)?.reply.topic;
  const controller=new AbortController();
  coachAbort=controller;
  tutorBusy=true;
  dialog.querySelector('#coach-form button').disabled=true;
  const status=dialog.querySelector('#coach-status');
  status.textContent=L('Menyiapkan jawaban…','Preparing a reply…');
  const fields={kind:'tutor',language:prefs.language,text,topic,level,previousTopic:prev,model:attempt.model || prefs.model,signal:controller.signal};
  let reply;
  try {
    reply=await askCoach(chosen,{...fields,accessToken:user && !topic ? await getAccessToken() : null});
  } catch {
    if (!controller.signal.aborted) reply=coachLocally(chosen,fields);
  }
  if (!reply || !dialog.isConnected || controller.signal.aborted) return;
  tutorBusy=false;
  coachAbort=null;
  status.textContent='';
  dialog.querySelector('#coach-form button').disabled=false;
  tutorTurns.push({text,reply});
  turnArea.innerHTML=tutorTurns.map(turn => `<div class="coach-turn user-turn">${escape(turn.text)}</div>
    <div class="coach-turn"><p>${escape(turn.reply.text)}</p>
    ${turn.reply.reference ? `<a target="_blank" rel="noreferrer" href="${escape(turn.reply.reference.href)}">${escape(turn.reply.reference.title)}</a>` : ''}</div>`).join('')+
    (reply.topic && reply.level !== 'example' ? btn(L('Lihat contoh','Show an example'),'coach-example',null,`class="paper-control" data-id="${escape(reply.topic)}"`) : '');
  turnArea.scrollTop=turnArea.scrollHeight;
  dialog.querySelector('#coach-question')?.focus({preventScroll:true});
}
function finishDialog(reportOnly = false) {
  const competition = attempt.mode === 'competition';
  showDialog(reportOnly ? L('Laporan temuan','Findings report') : labels().finish,`
    <form id="end-station" data-report-only="${reportOnly}">
      <p>${reportOnly ? L('Ringkas temuan utama Anda. Waktu stasiun terus berjalan.','Summarize your main findings. The station clock keeps running.') : L('Kirim stasiun dan lihat checklist latihan?','Submit the station and review your practice checklist?')}</p>
      ${competition ? `<label class="report-label" for="competition-report">${L('Laporan temuan','Findings report')}</label>
        <textarea class="report-field" name="report" id="competition-report" rows="5" maxlength="1800">${escape(attempt.report?.text || attempt.report || '')}</textarea>` : ''}
      <div class="dialog-actions">${btn(labels().back,'close',null,'type="button" class="paper-control"')}
        <button class="gold">${reportOnly ? L('Simpan laporan','Save report') : L('Lihat hasil','See results')}</button></div>
    </form>`);
}
function refreshAccount() {
  showDialog(L('Akun Ruang Periksa','Ruang Periksa account'),user
    ? `<p>${escape(user.email || '')}</p><p>${L('Mode tamu dan riwayat akun disimpan terpisah.','Guest and account attempts stay separate.')}</p>${btn(L('Keluar','Sign out'),'signout',null,'class="paper-control"')}`
    : `<form id="auth">
       <label for="auth-field">${email ? L('Kode email','Email code') : 'Email'}</label>
       <input id="auth-field" name="value" ${email ? 'autocomplete="one-time-code" inputmode="numeric"' : 'type="email" autocomplete="email"'} required>
       <p role="status">${escape(authText)}</p>
       <div class="dialog-actions">${email ? btn(L('Ganti email','Change email'),'change-email',null,'type="button" class="paper-control"') : ''}
       <button class="gold">${email ? L('Verifikasi','Verify') : L('Kirim kode','Send code')}</button></div></form>`);
}
function settings() {
  showDialog(labels().settings,`<div class="preferences">
    <label>${L('Bahasa antarmuka dan pasien','Interface and patient language')}<select id="language">
      <option value="id" ${prefs.language === 'id' ? 'selected' : ''}>Bahasa Indonesia</option>
      <option value="en" ${prefs.language === 'en' ? 'selected' : ''}>English</option></select></label>
    <fieldset><legend>${L('Model pasien untuk sesi baru','Patient model for new attempts')}</legend>
      ${models.map(model => `<label class="model-choice"><input type="radio" name="model" value="${escape(model.id)}" ${prefs.model === model.id ? 'checked' : ''}><span>
        <strong>${escape(model.name || model.label)} <small>${escape(field(model,'label'))}</small></strong>
        <span>${escape(field(model,'description') || '')}</span></span></label>`).join('')}
      <p class="secondary-copy">${L('Tarif model ditampilkan dalam USD per juta token masukan / keluaran.','Prices are USD per million input / output tokens.')}</p>
      <p class="secondary-copy">${L('Model membantu memahami pertanyaan. Temuan dan penilaian mengikuti kasus.','The model interprets questions. Findings and scoring follow the case.')}</p>
    </fieldset>
    <label class="check-setting"><input id="autoDebrief" type="checkbox" ${prefs.autoDebrief ? 'checked' : ''}>${L('Ulas dengan AI setelah stasiun','Review with AI after each station')}</label>
    <label class="check-setting"><input id="sound" type="checkbox" ${prefs.sound ? 'checked' : ''}>${L('Efek suara','Sound effects')}</label>
    <label class="check-setting"><input id="reduce" type="checkbox" ${prefs.reduce ? 'checked' : ''}>${L('Kurangi gerakan','Reduce motion')}</label>
    ${isCloudConfigured ? btn(user ? L('Akun dan sinkronisasi','Account and sync') : L('Masuk untuk AI dan mikrofon','Sign in for AI and microphone'),'account','cloud','class="paper-control"') : `<p class="secondary-copy">${L('Mode lokal aktif. Pertanyaan latihan tetap dapat digunakan.','Local mode is active. Practice questions are available.')}</p>`}
  </div>`);
}
function persist() {
  localOK = saveLocal(attempts,user?.id);
  saveStatus();
}
function put(item) {
  attempts = [item, ...attempts.filter(row => row.id !== item.id)]
    .sort((a,b) => b.updatedAt - a.updatedAt);
  persist();
  if (user) {
    queue.set(item.id,item);
    void flush();
  }
}
async function flush() {
  if (syncing || !user || !navigator.onLine || !queue.size) return;
  syncing = true;
  let failed = false;
  const id = user.id;
  try {
    cloudStatus = 'saving';
    saveStatus();
    while (user?.id === id && queue.size) {
      const [key, sent] = queue.entries().next().value;
      const stored = await putCloudAttempt(sent,id);
      if (user?.id !== id) return;
      if (queue.get(key) === sent) {
        queue.delete(key);
        attempts = mergeAttempts(attempts,[stored]);
        const canonical = attempts.find(row => row.id === key);
        if (scene === 'game' && attempt.id === key && canonical && (canonical.endedAt || canonical.updatedAt > sent.updatedAt)) {
          openAttempt(canonical);
        }
        persist();
      }
    }
    cloudStatus = 'synced';
  } catch {
    failed = true;
    cloudStatus = '';
  } finally {
    syncing = false;
    saveStatus();
    if (user && queue.size && (!failed || user.id !== id)) void flush();
  }
}
async function pull(id) {
  if (cloudFetching) return;
  cloudFetching=true;
  try {
    const remote = await getCloudAttempts(id);
    if (user?.id !== id) return;
    const byId = new Map(remote.map(row => [row.id,row]));
    attempts = mergeAttempts(attempts,remote);
    const canonical = attempt && attempts.find(row => row.id === attempt.id);
    if (scene === 'game' && canonical && (canonical.endedAt || canonical.updatedAt > attempt.updatedAt)) openAttempt(canonical);
    for (const item of attempts) {
      const baseline = byId.get(item.id);
      if (!baseline || (!baseline.endedAt && (item.endedAt || item.updatedAt > baseline.updatedAt))) queue.set(item.id,item);
    }
    persist();
    if (scene === 'home' && !overlay.querySelector('dialog')) render(false);
  } catch { cloudStatus=''; } finally {
    cloudFetching=false;
    if (user?.id && user.id !== id) void pull(user.id);
    else void flush();
  }
}
function commit(data) {
  if (attempt.endedAt) return;
  attempt = {...attempt,...data,updatedAt:Math.max(Date.now(),attempt.updatedAt+1)};
  put(attempt);
}
function stopInput() {
  recorder.cancel();
  talkRequest?.abort();
  talkRequest = null;
  talkBusy = false;
  inputAssist = '';
  draft = '';
  suggested = undefined;
}
function openAttempt(item) {
  if (!item) return;
  stopInput();
  closeDialog();
  attempt = {...item,checklistVisible:item.checklistVisible ?? !stationDuration(item.mode)};
  chosen = recordCase(item);
  panel = item.view?.panel === 'tray' || item.view?.groupId ? 'tray' : '';
  section = item.view?.section || item.view?.groupId || '';
  arm = item.view?.arm || '';
  hint = '';
  filter = 'all';
  scene = item.endedAt ? 'review' : 'game';
  if (scene === 'game' && chosen.sprite === 'nisa') {
    for (const pose of ['pause','reassured']) new Image().src = `/art/nisa-${pose}.webp`;
  }
  if (scene === 'game' && chosen.id === 'motor-reflex') {
    for (const pose of ['speak','effort','turn']) new Image().src = `/art/mira-${pose}.webp`;
  }
  render();
}
function start(mode, target = []) {
  const now = Date.now();
  const item = {schemaVersion:2,id:crypto.randomUUID(),caseId:chosen.id,mode,model:prefs.model,language:prefs.language,startedAt:now,updatedAt:now,endedAt:null,done:{},hints:[],order:[],ledger:[],rubricVersion:RUBRIC_VERSION,checklistVisible:!stationDuration(mode),checklistSeen:false,target,log:[],transcript:[],reaction:null,view:{panel:'',section:'',arm:''}};
  put(item);
  openAttempt(item);
  playCue('open');
  animateScene(document.querySelector('.view'),'enter');
}
function updatedResult(item, reason) {
  const report = item.mode === 'competition' && attempt?.id === item.id
    ? overlay.querySelector('#competition-report')?.value ?? item.report
    : item.report;
  return {...item,report,endedAt:reason === 'timeout' ? Number(new Date(item.startedAt)) + stationDuration(item.mode) : Date.now(),updatedAt:Math.max(Date.now(),item.updatedAt+1),reason};
}
function end(reason) {
  if (scene !== 'game' || attempt.endedAt) return;
  const item = updatedResult(attempt,reason);
  put(item);
  openAttempt(item);
  if (prefs.autoDebrief) void requestDebrief();
  playCue('complete');
}
function remaining() {
  return Number(new Date(attempt.startedAt)) + stationDuration(attempt.mode) - Date.now();
}
function tick() {
  if (scene !== 'game' || !timed()) return;
  const ms = remaining();
  if (ms <= 0) return end('timeout');
  const sec = Math.ceil(ms / 1000);
  const format = value => String(value).padStart(2,'0');
  const line = document.querySelector('#timer span');
  const text = `${format(Math.floor(sec/60))}:${format(sec%60)}`;
  if (line && line.textContent !== text) line.textContent = text;
  document.querySelector('#timer')?.classList.toggle('urgent',sec <= 60);
}
function sweep() {
  const expired = attempts.filter(item => stationDuration(item.mode) && !item.endedAt && Number(new Date(item.startedAt))+stationDuration(item.mode) <= Date.now()
    && (scene !== 'game' || attempt?.id !== item.id));
  expired.forEach(item => put(updatedResult(item,'timeout')));
  if (expired.length && scene === 'home' && !overlay.querySelector('dialog')) render(false);
}
function renderIdeas(open = app.querySelector('#ideas')?.hidden === false) {
  const el = app.querySelector('#ideas');
  if (!el) return;
  el.hidden = !open;
  app.querySelector('[data-act="ideas"]').setAttribute('aria-expanded',String(open));
  if (!open) return;
  const options = chosen.suggestions.filter(s => !timed() || !s.coach);
  el.innerHTML = options.map((line,i) => btn(line[prefs.language] || line.id,'suggest',null,`class="paper-control" data-id="${i}"`)).join('');
}
function perform(id,{workbench,patientLine}={}) {
  const row = all(chosen).find(action => action.id === id);
  if (!row || (!workbench && attempt.mode === 'drill' && !attempt.target.includes(id))) return;
  if (timed() && remaining() <= 0) return end('timeout');
  const credited = new Set(scoringCriteria(assessAttempt(chosen,attempt)).flatMap(item => item.credited));
  const prerequisites = actionRequirements(chosen,row).filter(key => !credited.has(key));
  if (!workbench && prerequisites.length) {
    const names=prerequisites.map(key => field(all(chosen).find(action => action.id === key),'label')).join(', ');
    const observation = timed() ? L('Tindakan belum dapat dilakukan.','The examination action could not be performed.')
      : L('Persiapan yang diperlukan: ','Required preparation: ')+names;
    const recorded = timed() ? recordStationAction(attempt,row,{title:field(row,'label'),text:observation}) : {};
    commit({...recorded,reaction:{observation}});
    if (timed()) renderChecklist();
    updateStage();
    return;
  }
  const observation=field(row,'observation');
  const response=field(row,'response');
  const pose = { 'close-eyes':'closed','puff-cheeks':'cheeks','face-touch':'closed','tongue-out':'tongue' }[id] || row.pose;
  const spoken = patientLine || (!workbench && response !== observation && !response.startsWith('Pasien ') && !response.startsWith('The patient ') ? response : '');
  const speech = spoken ? {speaker:chosen.name,text:spoken} : null;
  const recorded=recordStationAction(attempt,row,{title:field(row,'label'),text:observation});
  hint='';
  commit({...recorded,...(workbench ? {workbench} : {}),reaction:{action:id,pose,observation},...(speech ? {
    lastSpeech:speech,transcript:[...attempt.transcript.slice(-119),speech],
  } : {})});
  playCue('exam');
  renderChecklist();
  renderTray();
  if (!workbench) app.querySelector('[data-act="perform"][data-id="'+id+'"]')?.focus({preventScroll:true});
  updateStage();
}
function draftStatus() {
  const node = app.querySelector('#input-status');
  const send = app.querySelector('.send');
  if (send) send.disabled = talkBusy || voiceState === 'transcribing' || voiceState === 'recording';
  if (node) {
    const statuses = {
      recording:L('Merekam… tekan tombol mikrofon untuk berhenti.','Recording… press the mic again to stop.'),
      requesting:L('Menunggu izin mikrofon…','Waiting for microphone permission…'),
      transcribing:L('Mengubah rekaman ke teks…','Transcribing your recording…'),
      error:voiceError,
    };
    node.textContent = statuses[voiceState] || (talkBusy ? L('Pasien sedang merespons…','The patient is responding…') : inputAssist);
  }
}
function voiceUI() {
  const mic = app.querySelector('#mic');
  if (mic) {
    const recording = voiceState === 'recording';
    mic.classList.toggle('recording',recording);
    mic.setAttribute('aria-pressed',String(recording));
    mic.setAttribute('aria-label',recording ? L('Hentikan rekaman','Stop recording') : L('Rekam pertanyaan','Record question'));
    mic.innerHTML = icon(recording ? 'square' : 'mic');
  }
  draftStatus();
}
const recorder = createVoiceRecorder({
  getAccessToken,
  onState(state, code) {
    voiceState=state;
    voiceError=code === 'microphone_denied' ? L('Izin mikrofon ditolak. Anda dapat mengetik atau memakai frasa.','Microphone permission was denied. You can type or use a phrase.')
      : L('Rekaman belum dapat ditranskripsi. Coba lagi atau ketik pertanyaan.','The recording could not be transcribed. Try again or type your question.');
    voiceUI();
  },
  onTranscript(text) {
    const input = app.querySelector('#utterance');
    if (scene !== 'game' || !input) return;
    draft=text;
    suggested=undefined;
    input.value=draft;
    input.focus();
    inputAssist=L('Periksa teks sebelum mengirim.','Review the transcript before sending.');
    draftStatus();
  },
});
async function ask(text, intent) {
  if (talkBusy || !text.trim()) return;
  if (text.length > maxPatientText) { inputAssist=L('Pertanyaan terlalu panjang. Ringkas menjadi maksimal 420 karakter.','Please shorten the question to 420 characters.'); draftStatus(); return; }
  const scope = attempt.id;
  const abort = new AbortController();
  talkRequest=abort;
  talkBusy=true;
  inputAssist='';
  draftStatus();
  const language = intent ? prefs.language : 'auto';
  const context = {lastIntent:attempt.lastIntent};
  let result;
  let token;
  try {
    token = user && !intent ? await getAccessToken() : null;
    result = token ? await sendPatient(chosen,{text,model:attempt.model || prefs.model,language,context,accessToken:token,signal:abort.signal})
      : resolveLocal(chosen,{text,intent,language,context});
  } catch {
    result = resolveLocal(chosen,{text,intent,language,context});
  } finally {
    if (talkRequest === abort) {
      talkRequest=null;
      talkBusy=false;
      draftStatus();
    }
  }
  if (abort.signal.aborted || scene !== 'game' || attempt.id !== scope || attempt.endedAt) return;
  if (timed() && remaining() <= 0) return end('timeout');
  const replyLanguage=patientLanguage(text,language);
  const wantsConsent=result.topicIds?.includes('consent');
  const response = procedurePatientOverride(chosen,attempt,result.topicIds,replyLanguage)
    ?? (wantsConsent && !attempt.done.explain && !attempt.explainedInDialogue
      ? (replyLanguage === 'en' ? 'Could you explain what you’re going to do first, Doctor?' : 'Boleh jelaskan dulu apa yang akan dilakukan, Dok?') : result.text);
  if (token && result.source === 'local') {
    inputAssist=L('Pasien memakai jawaban lokal.','The patient used a local reply.');
    draftStatus();
  }
  const reaction = {text:response,speaker:chosen.name,pose:'speak'};
  const transcript = [...(attempt.transcript || []).slice(-118),{speaker:L('Anda','You'),text},{speaker:chosen.name,text:response}];
  const explainedInDialogue = attempt.explainedInDialogue || result.topicIds?.includes('explanation');
  commit({reaction,lastSpeech:{speaker:chosen.name,text:response},transcript,lastIntent:result.intent,explainedInDialogue});
  playCue('reply');
  updateStage();
}
document.addEventListener('click',async event => {
  const button=event.target.closest('[data-act]');
  if (!button) return;
  const {act,id,mode} = button.dataset;
  if (scene === 'game' && timed() && remaining() <= 0) {
    end('timeout'); return;
  }
  if (act === 'close') closeDialog();
  if (act === 'settings') settings();
  if (act === 'account') refreshAccount();
  if (act === 'files') {playCue('paper'); files();}
  if (act === 'brief' && caseById.has(id)) brief(caseById.get(id));
  if (act === 'start' && encounterById.has(id)) {chosen=encounterById.get(id); closeDialog(); start(mode);}
  if (act === 'continue' || act === 'result') openAttempt(attempts.find(row => row.id === id));
  if (act === 'journal') journal();
  if (act === 'home') {
    if (scene === 'game') showDialog(L('Kembali ke ruang jaga?','Return to the desk?'),`
      <p>${timed() ? L('Progres disimpan. Waktu terus berjalan.','Your progress is saved. The clock keeps running.') : L('Progres disimpan. Anda dapat melanjutkan nanti.','Your progress is saved. You can resume anytime.')}</p>
      <div class="dialog-actions">${btn(labels().back,'close',null,'class="paper-control"')}${btn(L('Ke ruang jaga','Return to desk'),'leave','arrow-right','class="gold"')}</div>`);
    else {scene='home'; render();}
  }
  if (act === 'leave') {stopInput(); closeDialog(); scene='home'; sweep(); render();}
  if (act === 'checklist') {
    const checklistVisible=!attempt.checklistVisible;
    commit({checklistVisible,checklistSeen:attempt.checklistSeen || (timed() && checklistVisible)});
    renderChecklist();
    playCue('paper');
  }
  if (act === 'tray') {
    setPanel(panel === 'tray' ? '' : 'tray');
    renderTray();
    if (panel) {animateScene(app.querySelector('#tray'),'tray'); app.querySelector('#tray button')?.focus();}
    else app.querySelector('.stage-control [data-act="tray"]')?.focus();
    playCue('select');
  }
  if (act === 'group' || act === 'side') {
    if (act === 'group') {section=id; arm=''; hint='';}
    else {arm=id; hint='';}
    setPanel('tray');
    renderTray(act === 'group' ? (section ? 'perform' : 'group') : 'side');
  }
  if (act === 'hint' && !timed()) {
    hint=hint === id ? '' : id;
    if (hint && !attempt.hints.includes(id) && !attempt.done[id]) commit({hints:[...attempt.hints,id]});
    renderTray();
    app.querySelector('[data-act="hint"][data-id="'+id+'"]')?.focus({preventScroll:true});
  }
  if (act === 'perform') perform(id);
  if (act === 'backlog' || act === 'findings') historyDialog(act);
  if (act === 'ideas') {
    renderIdeas(app.querySelector('#ideas').hidden);
    app.querySelector('#ideas button')?.focus();
  }
  if (act === 'suggest') {
    const options = chosen.suggestions.filter(s => !timed() || !s.coach);
    const option = options[Number(id)];
    if (!option) return;
    const input=app.querySelector('#utterance');
    draft=option[prefs.language] || option.id;
    input.value=draft;
    renderIdeas(false);
    input.focus();
    suggested = {text:draft,intent:option.intent};
  }
  if (act === 'mic') {
    if (!user || !canRecordVoice()) {
      inputAssist = !user ? L('Masuk di Pengaturan untuk menggunakan mikrofon. Ketik atau gunakan frasa untuk melanjutkan.','Sign in from Settings to use the mic. You can type or use a phrase now.')
        : L('Browser ini tidak dapat merekam. Anda tetap dapat mengetik.','This browser cannot record. You can still type.');
      draftStatus();
    } else if (voiceState === 'recording') recorder.stop();
    else if (voiceState === 'transcribing' || voiceState === 'requesting') recorder.cancel();
    else if (!talkBusy) void recorder.start();
  }
  if (act === 'finish' || act === 'report') finishDialog(act === 'report');
  if (act === 'filter') {filter=id; render(false); app.querySelector(`[data-act="filter"][data-id="${id}"]`)?.focus();}
  if (act === 'drill') {
    const targets=retryTarget(assessAttempt(chosen,attempt),id);
    if (targets.length) start('drill',targets);
  }
  if (act === 'replay') brief(chosen,true);
  if (act === 'next-case') brief(chosen);
  if (act === 'ai-debrief') void requestDebrief();
  if (act === 'note') showDialog(L('Untukmu','For you'),`<p>${L('Semangat, sayang. Kalau ada yang kelewat, besok kita coba lagi. Aku bangga kamu terus latihan.','You’ve got this, love. We can try the missed bits tomorrow. I’m proud of you for keeping at it.')}</p>`);

  if (act === 'tutor') tutorDialog();
  if (act === 'coach-topic') void tutorTurn(button.textContent.trim(),id);
  if (act === 'coach-example') void tutorTurn(button.textContent.trim(),id,'example');
  if (act === 'change-email') {email=''; authText=''; refreshAccount();}
  if (act === 'signout') {
    try {await signOut(); closeDialog();}
    catch {showDialog(L('Belum bisa keluar','Could not sign out'),`<p>${L('Periksa koneksi lalu coba lagi.','Please check your connection and retry.')}</p>`);}
  }
});
document.addEventListener('input',event => {
  if (event.target.id === 'utterance') draft=event.target.value;
});
document.addEventListener('change',event => {
  const input=event.target;
  if (input.id === 'language' && ui[input.value]) {
    prefs.language=input.value; applyPrefs(); render(false); settings();
  }
  if (input.name === 'model' && models.some(model => model.id === input.value)) {prefs.model=input.value; applyPrefs();}
  if (['sound','reduce','autoDebrief'].includes(input.id)) {prefs[input.id]=input.checked; applyPrefs(); if (input.id === 'sound') playCue('select');}
});
document.addEventListener('submit',async event => {
  if (event.target.id === 'coach-form') {
    event.preventDefault();
    const text=event.target.elements.question.value.trim();
    if (!text || tutorBusy) return;
    event.target.reset();
    void tutorTurn(text);
  }
  if (event.target.id === 'end-station') {
    event.preventDefault();
    if (scene !== 'game') return;
    if (timed() && remaining() <= 0) return end('timeout');
    const isReport=event.target.dataset.reportOnly === 'true';
    if (attempt.mode === 'competition') commit({report:event.target.elements.report.value.trim()});
    closeDialog();
    if (!isReport) end('submitted');
  }
  if (event.target.id === 'chat') {
    event.preventDefault();
    if (scene !== 'game' || talkBusy || ['requesting','recording','transcribing'].includes(voiceState)) return;
    const text=event.target.elements.utterance.value.trim();
    if (!text) return;
    if (text.length > maxPatientText) { await ask(text); return; }
    const intent = suggested?.text === text ? suggested.intent : undefined;
    event.target.reset(); draft=''; suggested=undefined;
    await ask(text,intent);
  }
  if (event.target.id === 'auth') {
    event.preventDefault();
    const value=event.target.elements.value.value.trim();
    const submit=event.target.querySelector('button.gold');
    if (submit.disabled) return;
    submit.disabled=true;
    try {
      if (email) {await verifyCode(email,value); email=''; authText=''; closeDialog(); return;}
      await signIn(value);
      email=value; authText=L('Periksa kotak masuk Anda.','Check your inbox for the code.');
    } catch {
      authText=L('Belum berhasil. Periksa email atau kode dan coba lagi.','Check the email address or code and try again.');
    }
    if (submit.isConnected) refreshAccount();
  }
});
document.addEventListener('keydown',event => {
  if (scene !== 'game' || event.key !== 'Escape' || overlay.querySelector('dialog[open]')) return;
  if (app.querySelector('#ideas')?.hidden === false) {
    renderIdeas(false);
    app.querySelector('[data-act="ideas"]')?.focus();
    return;
  }
  if (panel === 'tray') {
    setPanel('');
    renderTray();
    app.querySelector('.stage-control [data-act="tray"]')?.focus();
  }
});
setupCloud(next => {
  if (user?.id === next?.id) return;
  stopInput();
  closeDialog();
  debriefs.clear();
  user=next;
  queue.clear();
  scene='home';
  attempt=null;
  cloudStatus='';
  attempts=loadLocal(user?.id);
  sweep();
  render();
  if (user) void pull(user.id);
});
window.addEventListener('online',() => { if (user) void pull(user.id); });
window.addEventListener('offline',() => {cloudStatus=''; saveStatus();});
window.addEventListener('pagehide',() => recorder.cancel());
setInterval(tick,250);
setInterval(sweep,1000);
setInterval(() => void flush(),12000);
applyPrefs();
sweep();
render(false);
