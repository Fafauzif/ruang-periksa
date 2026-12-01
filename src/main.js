import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import './styles.css';
import { cases, caseById } from './cases.js';
import { encounterById, pickEncounter } from './variants.js';
import { assessAttempt, recordStationAction, recordConversationActions, actionRequirements, stationDuration, retryTarget, RUBRIC_VERSION } from './assessment.js';
import { renderProcedureWorkbench, bindProcedureWorkbench, focusProcedureWorkbench, procedureDialogueChoices, resolveProcedureDialogue, procedurePatientOverride, procedureElapsed } from './procedures.js';
import './procedures.css';
import { coachLocally, askCoach, coachPrompts, buildDebrief, coachCriteria, debriefOptions, validDebriefSelection } from './coaching.js';
import './station.css';
import './desk.css';
import { renderDesk, bindDesk } from './desk.js';
import './surfaces.css';
import './study.css';
import './widgets/widgets.css';
import { renderExamWidget, bindExamWidget, focusExamWidget } from './widgets/index.js';
import { createCircuit, normalizeCircuit, circuitRemaining, pauseCircuitReading, resumeCircuitReading, enterCircuitStation, completeCircuitStation, nextCircuitStation, abandonCircuit, circuitReport } from './circuit.js';
import { deckById, cardById, deckForCard, startDrill, answerDrill, drillResults, pauseDrill, resumeDrill } from './drills.js';
import { answerSchedule, loadStudy, saveStudy, readiness } from './study-loop.js';
import { clock, renderCircuitSetup, renderCircuitPhase, renderCircuitAbandon, renderCircuitReport, renderDecks, renderDrill, renderReadiness, renderLabPicker, labTitles } from './study-views.js';
import { renderPicker, renderPickerResults, renderTicket, renderLogbook, renderSettings, renderDebrief, stationObjective } from './surfaces.js';
import { recordedFindings, cranialPlate, artImage, updateArt, roomArtFor, patientArtFor, stationDepartment, renderStationProgress, patientRoute } from './station-view.js';
import { models, maxPatientText, patientLanguage, resolveLocal, sendPatient, nextSuggestions } from './patient.js';
import { createVoiceRecorder, canRecordVoice, maxRecordingMs } from './voice.js';
import { setSound, playCue, animateLine, animateScene, setReducedMotion } from './effects.js';
import {
  loadLocal, saveLocal, loadDebriefSelection, saveDebriefSelection, mergeAttempts, isCloudConfigured, setupCloud,
  getCloudAttempts, putCloudAttempt, signIn, signOut, getAccessToken,
} from './storage.js';

const app = document.querySelector('#app');
const overlay = document.querySelector('#overlay');

const ui = {
  id: { clinic:'Ruang Periksa', start:'Buka berkas pasien', book:'Buku jaga', settings:'Pengaturan', resume:'Lanjutkan', exam:'Simulasi OSCE', practice:'Latihan', drill:'Latihan ulang', chief:'Keluhan utama', task:'Tugas stasiun', tray:'Periksa', back:'Kembali', log:'Riwayat dialog', ask:'Tulis pertanyaan untuk pasien…', send:'Kirim', finish:'Akhiri stasiun', ideas:'Ide pertanyaan', phrases:'Frasa', findings:'Temuan', ready:'Pasien menunggu pertanyaan Anda.', bedside:'Ruang pemeriksaan', saved:'Tersimpan di perangkat', synced:'Tersinkron', saving:'Menyinkronkan…', noTime:'Tanpa batas waktu', report:'Checklist latihan' },
  en: { clinic:'Ruang Periksa', start:'Open patient files', book:'Shift journal', settings:'Settings', resume:'Continue', exam:'OSCE simulation', practice:'Practice', drill:'Retry practice', chief:'Chief complaint', task:'Station task', tray:'Examine', back:'Back', log:'Dialogue history', ask:'Ask the patient a question…', send:'Send', finish:'End station', ideas:'Question ideas', phrases:'Phrases', findings:'Findings', ready:'The patient is waiting for your question.', bedside:'Examination room', saved:'Saved on this device', synced:'Synced', saving:'Syncing…', noTime:'Untimed', report:'Practice checklist' },
};
const escape = (value = '') => String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icons = import.meta.glob(['/node_modules/lucide-static/icons/{door-open,book-open,settings,arrow-right,arrow-left,clipboard,clock,mic,send,stethoscope,ear,history,chevron-right,chevron-down,x,check,folder-open,pause,volume-2,cloud,flask-conical,notebook-pen,repeat-2,headphones,scan-eye,square,circle-help,lock-keyhole,package,bandage,file-text,heart-pulse,baby,archive,minus,folder,panel-top,timer,loader-circle,mic-off,triangle-alert,folder-closed,heart,box,play,route,search,chevrons-up-down,bookmark,star,circle}.svg'], {eager:true,query:'?raw',import:'default'});
function icon(name) {
  return (icons[`/node_modules/lucide-static/icons/${name}.svg`] || '').replace('<svg','<svg aria-hidden="true" focusable="false"');
}
let prefs = { language:'id', model:'deepseek/deepseek-v4.1-flash-1017', sound:false, reduce:false, autoDebrief:false, ...readPrefs() };
let user = null;
let attempts = loadLocal();
let study = loadStudy();
study.circuit = normalizeCircuit(study.circuit);
let flashRun;
let labDispose;
let attempt;
let scene = 'home';
let chosen = cases[0];
let panel = '';
let section = '';
let hint = '';
let arm = '';
let filter = 'all';
let journalFilter = 'all';
let picker = {track:'neuro', filter:'all', query:''};
let abandonRequest;
let examTrack = 'neuro';
let dossierTab = 'findings';
let reportDraft = '';
let voiceStarted = 0;
let dialogReturn;
let coachAbort;
let tutorBusy = false;
let tutorTurns = [];
const debriefs = new Map();
const debriefPending = new Map();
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
let authEmail = '';
let authText = '';
const queue = new Map();
const labels = () => ui[prefs.language] || ui.id;
const L = (id,en) => prefs.language === 'en' ? en : id;
const field = (obj,key) => prefs.language === 'en' ? obj?.[key+'En'] || obj?.[key] : obj?.[key];
const modeName = mode => mode === 'competition' ? L('Simulasi lomba','Competition simulation') : labels()[mode] || labels().practice;
const stationId = () => chosen.stationId || chosen.id;
const timed = () => Boolean(attempt && stationDuration(attempt.mode));
const all = data => data.groups.flatMap(g => g.actions);
const recordCase = item => encounterById.get(item.caseId || 'cranial') || caseById.get(item.stationId) || caseById.get('cranial');
const displayDate = t => new Date(t).toLocaleString(prefs.language === 'en' ? 'en-GB' : 'id-ID', {dateStyle:'medium',timeStyle:'short'});
const viewUI = {L,field,labels,btn,icon,escape,modeName,displayDate};
const dossierTabs = () => [
  ['findings',labels().findings],
  ['history',L('Riwayat','History')],
  ['checklist',chosen.kind === 'procedure' ? L('Tugas','Task') : 'Checklist'],
];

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
  return renderDesk(viewUI,{active:attempts.find(row => !row.endedAt),last:attempts[0]});
}
function showDialog(title,content,style='') {
  labDispose?.();
  labDispose = undefined;
  const previous = overlay.querySelector('dialog[open]');
  if (previous?.classList.contains('drill-dialog') && !style.split(' ').includes('drill-dialog')) {
    flashRun = pauseDrill(flashRun);
  }
  if (previous && !style.split(' ').includes('circuit-dialog')) pauseDoorBrief(previous);
  if (!previous) dialogReturn = document.activeElement;
  overlay.innerHTML = `<dialog class="dialog ${style}" aria-labelledby="dialog-title">
     <div class="dialog-head"><h2 id="dialog-title" tabindex="-1" autofocus>${escape(title)}</h2><button class="icon-control" data-act="close" aria-label="${L('Tutup','Close')}">${icon('x')}</button></div>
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
  dialog.querySelector('#dialog-title').focus({preventScroll:true});
  animateScene(dialog,'tray');
}
function closeDialog() {
  const dialog = overlay.querySelector('dialog');
  if (!dialog) return;
  pauseDoorBrief(dialog);
  if (dialog.classList.contains('drill-dialog')) flashRun = pauseDrill(flashRun);
  labDispose?.();
  labDispose = undefined;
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
const pickerData = () => ({cases,attempts,recordCase,...picker});
function files() {
  showDialog(L('Berkas pasien','Patient files'),renderPicker(viewUI,pickerData()),'case-dialog picker-dialog');
}
function refreshPicker() {
  const results=overlay.querySelector('#picker-results');
  if (!results) return;
  results.innerHTML=renderPickerResults(viewUI,pickerData());
  for (const control of overlay.querySelectorAll('[data-act="picker-track"],[data-act="picker-filter"]')) {
    const current=control.dataset.act === 'picker-track' ? picker.track : picker.filter;
    control.setAttribute('aria-pressed',String(control.dataset.id === current));
  }
}
function changePicker(control, id) {
  if (control === 'picker-track' && ['neuro','obgyn','procedures'].includes(id)) {
    picker.track=id;
    if (id !== 'procedures') examTrack=id;
    if (picker.filter === 'osce' && id === 'procedures' || picker.filter === 'procedure' && id !== 'procedures') picker.filter='all';
  } else if (control === 'picker-filter' && ['all','unpractised','osce','procedure'].includes(id)) {
    picker.filter=id;
    if (id === 'procedure') picker.track='procedures';
    if (id === 'osce' && picker.track === 'procedures') picker.track=examTrack;
  }
  refreshPicker();
}
function brief(entry, replay = false) {
  const encounter = replay ? entry : pickEncounter(entry.stationId || entry.id, attempts) || entry;
  showDialog(field(encounter,'title'),renderTicket(viewUI,encounter),'case-dialog ticket-dialog');
}
function game() {
  const procedure = chosen.kind === 'procedure';
  const plate = cranialPlate(stationId(),attempt.reaction);
  const sprite = patientArtFor(chosen,attempt);
  const widget = renderExamWidget(chosen,attempt,prefs.language);
  const benchOpen = Boolean(attempt.view?.examBench);
  const circuit = currentCircuit();
  const circuitExam = circuit?.phase === 'exam' && attempt.circuitId === circuit.id;
  const hasTimer = timed();
  const runLabel = circuit && attempt.circuitId === circuit.id ? `${L('Sirkuit','Circuit')} · ${circuit.index+1}/${circuit.steps.length}` : modeName(attempt.mode);
  return `<main id="game" class="station ${procedure ? 'lab' : ''}" tabindex="-1">
    <header class="station-hud">
      ${btn(L('Ruang jaga','Nurses’ desk'),'home','arrow-left','class="quiet"')}
      <div class="station-title">
        <h1>${escape(field(chosen,'title'))}</h1>
        <div><span>${escape(runLabel)}${hasTimer ? '' : ' · ' + labels().noTime}</span><span class="save-status" id="save-status" role="status"></span>
          ${circuitExam ? btn(L('Hentikan sirkuit','Abandon circuit'),'circuit-abandon',null,'class="plain circuit-exit"') : ''}</div>
      </div>
      <div class="hud-end">
        ${hasTimer ? `<div class="timer" id="timer" role="timer" aria-label="${L('Sisa waktu','Time remaining')}">${icon('clock')}<span></span></div>` : ''}
        ${btn(labels().finish,'finish',null,'class="gold end-control"')}
        <button type="button" data-act="settings" class="icon-control hud-settings" aria-label="${labels().settings}">${icon('settings')}</button>
      </div>
    </header>
    <div id="station-progress-slot">${renderStationProgress(viewUI,{result:assessAttempt(chosen,attempt),timed:timed()})}</div>
    <div class="station-body">
      <div class="station-center">
        <div class="stage-frame">
          <div class="station-stage">
            <div class="view" aria-hidden="true">
              ${artImage(roomArtFor(chosen),'id="scene-art" fetchpriority="high"','exam-room')}
              ${sprite ? artImage(sprite,`id="patient-sprite" class="sprite ${chosen.id === 'motor-reflex' ? 'mira' : 'cast-sprite'}"`,patientArtFor(chosen)) : ''}
              ${procedure ? `<div class="lab-kit">${artImage('kit-'+stationId())}</div>` : ''}
            </div>
            <div class="stage-ident"><span>${escape(chosen.name)}</span><small>${escape(stationDepartment(L,chosen))}</small></div>
            <figure id="exam-plate" class="exam-plate" ${plate ? '' : 'hidden'}>
              ${artImage(plate || '', 'id="plate-art" decoding="async"')}
              <figcaption>${L('Ilustrasi pemeriksaan','Examination illustration')}</figcaption>
            </figure>
            <div id="observed" class="observed" role="status" hidden><strong>${labels().findings}</strong><span></span></div>
            <div class="stage-control">${procedure
              ? btn(L('Meja alat','Procedure bench'),'bench','archive','class="gold" aria-controls="procedure-workbench"')
              : btn(labels().tray,'tray','stethoscope','class="gold" aria-expanded="false" aria-controls="tray"')}${widget ? btn(L('Meja periksa','Exam workbench'),'exam-bench','archive',`class="quiet" aria-expanded="${benchOpen}" aria-controls="exam-workbench"`) : ''}</div>
          </div>
          ${procedure ? '' : `<aside id="tray" class="tray paper" aria-label="${labels().tray}" hidden></aside>`}
        </div>
        <section class="dialogue paper" aria-label="${L('Percakapan','Conversation')}">
          <div class="dialogue-top"><strong id="speaker">${escape(chosen.name)}</strong>${patientRoute(viewUI,attempt.patientSource)}</div>
          <p id="patient-line" tabindex="-1" aria-live="polite" aria-atomic="true"></p>
          <form id="chat">
            ${btn(timed() ? labels().phrases : labels().ideas,'ideas','circle-help','type="button" class="chat-ideas paper-control" aria-controls="ideas" aria-expanded="false"')}
            <label class="sr-only" for="utterance">${L('Pertanyaan untuk pasien','Question for patient')}</label>
            <input id="utterance" name="utterance" maxlength="${maxPatientText}" placeholder="${labels().ask}" autocomplete="off">
            <span class="mic-wrap"><button type="button" id="mic" class="icon-control" data-act="mic" aria-label="${L('Rekam pertanyaan','Record question')}" aria-describedby="mic-description">${icon('mic')}</button></span>
            <button class="gold send" aria-label="${labels().send}">${icon('send')} <span>${labels().send}</span></button>
          </form>
          <span id="mic-description" class="sr-only"></span>
          <div class="mic-readout" aria-hidden="true" hidden><span>${L('Merekam','Recording')}</span><progress max="${maxRecordingMs}" value="0"></progress><output class="numerals"></output></div>
          <div id="ideas" role="group" aria-label="${labels().ideas}" hidden></div><p class="input-status" id="input-status" role="status"></p>
        </section>
        ${widget ? `<section id="exam-workbench" class="station-workbench" ${benchOpen ? '' : 'hidden'} aria-label="${L('Meja periksa','Exam workbench')}" tabindex="-1"></section>` : ''}
      </div>
      ${procedure ? '<div id="procedure-workbench" class="station-workbench"></div>' : ''}
      <aside id="dossier" class="station-side" aria-label="${L('Berkas klinis','Clinical dossier')}">
        <div class="dossier paper">
          <h2>${L('Berkas klinis','Clinical dossier')}</h2>
          <details class="station-task"><summary>${labels().task}${icon('chevron-down')}</summary><p>${escape(stationObjective(L,chosen))}</p></details>
          <div role="tablist" class="dossier-tabs" aria-label="${L('Isi berkas','Dossier sections')}">
            ${dossierTabs().map(([id,label]) => `<button type="button" role="tab" class="dossier-tab" id="tab-${id}" data-act="dossier-tab" data-id="${id}" aria-controls="dossier-${id}">${label}${id === 'findings' ? ' <span class="dossier-count"></span>' : ''}</button>`).join('')}
          </div>
          <div id="dossier-findings" class="dossier-panel" role="tabpanel" aria-labelledby="tab-findings" tabindex="0"></div>
          <div id="dossier-history" class="dossier-panel" role="tabpanel" aria-labelledby="tab-history" tabindex="0"></div>
          <div id="dossier-checklist" class="dossier-panel" role="tabpanel" aria-labelledby="tab-checklist" tabindex="0">
            ${procedure ? `<p>${L('Ikuti tahapan latihan dan siapkan peralatan di meja alat.','Follow the rehearsal steps and prepare equipment at the procedure bench.')}</p>` :
              `${btn(L('Tampilkan checklist','Show checklist'),'checklist','clipboard','class="clipboard-toggle paper-control" aria-controls="station-checklist"')}<div id="station-checklist"></div>`}
            <div class="dossier-links">
              ${procedure ? btn(L('Buka meja alat','Open procedure bench'),'bench','archive','class="paper-control"') : ''}
              ${attempt.mode === 'competition' ? btn(L('Laporan temuan','Findings report'),'report','clipboard','class="paper-control" aria-controls="dossier-report" aria-expanded="false"') : ''}
              ${!timed() ? btn(L('Tanya pembimbing','Ask the tutor'),'tutor','circle-help','class="paper-control" aria-controls="dossier-tutor" aria-expanded="false"') : ''}
            </div>
            ${attempt.mode === 'competition' ? `<form id="dossier-report" class="dossier-report" hidden>
              <label class="report-label" for="dossier-report-field">${L('Laporan temuan','Findings report')}</label>
              <textarea class="report-field" id="dossier-report-field" name="report" rows="4" maxlength="1800">${escape(reportDraft)}</textarea>
              <button class="paper-control">${L('Simpan laporan','Save report')}</button><p id="dossier-report-status" role="status"></p>
            </form>` : ''}
            ${!timed() ? '<section id="dossier-tutor" hidden></section>' : ''}
          </div>
        </div>
      </aside>
    </div>
  </main>`;
}
function renderChecklist(result = assessAttempt(chosen,attempt)) {
  const el = app.querySelector('#station-checklist');
  if (!el) return;
  const control = app.querySelector('[data-act="checklist"]');
  const visible = Boolean(attempt.checklistVisible);
  control.setAttribute('aria-expanded',String(visible));
  control.querySelector('span').textContent = visible ? L('Sembunyikan checklist','Hide checklist') : L('Tampilkan checklist','Show checklist');
  if (!visible) {
    el.innerHTML = `<p class="clipboard-note">${timed() ? L('Membuka checklist akan dicatat di hasil.','Opening the checklist will be noted in your results.')
      : L('Tampilkan checklist untuk melihat progres tindakan.','Show the checklist to view your progress.')}</p>`;
    return;
  }
  const open = new Set([...el.querySelectorAll('details[open]')].map(item => item.dataset.group));
  el.innerHTML = result.groups.map(group => `<details ${open.has(group.id) ? 'open' : ''} data-group="${escape(group.id)}">
    <summary><span>${escape(field(group,'title'))}</span><small>${group.rows.filter(row => !row.optional && row.status === 'done').length}/${group.rows.filter(row => !row.optional).length}</small>${icon('chevron-down')}</summary>
    <ul>${group.rows.map(row => `<li>${icon(row.status === 'done' ? 'check' : row.status === 'partial' ? 'clock' : 'square')}<span>${escape(field(row,'label'))}</span></li>`).join('')}</ul>
  </details>`).join('');
}
function updateDossierList(panelId,html) {
  const element=app.querySelector('#'+panelId);
  if (element.dataset.rendered === html) return;
  const nearEnd=element.scrollHeight-element.scrollTop-element.clientHeight<28;
  const wasRendered=Boolean(element.dataset.rendered);
  element.dataset.rendered=html;
  element.innerHTML=html;
  if (nearEnd && !element.hidden) {
    const animated=wasRendered && !prefs.reduce && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollTo({top:element.scrollHeight,behavior:animated ? 'smooth' : 'instant'});
  }
}
function renderDossier() {
  if (!app.querySelector('#dossier')) return;
  const result=assessAttempt(chosen,attempt);
  const findings=recordedFindings(chosen,attempt,result,field);
  const empty=text => `<p class="dossier-empty">${icon('file-text')}<span>${text}</span></p>`;
  const count=findings.reduce((sum,item) => sum+(item.sides ? Object.values(item.sides).filter(Boolean).length : 1),0);
  app.querySelector('.dossier-count').textContent=`(${count})`;
  for (const [id] of dossierTabs()) {
    const tab=app.querySelector('#tab-'+id);
    tab.setAttribute('aria-selected',String(dossierTab===id));
    tab.tabIndex=dossierTab===id ? 0 : -1;
    app.querySelector('#dossier-'+id).hidden=dossierTab!==id;
  }
  updateDossierList('dossier-findings',findings.length ? `<ol class="dossier-list">${findings.map(item => `<li>
    <strong>${escape(item.title)}</strong>
    ${item.sides ? `<dl class="finding-pair">${[['left',L('Kiri','Left')],['right',L('Kanan','Right')]].map(([side,label]) =>
      `<div><dt>${label}</dt><dd ${item.sides[side] ? '' : 'class="untested"'}>${escape(item.sides[side] || L('Belum diperiksa','Not examined'))}</dd></div>`).join('')}</dl>`
      : `<p>${escape(item.text)}</p>`}
  </li>`).join('')}</ol>` : empty(chosen.kind === 'procedure'
    ? L('Temuan akan muncul setelah Anda menyelesaikan langkah di meja alat.','Findings will appear after you complete a step at the procedure bench.')
    : L('Belum ada temuan. Pilih Periksa untuk mulai memeriksa pasien.','No findings yet. Choose Examine to begin the examination.')));
  const history=attempt.transcript || [];
  updateDossierList('dossier-history',history.length ? `<ol class="dossier-list">${history.map(turn => {
    const speaker=turn.speaker===chosen.name ? chosen.name : L('Anda','You');
    return `<li class="${speaker===chosen.name ? 'turn-patient' : 'turn-clinician'}"><strong>${escape(speaker)}</strong><p>${escape(turn.text)}</p></li>`;
  }).join('')}</ol>` : empty(L('Pertanyaan dan jawaban pasien akan tercatat di sini.','Your questions and the patient’s replies will appear here.')));
  renderChecklist(result);
  app.querySelector('#station-progress-slot').innerHTML=renderStationProgress(viewUI,{result,timed:timed()});
}
function selectDossierTab(id,moveFocus = false) {
  if (!dossierTabs().some(([key]) => key===id)) return;
  dossierTab=id;
  commit({view:{...attempt.view,dossierTab}});
  renderDossier();
  if (id==='history') {
    const history=app.querySelector('#dossier-history');
    history.scrollTop=history.scrollHeight;
  }
  if (moveFocus) app.querySelector('#tab-'+id)?.focus({preventScroll:true});
}
function renderWorkbench() {
  const el = document.querySelector('#procedure-workbench');
  if (!el) return;
  const previousMood=el.querySelector('[data-mentor-mood]')?.dataset.mentorMood;
  el.innerHTML=renderProcedureWorkbench(chosen,attempt,prefs.language,icon);
  const mentor=el.querySelector('[data-mentor-mood]');
  if (previousMood && mentor?.dataset.mentorMood !== previousMood) animateScene(mentor?.querySelector('.wb-mentor-portrait'),'pose');
  bindProcedureWorkbench(el, chosen, attempt, prefs.language, ({workbench,actionId,patientLine,focus}) => {
    if (scene !== 'game' || attempt.endedAt) return;
    if (actionId) perform(actionId,{workbench,patientLine});
    else {
      const speech = patientLine ? {speaker:chosen.name,text:patientLine} : null;
      commit({workbench,...(speech ? {lastSpeech:speech,reaction:{pose:'speak'},
        transcript:[...attempt.transcript.slice(-119),speech]} : {})});
      if (speech) {updateStage();renderDossier();}
    }
    renderWorkbench();
    focusProcedureWorkbench(el,focus);
  });
}
function renderExamWorkbench() {
  const host = app.querySelector('#exam-workbench');
  if (!host || host.hidden) return;
  host.innerHTML = renderExamWidget(chosen,attempt,prefs.language);
  bindExamWidget(host,chosen,attempt,prefs.language,({widget,actionId,focus}) => {
    if (scene !== 'game' || attempt.endedAt) return;
    if (actionId) perform(actionId,{widget});
    else commit({widget});
    renderExamWorkbench();
    focusExamWidget(host,focus);
  },{sound:prefs.sound});
}
function setExamBench(open) {
  const host = app.querySelector('#exam-workbench');
  if (!host) return;
  host.hidden = !open;
  app.querySelector('[data-act="exam-bench"]').setAttribute('aria-expanded',String(open));
  commit({view:{...attempt.view,examBench:open}});
  if (open) {
    renderExamWorkbench();
    host.focus({preventScroll:true});
    host.scrollIntoView({block:'start',behavior:'instant'});
  }
}
function available(group) {
  return group.actions.filter(row => attempt.mode !== 'drill' || attempt.target.includes(row.id));
}
function viewGroups() {
  return chosen.groups.filter(group => available(group).length);
}
function renderTray(focus = '') {
  const tray = app.querySelector('#tray');
  if (!tray) return;
  const open = panel === 'tray';
  const previousScroll = tray.querySelector('.tray-scroll')?.scrollTop || 0;
  const previousFocus = tray.contains(document.activeElement) ? document.activeElement.dataset : null;
  const sameView = tray.dataset.view === section+'|'+arm;
  tray.hidden = !open;
  app.querySelector('.stage-control [data-act="tray"]').setAttribute('aria-expanded',String(open));
  if (!open) return;
  tray.dataset.view = section+'|'+arm;
  const result = assessAttempt(chosen,attempt);
  const credited = new Set(scoringCriteria(result).flatMap(item => item.credited));
  const rows = viewGroups();
  const group = rows.find(row => row.id === section);
  const actions = group ? available(group) : [];
  const sides = actions.some(row => row.side);
  const list = actions.filter(row => !row.side || !arm || row.side === arm);
  const guided = !timed();
  const count = entries => {
    const core = entries.filter(row => !row.optional);
    return `<small class="tray-count"><span class="sr-only">${L('Terselesaikan','Completed')}</span>${core.filter(row => credited.has(row.id)).length}/${core.length}</small>`;
  };
  tray.innerHTML = `<div class="tray-head"><h2>${group ? escape(field(group,'title')) : labels().tray}</h2>
    ${group ? count(actions) : ''}<button type="button" class="icon-control" data-act="tray" aria-label="${L('Tutup alat','Close exam tools')}">${icon('x')}</button></div>
    <div class="tray-scroll">${group
      ? `${btn(L('Semua bagian','All sections'),'group','arrow-left','class="plain" data-id=""')}
        ${sides ? `<div class="side-filter" aria-label="${L('Sisi pasien','Patient side')}">
          ${[['',L('Keduanya','Both')],['left',L('Kiri pasien','Patient’s left')],['right',L('Kanan pasien','Patient’s right')]].map(([id,text]) => btn(text,'side',null,`data-id="${id}" aria-pressed="${arm === id}"`)).join('')}
        </div>` : ''}
        ${list.map(row => {
          const status=credited.has(row.id) ? 'done' : attempt.done[row.id] ? 'partial' : 'open';
          const description=status==='done' ? L('Selesai','Complete') : status==='partial' ? L('Belum selesai','Incomplete') : L('Belum diperiksa','Not examined');
          return `<div class="action-row">
           <button type="button" class="action-main" data-act="perform" data-id="${row.id}" data-status="${status}" ${attempt.reaction?.action === row.id ? 'aria-current="true"' : ''}>
              ${icon(status==='done' ? 'check' : status==='partial' ? 'clock' : 'chevron-right')}<span>${escape(field(row,'label'))}<span class="sr-only">, ${description}</span></span>
           </button>
           ${guided ? `<button type="button" class="icon-control" data-act="hint" data-id="${row.id}" aria-label="${L('Lihat contoh','Show example')}: ${escape(field(row,'label'))}" aria-expanded="${hint === row.id}">${icon('book-open')}</button>` : ''}
           ${hint === row.id ? `<p class="hint">${escape(field(row,'practice') || field(row,'why'))}</p>` : ''}
        </div>`;
        }).join('')}`
      : rows.map(row => `<button type="button" class="tray-group" data-act="group" data-id="${row.id}"><span>${escape(field(row,'title'))}</span>${count(available(row))}${icon('chevron-right')}</button>`).join('')}</div>`;
  const scroll=tray.querySelector('.tray-scroll');
  if (sameView) scroll.scrollTop=previousScroll;
  if (focus) {
    const target = [...tray.querySelectorAll('button')].find(node => node.dataset.act === focus && (focus !== 'side' || node.dataset.id === arm));
    target?.focus({preventScroll:true});
  } else if (previousFocus && sameView) {
    [...tray.querySelectorAll('button')].find(node => node.dataset.act === previousFocus.act && node.dataset.id === previousFocus.id)?.focus({preventScroll:true});
  }
}
function setPanel(value) {
  panel = value;
  if (attempt && scene === 'game') commit({view:{...attempt.view,panel,section,arm}});
}
function updateStage(animate = true) {
  if (!app.querySelector('#scene-art')) return;
  if (updateArt(app.querySelector('#scene-art'),roomArtFor(chosen),'exam-room') && animate) animateScene(app.querySelector('#scene-art'),'pose');
  const sprite=app.querySelector('#patient-sprite');
  if (sprite && updateArt(sprite,patientArtFor(chosen,attempt),patientArtFor(chosen)) && animate) animateScene(sprite,'pose');
  const illustration=cranialPlate(stationId(),attempt.reaction);
  const figure=app.querySelector('#exam-plate');
  const plate=figure.querySelector('img');
  const changed=updateArt(plate,illustration);
  figure.hidden=!illustration || plate.dataset.failed === 'true';
  if (illustration && changed && animate) animateScene(figure,'tray');
  const line=app.querySelector('#patient-line');
  const reaction=attempt.reaction;
  const legacy=reaction && !reaction.action && reaction.speaker===chosen.name;
  const message=attempt.lastSpeech?.text || (legacy && reaction.text) || field(chosen,'opening') || labels().ready;
  if (!talkBusy && (line.dataset.line!==message || line.classList.contains('patient-thinking'))) {
    line.dataset.line=message;
    line.classList.remove('patient-thinking');
    if (animate) animateLine(line,message);
    else line.textContent=message;
  }
  const observed=app.querySelector('#observed');
  const finding=reaction?.observation || '';
  const findingText=observed.querySelector('span');
  if (findingText.textContent!==finding) findingText.textContent=finding;
  observed.hidden=!finding;
}
function saveStatus() {
  const element=app.querySelector('#save-status');
  if (!element) return;
  const warning=!localOK || ['syncError','offline'].includes(cloudStatus);
  const text=!localOK ? L('Progres gagal disimpan di perangkat','Could not save on this device')
    : cloudStatus==='syncError' ? L('Sinkronisasi tertunda. Progres disimpan di perangkat.','Sync paused. Progress is saved on this device.')
    : cloudStatus==='offline' ? L('Luring, progres disimpan di perangkat','Offline, progress saved on this device')
    : cloudStatus==='saving' ? labels().saving
    : cloudStatus==='synced' ? labels().synced : '';
  if (element.textContent!==text) element.textContent=text;
  element.dataset.warning=String(warning);
}
function render(forceFocus = true) {
  app.innerHTML = scene === 'game' ? game() : scene === 'review' ? review() : home();
  if (scene === 'game') {
    renderTray();
    renderDossier();
    renderWorkbench();
    renderExamWorkbench();
    updateStage(false);
    const input = document.querySelector('#utterance');
    if (input) input.value = draft;
    renderIdeas(false);
    voiceUI();
    tick();
    saveStatus();
  }
  if (scene === 'home') bindDesk(app.querySelector('.desk'));
  if (forceFocus) document.querySelector('#game')?.focus({preventScroll:true});
}
function currentCircuit() {
  return study.circuit;
}
function updateStudy(changes) {
  study = {...study,...changes};
  saveStudy(study,user?.id);
}
function pauseDoorBrief(dialog) {
  if (!dialog.querySelector('#circuit-clock')) return;
  const current = currentCircuit();
  const paused = pauseCircuitReading(current);
  if (paused !== current) updateStudy({circuit:paused});
}
function restoreCircuit() {
  const circuit = currentCircuit();
  if (circuit && circuit.phase !== 'finished' && circuit.readingPausedAt == null) openCircuit();
}
function circuitDialog(heading, content) {
  showDialog(heading,content,'study-dialog circuit-dialog');
}
function newCircuit(track, count) {
  const existing = currentCircuit();
  if (existing && existing.phase !== 'finished') return openCircuit();
  const circuit = createCircuit({track,count,chartFor:id => pickEncounter(id,attempts) || caseById.get(id)});
  if (!circuit) return;
  updateStudy({circuit});
  openCircuit();
}
function openCircuit() {
  let circuit = currentCircuit();
  if (!circuit) return showCircuitSetup();
  if (circuit.phase === 'finished') return circuitDialog(L('Hasil sirkuit OSCE','OSCE circuit results'),
    renderCircuitReport(viewUI,circuitReport(circuit,attempts,id => encounterById.get(id))));
  const chart = encounterById.get(circuit.steps[circuit.index].caseId);
  if (!chart) {
    updateStudy({circuit:null});
    return openCircuit();
  }
  if (circuit.phase === 'exam') return loadCircuitAttempt(true);
  if (circuit.phase === 'reading') {
    const now = Date.now();
    const active = resumeCircuitReading(circuitRemaining(circuit,now) <= 0 ? pauseCircuitReading(circuit,now) : circuit,now);
    if (active !== circuit) updateStudy({circuit:active});
    circuit = active;
  }
  const heading = circuit.phase === 'reading' ? L('Instruksi di depan pintu','Door brief') : L('Jeda antarstasiun','Between stations');
  circuitDialog(heading,renderCircuitPhase(viewUI,circuit,chart,circuitRemaining(circuit)));
}
function showCircuitSetup() {
  circuitDialog(L('Sirkuit OSCE','OSCE circuit'),renderCircuitSetup(viewUI,{stationFor:id => caseById.get(id)}));
}
function askToAbandon(circuit) {
  if (!circuit || circuit.phase === 'finished') return;
  abandonRequest=circuit.id;
  showDialog(L('Hentikan sirkuit?','Abandon circuit?'),renderCircuitAbandon(viewUI,{exam:circuit.phase === 'exam'}),'study-dialog circuit-abandon-dialog');
}
function confirmCircuitAbandon() {
  const reset=abandonCircuit(currentCircuit(),attempts,abandonRequest);
  abandonRequest=undefined;
  if (!reset) return;
  if (reset.active) put(updatedResult(reset.active,'abandoned'));
  updateStudy({circuit:null});
  if (scene === 'game' && attempt?.id === reset.active?.id) {
    stopInput();
    scene='home';
    render(false);
  }
  showCircuitSetup();
}
function enterCircuit(show) {
  const circuit = currentCircuit();
  if (circuit?.phase !== 'reading' || circuit.readingPausedAt != null) return;
  updateStudy({circuit:enterCircuitStation(circuit)});
  loadCircuitAttempt(show);
  if (show && currentCircuit()?.phase === 'exam') playCue('bell');
}
function loadCircuitAttempt(show) {
  const circuit = currentCircuit();
  if (circuit?.phase !== 'exam') return;
  const step = circuit.steps[circuit.index];
  const chart = encounterById.get(step.caseId);
  if (!chart) {
    updateStudy({circuit:null});
    if (show) openCircuit();
    return;
  }
  let item = attempts.find(row => row.id === step.attemptId);
  if (!item) {
    item = makeAttempt(chart,'exam',[],{id:step.attemptId,startedAt:circuit.since,circuitId:circuit.id});
    put(item);
  }
  if (!item.endedAt && circuitRemaining(circuit) <= 0) {
    item = updatedResult(item,'timeout');
    put(item);
  }
  if (item.reason === 'abandoned') {
    updateStudy({circuit:null});
    if (show) showCircuitSetup();
    return;
  }
  if (item.endedAt) {
    if (scene === 'game' && attempt?.id === item.id) {
      stopInput();
      scene='home';
      render(false);
    }
    finishCircuitStep(item,show);
  } else if (show && (scene !== 'game' || attempt?.id !== item.id)) {
    openAttempt(item);
  }
}
function finishCircuitStep(item, show) {
  const previous = currentCircuit();
  if (!previous) return;
  const circuit = completeCircuitStation(previous,item);
  if (circuit === previous) return;
  updateStudy({circuit,circuitCount:study.circuitCount+Number(circuit.phase === 'finished')});
  if (show) {
    playCue('bell');
    openCircuit();
  } else if (scene === 'home' && !overlay.querySelector('dialog')) render(false);
}
function showFlashRun() {
  if (!flashRun) return;
  const now = Date.now();
  flashRun = resumeDrill(flashRun,now);
  const deck = deckById(flashRun.deckId);
  const expired = flashRun.index < flashRun.ids.length && now >= flashRun.deadline;
  const finished = flashRun.finished || flashRun.index >= flashRun.ids.length || expired;
  if (finished && !flashRun.finished) {
    flashRun = {...flashRun,finished:true,expired};
    const score=drillResults(flashRun);
    const prior=study.decks[deck.id];
    const previousBest=prior?.total === score.total ? prior.bestPoints ?? prior.points : 0;
    updateStudy({decks:{...study.decks,[deck.id]:{...score,bestPoints:Math.max(previousBest,score.points),at:now}}});
  }
  showDialog(finished ? L('Hasil latihan kilat','Flash drill results') : L(...deck.title),
    renderDrill(viewUI,flashRun,now),'study-dialog drill-dialog');
}
function openDeck(id, cardId) {
  const deck = deckById(id);
  if (!deck) return;
  flashRun = startDrill(deck,Date.now(),cardId);
  showFlashRun();
}
function flashAnswer(selected) {
  if (!flashRun) return;
  const next = answerDrill(flashRun,selected);
  if (next === flashRun) return;
  const id = next.ids[next.index];
  const correct = cardById(id).answer === selected;
  flashRun = next;
  updateStudy({cards:{...study.cards,[id]:answerSchedule(study.cards[id],correct)}});
  showFlashRun();
  const feedback = overlay.querySelector('.drill-feedback');
  feedback?.scrollIntoView({block:'nearest'});
  feedback?.querySelector('#drill-feedback-title')?.focus({preventScroll:true});
}
async function openLab(id,mode) {
  if (!Object.hasOwn(labTitles,id)) return;
  showDialog(L(...labTitles[id]),`<div id="clinical-lab" role="region" aria-label="${escape(L(...labTitles[id]))}"><p role="status">${L('Memuat lab…','Loading lab…')}</p></div>`,'clinical-lab-dialog');
  const host = overlay.querySelector('#clinical-lab');
  try {
    const {mountLab} = await import('./labs3d/index.js');
    if (host.isConnected) labDispose = mountLab(host,{id,locale:prefs.language,reduceMotion:prefs.reduce,heading:false,mode});
  } catch {
    if (host.isConnected) host.innerHTML = `<p role="status">${L('Lab gagal dimuat.','The lab could not load.')}</p>${btn(L('Coba lagi','Try again'),'lab-open','repeat-2',`class="paper-control" data-id="${id}"`)}`;
  }
}
function studyTick() {
  const circuit = currentCircuit();
  const now = Date.now();
  const circleClock = overlay.querySelector('dialog[open] #circuit-clock');
  if (circuit?.phase === 'reading' && circleClock && circuit.readingPausedAt == null) {
    const ms = circuitRemaining(circuit,now);
    if (ms <= 0) enterCircuit(true);
    else if (circleClock.textContent !== clock(ms)) circleClock.textContent = clock(ms);
  }
  if (circuit?.phase === 'exam') {
    const step = circuit.steps[circuit.index];
    const stored = attempts.find(item => item.id === step.attemptId);
    if (!stored || stored.endedAt || circuitRemaining(circuit,now) <= 0) {
      loadCircuitAttempt(scene === 'game' && attempt?.id === step.attemptId || Boolean(overlay.querySelector('.circuit-dialog')));
    }
  }
  if (flashRun && !flashRun.finished && flashRun.pausedMs === undefined) {
    const line = overlay.querySelector('#drill-clock');
    const ms = flashRun.deadline-now;
    if (ms <= 0 && line) showFlashRun();
    else if (line && line.textContent !== clock(ms)) line.textContent = clock(ms);
  }
}
function handleStudyAction(act,id,button) {
  const circuit = currentCircuit();
  switch (act) {
    case 'circuit': openCircuit(); break;
    case 'circuit-new':
      if (circuit?.phase === 'finished') showCircuitSetup();
      break;
    case 'circuit-abandon': askToAbandon(circuit); break;
    case 'circuit-abandon-confirm': confirmCircuitAbandon(); break;
    case 'circuit-abandon-back':
      abandonRequest=undefined;
      closeDialog();
      if (circuit?.phase !== 'exam' || scene !== 'game') openCircuit();
      break;
    case 'circuit-enter': enterCircuit(true); break;
    case 'circuit-next':
      if (circuit?.phase === 'between') {updateStudy({circuit:nextCircuitStation(circuit)}); openCircuit();}
      break;
    case 'drill-back':
    case 'flash-drills':
      flashRun = pauseDrill(flashRun);
      showDialog(L('Latihan kilat','Flash drills'),renderDecks(viewUI,study,flashRun && !flashRun.finished),'study-dialog deck-dialog');
      break;
    case 'deck': openDeck(id); break;
    case 'drill-card': openDeck(deckForCard(id)?.id,id); break;
    case 'drill-resume': showFlashRun(); break;
    case 'drill-answer': flashAnswer(Number(id)); break;
    case 'drill-next':
      if (flashRun && Object.hasOwn(flashRun.answers,flashRun.ids[flashRun.index])) {
        flashRun={...flashRun,index:flashRun.index+1};
        showFlashRun();
      }
      break;
    case 'labs': showDialog(L('Lab klinis 3D','3D clinical labs'),renderLabPicker(viewUI),'study-dialog lab-picker-dialog'); break;
    case 'lab-open': void openLab(id,button.closest('[data-lab-card]')?.querySelector('input:checked')?.value); break;
    case 'readiness': {
      const records = attempts.filter(item => item.reason !== 'abandoned' && (!item.circuitId || item.circuitId !== circuit?.id || circuit.phase === 'finished'));
      const stats = readiness({stations:cases,attempts:records,recordCase,assess:assessAttempt});
      showDialog(L('Kesiapan OSCE','OSCE readiness'),renderReadiness(viewUI,stats,study),'study-dialog');
      break;
    }
    case 'study-retry': {
      const item=attempts.find(row => row.id === id);
      if (!item?.endedAt) break;
      chosen=recordCase(item);
      const ids=retryTarget(assessAttempt(chosen,item),button.dataset.criterion);
      if (ids.length) start('drill',ids);
      break;
    }
    default: return false;
  }
  return true;
}

function journal() {
  const circuit = currentCircuit();
  const visible = attempts.filter(item => !item.endedAt || !item.circuitId || item.circuitId !== circuit?.id || circuit.phase === 'finished');
  showDialog(labels().book,renderLogbook(viewUI,{attempts:visible,recordCase,filter:journalFilter}),'case-dialog journal-dialog');
}
const debriefKey = () => attempt.id + ':' + prefs.language;
const scoringCriteria = result => result.groups.flatMap(group => group.rows);
function coachSummary(result) {
  const key=debriefKey();
  const fields=debriefFields(result);
  const saved=storedDebrief(fields);
  const note=saved || coachLocally(chosen,fields);
  const strength=note.strengths[0];
  const priority=note.priorities[0];
  return `<section class="coach-summary" aria-labelledby="coach-summary-title">
    <h2 id="coach-summary-title">${L('Ulasan latihan','Practice debrief')}</h2>
    ${strength ? `<p><strong>${L('Sudah dilakukan','What you did')}.</strong> ${escape(strength.label)}${strength.evidence ? ' · '+escape(strength.evidence) : ''}</p>` : ''}
    ${priority ? `<p><strong>${L('Latihan berikutnya','Next skill to practice')}.</strong> ${escape(priority.label)}${priority.detail ? ' · '+escape(priority.detail) : ''}</p>` : `<p>${L('Semua langkah inti tercatat. Coba kasus lain untuk mengulang keterampilan ini.','All core actions were recorded. Try another case to revisit these skills.')}</p>`}
    <div class="coach-controls">
      ${note.next ? btn(L('Latih bagian ini','Practice this skill'),'drill','repeat-2',`class="gold" data-id="${escape(note.next.id)}"`) : ''}
      ${btn(L('Tanya pembimbing','Ask the tutor'),'tutor','circle-help','class="paper-control"')}
      ${user && saved?.source !== 'ai' ? btn(debriefPending.has(key) ? L('Menyiapkan ulasan…','Preparing debrief…') : L('Ulas dengan AI','Review with AI'),'ai-debrief',null,`class="paper-control ${debriefPending.has(key) ? 'is-loading' : ''}" ${debriefPending.has(key) ? 'disabled' : ''}`) : ''}
      ${saved ? `<small role="status">${note.source === 'ai' ? L('Prioritas dipilih AI','Priority selected by AI') : L('AI sedang tidak tersedia. Ulasan dari panduan stasiun tetap tersedia.','AI is unavailable. You can still use the debrief from the station guide.')}</small>` : ''}
    </div>
  </section>`;
}
function review() {
  return renderDebrief(viewUI,{chosen,attempt,filter,coachSummary});
}
function debriefFields(result) {
  return {kind:'debrief',language:prefs.language,model:attempt.model || prefs.model,criteria:scoringCriteria(result)};
}
function storedDebrief(fields) {
  const selection=loadDebriefSelection(attempt,fields.language,user?.id);
  if (selection && validDebriefSelection(debriefOptions(coachCriteria(chosen,fields.criteria,fields.language)),selection)) {
    return buildDebrief(chosen,fields,selection,'ai');
  }
  return debriefs.get(debriefKey());
}
async function requestDebrief() {
  if (scene !== 'review' || !user) return;
  const key=debriefKey();
  const encounter=chosen;
  const item=attempt;
  const owner=user.id;
  const fields=debriefFields(assessAttempt(encounter,item));
  if (debriefPending.has(key) || storedDebrief(fields)?.source === 'ai') return;
  const controller=new AbortController();
  debriefPending.set(key,controller);
  render(false);
  try {
    const accessToken=await getAccessToken();
    if (controller.signal.aborted || user?.id !== owner) return;
    const note=await askCoach(encounter,{...fields,accessToken,signal:controller.signal});
    if (controller.signal.aborted || user?.id !== owner) return;
    debriefs.set(key,note);
    if (note.source === 'ai') {
      saveDebriefSelection(item,fields.language,owner,{strength:note.strengths[0]?.id ?? null,priority:note.priorities[0]?.id ?? null});
    }
  } catch {
    if (!controller.signal.aborted && user?.id === owner) debriefs.set(key,coachLocally(encounter,fields));
  } finally {
    if (debriefPending.get(key) === controller) debriefPending.delete(key);
    if (scene === 'review' && user?.id === owner && debriefKey() === key && !controller.signal.aborted) {
      const focusLost=document.activeElement === document.body;
      render(false);
      if (focusLost) app.querySelector('[data-act="tutor"]')?.focus({preventScroll:true});
    }
  }
}
function tutorContent() {
  return `<div class="coach-prompts">${coachPrompts(chosen,prefs.language).map(prompt => btn(prompt.label,'coach-topic',null,`class="paper-control" data-id="${escape(prompt.id)}"`)).join('')}</div>
    <div class="coach-turns" aria-live="polite" id="coach-turns"></div>
    <form id="coach-form" class="coach-form"><label class="sr-only" for="coach-question">${L('Pertanyaan untuk pembimbing','Question for the tutor')}</label>
      <input id="coach-question" name="question" placeholder="${L('Tanya tentang stasiun ini…','Ask about this station…')}" maxlength="420" required>
      <button class="gold">${labels().send}</button>
    </form><p class="input-status" id="coach-status" role="status"></p>`;
}
function tutorDialog() {
  if (scene === 'game') {
    if (timed()) return;
    const pane=app.querySelector('#dossier-tutor');
    pane.hidden=!pane.hidden;
    app.querySelector('[data-act="tutor"]').setAttribute('aria-expanded',String(!pane.hidden));
    if (!pane.hidden) {
      if (!pane.firstElementChild) {
        tutorTurns=[];
        pane.innerHTML=tutorContent();
      }
      pane.querySelector('#coach-question').focus();
    }
    return;
  }
  tutorTurns=[];
  showDialog(L('Tanya pembimbing','Ask the tutor'),tutorContent(),'tutor-dialog');
  overlay.querySelector('#coach-question')?.focus();
}
async function tutorTurn(text, topic, level) {
  const container=overlay.querySelector('.tutor-dialog[open]') || app.querySelector('#dossier-tutor:not([hidden])');
  if (!container || tutorBusy || (timed() && scene === 'game')) return;
  const turnArea=container.querySelector('#coach-turns');
  const prev=tutorTurns.at(-1)?.reply.topic;
  const controller=new AbortController();
  coachAbort=controller;
  tutorBusy=true;
  const send=container.querySelector('#coach-form button');
  send.disabled=true;
  send.classList.add('is-loading');
  const status=container.querySelector('#coach-status');
  status.textContent=L('Menyiapkan jawaban…','Preparing a reply…');
  const fields={kind:'tutor',language:prefs.language,text,topic,level,previousTopic:prev,model:attempt.model || prefs.model,signal:controller.signal};
  let reply, token;
  try {
    token=user && !topic ? await getAccessToken() : null;
    reply=await askCoach(chosen,{...fields,accessToken:token});
  } catch {
    if (!controller.signal.aborted) reply=coachLocally(chosen,fields);
  } finally {
    if (coachAbort === controller) {
      tutorBusy=false;
      coachAbort=null;
    }
  }
  if (!reply || !container.isConnected || controller.signal.aborted) return;
  status.textContent=user && !topic && reply.source !== 'ai'
    ? L('Jawaban AI tidak tersedia. Pembimbing memakai panduan stasiun.','No AI reply available. The tutor is using the station guide.') : '';
  send.disabled=false;
  send.classList.remove('is-loading');
  tutorTurns.push({text,reply});
  turnArea.innerHTML=tutorTurns.map(turn => `<div class="coach-turn user-turn">${escape(turn.text)}</div>
    <div class="coach-turn"><p>${escape(turn.reply.text)}</p>
    ${turn.reply.reference ? `<a target="_blank" rel="noreferrer" href="${escape(turn.reply.reference.href)}">${escape(turn.reply.reference.title)}</a>` : ''}</div>`).join('')+
    (reply.topic && reply.level !== 'example' ? btn(L('Lihat contoh','Show an example'),'coach-example',null,`class="paper-control" data-id="${escape(reply.topic)}"`) : '');
  if (!container.hidden) container.querySelector('#coach-question')?.focus();
}
function finishDialog() {
  const competition = attempt.mode === 'competition';
  showDialog(labels().finish,`
    <form id="end-station">
      <p>${attempt.circuitId ? L('Kirim jawaban stasiun ini? Hasil lengkap muncul di akhir sirkuit.','Submit this station? Your full report appears at the end of the circuit.') : L('Kirim stasiun dan lihat checklist latihan?','Submit the station and review your practice checklist?')}</p>
      ${competition ? `<label class="report-label" for="competition-report">${L('Laporan temuan','Findings report')}</label>
        <textarea class="report-field" name="report" id="competition-report" rows="5" maxlength="1800">${escape(reportDraft)}</textarea>` : ''}
      <div class="dialog-actions">${btn(labels().back,'close',null,'type="button" class="paper-control"')}
        <button class="gold">${attempt.circuitId ? L('Kirim stasiun','Submit station') : L('Lihat hasil','See results')}</button></div>
    </form>`);
}
function refreshAccount() {
  showDialog(L('Akun Ruang Periksa','Ruang Periksa account'),user
    ? `<p>${escape(user.email || '')}</p><p>${L('Mode tamu dan riwayat akun disimpan terpisah.','Guest and account attempts stay separate.')}</p>${btn(L('Keluar','Sign out'),'signout',null,'class="paper-control"')}`
    : `<form id="auth">
       <label for="auth-email">Email</label>
       <input id="auth-email" name="email" type="email" autocomplete="email" value="${escape(authEmail)}" required>
       <label for="auth-password">${L('Kata sandi','Password')}</label>
       <input id="auth-password" name="password" type="password" autocomplete="current-password" required>
       <p role="status">${escape(authText || (!isCloudConfigured ? L('Akun belum dikonfigurasi untuk alamat ini. Latihan tetap tersimpan di perangkat.','Accounts are unavailable at this address. Practice still saves on this device.') : ''))}</p>
       <div class="dialog-actions">
       <button class="gold" ${isCloudConfigured ? '' : 'disabled'}>${L('Masuk','Sign in')}</button></div></form>`);
}
function settings() {
  showDialog(labels().settings,renderSettings(viewUI,{prefs,models,user,isCloudConfigured}),'settings-dialog');
}
function persist() {
  localOK = saveLocal(attempts,user?.id);
  saveStatus();
}
function put(item) {
  attempts = [item, ...attempts.filter(row => row.id !== item.id)]
    .sort((a,b) => timestamp(b.updatedAt) - timestamp(a.updatedAt));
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
    cloudStatus = navigator.onLine ? 'syncError' : 'offline';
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
  } catch { if (user?.id === id) {cloudStatus=navigator.onLine ? 'syncError' : 'offline';saveStatus();} } finally {
    cloudFetching=false;
    if (user?.id && user.id !== id) void pull(user.id);
    else void flush();
  }
}
const timestamp = value => Number(new Date(value));
const nextUpdatedAt = value => Math.max(Date.now(), (timestamp(value) || 0) + 1);
function commit(data) {
  if (attempt.endedAt) return;
  attempt = {...attempt,...data,updatedAt:nextUpdatedAt(attempt.updatedAt)};
  put(attempt);
}
function stopInput() {
  recorder.cancel();
  coachAbort?.abort();
  coachAbort=null;
  tutorBusy=false;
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
  dossierTab = item.view?.dossierTab || (stationDuration(item.mode) ? 'findings' : 'checklist');
  reportDraft = typeof item.report === 'string' ? item.report : item.report?.text || '';
  scene = item.endedAt ? 'review' : 'game';
  if (scene === 'game' && chosen.sprite === 'nisa') {
    for (const pose of ['pause','reassured']) new Image().src = `/art/nisa-${pose}.webp`;
  }
  if (scene === 'game' && chosen.id === 'motor-reflex') {
    for (const pose of ['speak','effort','turn']) new Image().src = `/art/mira-${pose}.webp`;
  }
  render();
}
function makeAttempt(chart, mode, target, {id = crypto.randomUUID(), startedAt = Date.now(), circuitId} = {}) {
  return {schemaVersion:2,id,caseId:chart.id,mode,model:prefs.model,language:prefs.language,startedAt,updatedAt:Date.now(),...(circuitId ? {circuitId} : {}),endedAt:null,done:{},hints:[],order:[],ledger:[],rubricVersion:RUBRIC_VERSION,checklistVisible:!stationDuration(mode),checklistSeen:false,target,log:[],transcript:[],askedIntents:[],intentCounts:{},reaction:null,view:{panel:'',section:'',arm:''}};
}
function start(mode, target = []) {
  const item = makeAttempt(chosen,mode,target);
  put(item);
  openAttempt(item);
  playCue('open');
  animateScene(document.querySelector('.view'),'enter');
}
function updatedResult(item, reason) {
  const report = item.mode === 'competition' && attempt?.id === item.id
    ? overlay.querySelector('#competition-report')?.value ?? reportDraft
    : item.report;
  return {...item,report,endedAt:reason === 'timeout' ? Number(new Date(item.startedAt)) + stationDuration(item.mode) : Date.now(),updatedAt:nextUpdatedAt(item.updatedAt),reason};
}
function end(reason) {
  if (scene !== 'game' || attempt.endedAt) return;
  const item = updatedResult(attempt,reason);
  put(item);
  if (item.circuitId === currentCircuit()?.id && item.circuitId) {
    stopInput();
    scene='home';
    render(false);
    closeDialog();
    finishCircuitStep(item,true);
    return;
  }
  openAttempt(item);
  if (prefs.autoDebrief) void requestDebrief();
  playCue('complete');
}
function remaining() {
  return Number(new Date(attempt.startedAt)) + stationDuration(attempt.mode) - Date.now();
}
function tick() {
  paintMicClock();
  if (scene === 'game') {
    const watch=app.querySelector('[data-procedure-elapsed]');
    if (watch) {
      const current=procedureElapsed(attempt.startedAt);
      if (watch.textContent !== current) watch.textContent=current;
    }
  }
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
  const expired = attempts.filter(item => (!item.circuitId || item.circuitId !== currentCircuit()?.id) && stationDuration(item.mode) && !item.endedAt && Number(new Date(item.startedAt))+stationDuration(item.mode) <= Date.now()
    && (scene !== 'game' || attempt?.id !== item.id));
  expired.forEach(item => put(updatedResult(item,'timeout')));
  if (expired.length && scene === 'home' && !overlay.querySelector('dialog')) render(false);
}
function availableIdeas() {
  const pause = procedureDialogueChoices(chosen,attempt);
  return pause.length ? pause : nextSuggestions(chosen,attempt,{guided:!timed()});
}
function renderIdeas(open = app.querySelector('#ideas')?.hidden === false) {
  const el = app.querySelector('#ideas');
  if (!el) return;
  el.hidden = !open;
  app.querySelector('[data-act="ideas"]').setAttribute('aria-expanded',String(open));
  if (!open) return;
  const options = availableIdeas();
  const contents = options.map(line => btn(line[prefs.language] || line.id,'suggest',null,`class="paper-control" data-id="${escape(line.intent)}"`)).join('')
    || `<p>${L('Topik panduan sudah dibahas. Lanjutkan dengan pertanyaan sendiri.','You’ve covered the suggested topics. Continue with a question of your own.')}</p>`;
  if (el.dataset.contents !== contents) {el.dataset.contents=contents; el.innerHTML=contents;}
}
function perform(id,{workbench,widget,patientLine}={}) {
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
    if (timed()) {
      renderDossier();
      renderTray();
      app.querySelector('[data-act="perform"][data-id="'+id+'"]')?.focus({preventScroll:true});
    }
    updateStage();
    return;
  }
  const observation=field(row,'observation');
  const response=field(row,'response');
  const pose = { 'close-eyes':'closed','puff-cheeks':'cheeks','face-touch':'closed','tongue-out':'tongue' }[id] || row.pose;
  const spoken = patientLine || (!workbench && response && response !== observation && !/^(Pasien|The patient)\b/u.test(response) ? response : '');
  const speech = spoken ? {speaker:chosen.name,text:spoken} : null;
  const recorded=recordStationAction(attempt,row,{title:field(row,'label'),text:observation});
  hint='';
  commit({...recorded,...(workbench ? {workbench} : {}),...(widget ? {widget} : {}),reaction:{action:id,pose,observation},...(speech ? {
    lastSpeech:speech,transcript:[...attempt.transcript.slice(-119),speech],
  } : {})});
  if (!workbench) playCue('exam');
  renderDossier();
  renderTray();
  if (!workbench && !widget) app.querySelector('[data-act="perform"][data-id="'+id+'"]')?.focus({preventScroll:true});
  if (!widget) renderExamWorkbench();
  updateStage();
}
function draftStatus() {
  const node = app.querySelector('#input-status');
  const send = app.querySelector('.send');
  const isBusy = ['requesting','recording','transcribing'].includes(voiceState);
  if (send) {
    send.disabled = talkBusy || isBusy;
    send.classList.toggle('is-loading',talkBusy || voiceState === 'transcribing');
  }
  const line=app.querySelector('#patient-line');
  if (talkBusy && line && !line.classList.contains('patient-thinking')) {
    line.classList.add('patient-thinking');
    line.textContent=L('Pasien sedang merespons…','The patient is responding…');
  }
  if (node) {
    const statuses = {
      recording:L('Tekan mikrofon untuk berhenti.','Press the mic to stop.'),
      requesting:L('Menunggu izin mikrofon. Tekan untuk membatalkan.','Waiting for microphone permission. Press to cancel.'),
      transcribing:L('Menyalin rekaman ke teks. Tekan mikrofon untuk membatalkan.','Transcribing the recording. Press the mic to cancel.'),
      error:voiceError,
    };
    node.textContent = statuses[voiceState] || inputAssist;
  }
}
function paintMicClock() {
  if (voiceState !== 'recording') return;
  const hud=app.querySelector('.mic-readout');
  if (!hud) return;
  const ms=Math.max(0,maxRecordingMs-(performance.now()-voiceStarted));
  hud.querySelector('progress').value=ms;
  const output=hud.querySelector('output');
  const seconds=`${Math.ceil(ms/1000)} s`;
  if (seconds !== output.textContent) output.textContent=seconds;
}
function voiceUI() {
  const mic=app.querySelector('#mic');
  if (mic) {
    const available=Boolean(user && canRecordVoice());
    const active=['recording','requesting','transcribing'].includes(voiceState);
    const recording=voiceState === 'recording';
    const unavailable=!user ? (isCloudConfigured
      ? L('Masuk di Pengaturan untuk menggunakan mikrofon.','Sign in from Settings to use the mic.')
      : L('Mikrofon memerlukan layanan suara dan akun. Anda dapat mengetik.','Voice needs a configured service and an account. You can type.'))
      : L('Browser ini tidak dapat merekam. Anda dapat mengetik.','This browser cannot record. You can type.');
    const caption=!available ? unavailable : recording ? L('Hentikan rekaman','Stop recording')
      : active ? L('Batalkan masukan suara','Cancel voice input') : L('Rekam pertanyaan','Record question');
    mic.disabled=!available;
    mic.dataset.state=voiceState;
    mic.classList.toggle('is-loading',voiceState==='transcribing');
    mic.setAttribute('aria-pressed',String(active));
    mic.setAttribute('aria-label',caption);
    mic.parentElement.title=caption;
    app.querySelector('#mic-description').textContent=!available ? unavailable : '';
    mic.innerHTML=icon(!available ? 'mic-off' : recording ? 'square' : active ? 'loader-circle' : 'mic');
    app.querySelector('.mic-readout').hidden=!recording;
    paintMicClock();
  }
  draftStatus();
}
function voiceMessage(code) {
  const messages = {
    microphone_denied: ['Izin mikrofon ditolak. Ubah izin browser atau ketik pertanyaan.','Microphone permission was denied. Check browser permissions or type your question.'],
    no_microphone: ['Mikrofon tidak ditemukan atau sedang digunakan. Periksa perangkat, lalu coba lagi.','The microphone is unavailable or already in use. Check the device and try again.'],
    empty_audio: ['Ucapan belum terdengar. Dekatkan mikrofon dan coba lagi.','No clear speech was detected. Move closer to the microphone and try again.'],
    audio_too_large: ['Rekaman terlalu besar. Coba ucapkan pertanyaan yang lebih singkat.','The recording is too large. Try asking a shorter question.'],
    voice_timeout: ['Transkripsi memakan waktu terlalu lama. Coba lagi atau ketik pertanyaan.','Transcription took too long. Try again or type your question.'],
    not_authorized: ['Sesi berakhir. Masuk kembali untuk merekam.','Your session ended. Sign in again to record.'],
    auth_required: ['Sesi berakhir. Masuk kembali untuk merekam.','Your session ended. Sign in again to record.'],
    auth_unavailable: ['Akun belum dapat diverifikasi. Periksa koneksi atau ketik pertanyaan.','Your account could not be verified. Check the connection or type your question.'],
    quota_unavailable: ['Batas rekaman belum dapat diperiksa. Coba lagi nanti atau ketik.','The recording limit could not be checked. Try again later or type.'],
    service_unavailable: ['Layanan mikrofon belum siap. Anda dapat mengetik.','The voice service is unavailable. You can type.'],
    not_invited: ['Akun ini belum mendapat akses suara. Anda dapat mengetik.','This account does not have voice access. You can type.'],
    quota_exhausted: ['Batas rekaman hari ini tercapai. Anda tetap dapat mengetik.','The daily recording limit has been reached. You can still type.'],
    not_configured: ['Layanan suara belum dikonfigurasi. Anda dapat mengetik.','Voice is not configured. You can type.'],
    voice_unavailable: ['Layanan suara sedang tidak tersedia. Ketik pertanyaan atau coba lagi nanti.','Voice is temporarily unavailable. Type your question or try again later.'],
    unsupported: ['Format mikrofon tidak didukung. Coba browser lain atau ketik pertanyaan.','This microphone format is unsupported. Try another browser or type your question.'],
    invalid_audio: ['Rekaman tidak terbaca. Buat rekaman baru atau ketik pertanyaan.','The recording could not be read. Record again or type your question.'],
    transcript_too_long: ['Hasil transkripsi terlalu panjang. Rekam pertanyaan yang lebih singkat.','The transcript is too long. Record a shorter question.'],
    recording_failed: ['Mikrofon gagal merekam. Coba lagi atau ketik pertanyaan.','The microphone could not record. Try again or type your question.'],
  };
  return L(...(messages[code?.toLowerCase()] || ['Transkripsi gagal. Periksa koneksi dan coba lagi, atau ketik.','Transcription failed. Check the connection and try again, or type.']));
}
const recorder = createVoiceRecorder({
  getAccessToken,
  onState(state, code) {
    voiceState=state;
    if (state === 'recording') voiceStarted=performance.now();
    voiceError=state === 'error' ? voiceMessage(code) : '';
    voiceUI();
  },
  onTranscript(text) {
    const input = app.querySelector('#utterance');
    if (scene !== 'game' || !input) return;
    draft=text;
    suggested=undefined;
    input.value=draft;
    input.focus();
    inputAssist=text.length > maxPatientText
      ? L('Ringkas hasil transkripsi menjadi 420 karakter sebelum mengirim.','Shorten the transcript to 420 characters before sending.')
      : L('Periksa teks sebelum mengirim.','Review the transcript before sending.');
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
  const chart = chosen;
  const model = attempt.model || prefs.model;
  const context = {lastIntent:attempt.lastIntent,lastSpeech:attempt.lastSpeech,askedIntents:attempt.askedIntents,intentCounts:attempt.intentCounts};
  let result;
  try {
    const token = user && !intent && !procedureDialogueChoices(chart,attempt).length ? await getAccessToken() : null;
    result = token ? await sendPatient(chart,{text,model,language,context,accessToken:token,signal:abort.signal})
      : resolveLocal(chart,{text,intent,language,context});
  } catch {
    result = resolveLocal(chart,{text,intent,language,context});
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
  const requiresExplanation=wantsConsent && !attempt.done.explain && !attempt.explainedInDialogue && !result.topicIds.includes('explanation');
  const pauseTurn = resolveProcedureDialogue(chart,attempt,{text,intent,language:replyLanguage});
  const pauseReply = pauseTurn?.text ?? procedurePatientOverride(chart,attempt,result.topicIds,replyLanguage);
  const topicIds=pauseReply ? [] : (result.topicIds || []).filter(id => id !== 'consent' || !requiresExplanation);
  const response = pauseReply ?? (requiresExplanation
      ? (replyLanguage === 'en' ? 'Could you explain what you’re going to do first, Doctor?' : 'Boleh jelaskan dulu apa yang akan dilakukan, Dok?') : result.text);
  const reaction = {text:response,speaker:chosen.name,pose:'speak'};
  const transcript = [...(attempt.transcript || []).slice(-118),{speaker:L('Anda','You'),text},{speaker:chosen.name,text:response}];
  const explainedInDialogue = attempt.explainedInDialogue || topicIds.includes('explanation');
  const evidence = recordConversationActions(chart,attempt,topicIds,row => ({
    title:field(row,'label'),text:field(row,'observation'),
  }));
  const {ledger, done, order, log} = evidence;
  const askedIntents=[...new Set([...(attempt.askedIntents || []),...topicIds])];
  const intentCounts={...attempt.intentCounts};
  for (const topic of topicIds) intentCounts[topic]=(intentCounts[topic] || 0)+1;
  const syncBench = chart.kind === 'procedure' && (evidence !== attempt || pauseTurn);
  commit({ledger,done,order,log,reaction,lastSpeech:{speaker:chart.name,text:response},transcript,lastIntent:topicIds[0] ?? null,
    explainedInDialogue,patientSource:result.source,askedIntents,intentCounts,...(pauseTurn ? {workbench:pauseTurn.workbench} : {})});
  renderIdeas(!app.querySelector('#ideas').hidden || Boolean(pauseReply) || (!timed() && chart.kind === 'procedure' && topicIds.includes('concerns')));
  app.querySelector('#patient-route').outerHTML=patientRoute(viewUI,result.source);
  renderTray();
  if (syncBench) renderWorkbench();
  renderExamWorkbench();
  playCue('reply');
  updateStage();
  renderDossier();
}
document.addEventListener('click',async event => {
  const button=event.target.closest('[data-act]');
  if (scene === 'game' && app.querySelector('#ideas')?.hidden === false
      && !event.target.closest('#ideas,[data-act="ideas"],#chat')) {
    const focusedInIdeas=Boolean(document.activeElement.closest('#ideas'));
    renderIdeas(false);
    if (focusedInIdeas && !button) app.querySelector('[data-act="ideas"]')?.focus({preventScroll:true});
  }
  if (!button) return;
  const {act,id} = button.dataset;
  if (scene === 'game' && timed() && remaining() <= 0) {
    end('timeout'); return;
  }
  if (act === 'close') closeDialog();
  if (act === 'settings') settings();
  if (handleStudyAction(act,id,button)) return;
  if (act === 'account') refreshAccount();
  if (act === 'files') {playCue('paper'); files();}
  if (act === 'picker-track' || act === 'picker-filter') changePicker(act,id);
  if (act === 'brief' && caseById.has(id)) brief(caseById.get(id));
  if (act === 'continue' || act === 'result') {
    const item=attempts.find(row => row.id === id);
    if (item && (!item.endedAt || !item.circuitId || item.circuitId !== currentCircuit()?.id || currentCircuit().phase === 'finished')) openAttempt(item);
  }
  if (act === 'journal') {journalFilter='all';journal();}
  if (act === 'journal-filter') {
    journalFilter=id;
    journal();
    overlay.querySelector('[data-act="journal-filter"][data-id="'+id+'"]')?.focus({preventScroll:true});
  }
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
  if (act === 'dossier-tab') selectDossierTab(id,true);
  if (act === 'bench') {
    const bench=app.querySelector('#procedure-workbench');
    if (bench) {
      const reduced=prefs.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
      bench.scrollIntoView({behavior:reduced ? 'instant' : 'smooth',block:'nearest'});
      bench.querySelector('#procedure-bench-title')?.focus({preventScroll:true});
    }
  }
  if (act === 'procedure-check-patient') {
    selectDossierTab('findings');
    app.querySelector('#patient-line')?.focus();
  }
  if (act === 'exam-bench') {
    const open=app.querySelector('#exam-workbench').hidden;
    if (open && panel === 'tray' && matchMedia('(max-width: 600px)').matches) {setPanel(''); renderTray();}
    setExamBench(open);
  }
  if (act === 'tray') {
    setPanel(panel === 'tray' ? '' : 'tray');
    if (panel && attempt.view?.examBench && matchMedia('(max-width: 600px)').matches) setExamBench(false);
    renderTray();
    if (panel) {animateScene(app.querySelector('#tray'),'tray'); app.querySelectorAll('#tray button')[1]?.focus();}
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
  if (act === 'ideas') {
    renderIdeas(app.querySelector('#ideas').hidden);
    (app.querySelector('#ideas').hidden ? button : app.querySelector('#ideas button'))?.focus();
  }
  if (act === 'suggest') {
    const option = availableIdeas().find(line => line.intent === id);
    if (!option) return;
    const input=app.querySelector('#utterance');
    draft=option[prefs.language] || option.id;
    input.value=draft;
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
  if (act === 'finish') finishDialog();
  if (act === 'report') {
    const form=app.querySelector('#dossier-report');
    form.hidden=!form.hidden;
    button.setAttribute('aria-expanded',String(!form.hidden));
    if (!form.hidden) form.elements.report.focus();
  }
  if (act === 'filter') {filter=id; render(false); app.querySelector(`[data-act="filter"][data-id="${id}"]`)?.focus();}
  if (act === 'drill') {
    const targets=retryTarget(assessAttempt(chosen,attempt),id);
    if (targets.length) start('drill',targets);
  }
  if (act === 'replay') brief(chosen,true);
  if (act === 'next-case') brief(chosen);
  if (act === 'ai-debrief') void requestDebrief();
  if (act === 'note') showDialog(L('Untukmu','For you'),`<p>Heyyy mimi my loveeely girlll ^^ I made this for you so you can studyyy betterrrr, I hope you like it. I just wanted to say, semangat terus yaaa belajarnyaaa, sayang! Don't forget that I'm your number one supporter okokokok. KAMU PASTI BISAAAA MELEWATI SEGALANYA YAYYY!!</p>`);

  if (act === 'tutor') tutorDialog();
  if (act === 'coach-topic') void tutorTurn(button.textContent.trim(),id);
  if (act === 'coach-example') void tutorTurn(button.textContent.trim(),id,'example');
  if (act === 'signout') {
    try {await signOut(); closeDialog();}
    catch {showDialog(L('Belum bisa keluar','Could not sign out'),`<p>${L('Periksa koneksi lalu coba lagi.','Please check your connection and retry.')}</p>`);}
  }
});
document.addEventListener('input',event => {
  if (event.target.id === 'utterance') draft=event.target.value;
  if (event.target.id === 'picker-search') {picker.query=event.target.value; refreshPicker();}
  if (['dossier-report-field','competition-report'].includes(event.target.id)) reportDraft=event.target.value;
});
document.addEventListener('change',event => {
  const input=event.target;
  if (input.id === 'language' && ui[input.value]) {
    prefs.language=input.value; applyPrefs(); render(false); settings();
    overlay.querySelector('#language')?.focus({preventScroll:true});
  }
  if (input.name === 'model' && models.some(model => model.id === input.value)) {prefs.model=input.value; applyPrefs();}
  if (['sound','reduce','autoDebrief'].includes(input.id)) {prefs[input.id]=input.checked; applyPrefs(); if (input.id === 'sound') playCue('select');}
});
document.addEventListener('submit',async event => {
  if (event.target.id === 'circuit-start') {
    event.preventDefault();
    newCircuit(event.target.elements.track.value,Number(event.target.elements.count.value));
    return;
  }
  if (event.target.id === 'station-ticket') {
    event.preventDefault();
    const encounter=encounterById.get(event.target.dataset.id);
    if (!encounter) return;
    const mode=event.target.elements['station-mode'].value;
    if (!['practice','exam','competition'].includes(mode) || (encounter.kind === 'procedure' && mode !== 'practice')) return;
    chosen=encounter;
    closeDialog();
    start(mode);
  }
  if (event.target.id === 'dossier-report') {
    event.preventDefault();
    if (scene !== 'game' || attempt.mode !== 'competition') return;
    if (remaining() <= 0) return end('timeout');
    reportDraft=event.target.elements.report.value.trim();
    commit({report:reportDraft});
    event.target.querySelector('#dossier-report-status').textContent=L('Laporan tersimpan.','Report saved.');
  }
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
    if (attempt.mode === 'competition') reportDraft=event.target.elements.report.value.trim();
    closeDialog();
    end('submitted');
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
    const emailValue=event.target.elements.email.value.trim();
    const password=event.target.elements.password.value;
    const submit=event.target.querySelector('button.gold');
    if (submit.disabled) return;
    submit.disabled=true;
    authEmail=emailValue;
    try {
      await signIn(emailValue,password);
      authEmail=''; authText=''; closeDialog(); return;
    } catch {
      authText=L('Belum berhasil. Periksa email atau kata sandi dan coba lagi.','Check your email or password and try again.');
    }
    if (submit.isConnected) refreshAccount();
  }
});
document.addEventListener('keydown',event => {
  const currentTab=event.target.closest('[role="tab"][data-act="dossier-tab"]');
  if (currentTab && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
    event.preventDefault();
    const tabs=dossierTabs();
    const index=tabs.findIndex(([id]) => id===currentTab.dataset.id);
    const next=event.key==='Home' ? 0 : event.key==='End' ? tabs.length-1
      : (index + (event.key==='ArrowRight' ? 1 : tabs.length-1)) % tabs.length;
    selectDossierTab(tabs[next][0],true);
    return;
  }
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
  } else if (attempt.view?.examBench) {
    setExamBench(false);
    app.querySelector('[data-act="exam-bench"]')?.focus();
  }
});
setupCloud(next => {
  if (user?.id === next?.id) return;
  stopInput();
  closeDialog();
  debriefs.clear();
  for (const controller of debriefPending.values()) controller.abort();
  debriefPending.clear();
  user=next;
  queue.clear();
  scene='home';
  attempt=null;
  cloudStatus='';
  attempts=loadLocal(user?.id);
  study=loadStudy(user?.id);
  study.circuit=normalizeCircuit(study.circuit);
  flashRun=undefined;
  sweep();
  render();
  restoreCircuit();
  if (user) void pull(user.id);
});
window.addEventListener('online',() => { if (user) void pull(user.id); });
window.addEventListener('offline',() => {if (user) {cloudStatus='offline'; saveStatus();}});
document.addEventListener('error',event => {
  const image=event.target;
  if (!(image instanceof HTMLImageElement) || !Object.hasOwn(image.dataset,'fallback')) return;
  const fallback=image.dataset.fallback;
  if (fallback && fallback!==image.getAttribute('src')) {
    image.src=fallback;
    return;
  }
  image.dataset.failed='true';
  image.hidden=true;
  if (image.id==='plate-art') image.closest('figure').hidden=true;
},true);
window.addEventListener('pagehide',() => recorder.cancel());
setInterval(() => {tick(); studyTick();},250);
setInterval(sweep,1000);
setInterval(() => void flush(),12000);
applyPrefs();
sweep();
render(false);

restoreCircuit();
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js');
  });
}
