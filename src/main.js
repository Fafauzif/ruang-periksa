import '@fontsource-variable/newsreader';
import '@fontsource-variable/ibm-plex-sans';
import './styles.css';
import { cases, caseById } from './cases.js';
import { models, maxPatientText, patientLanguage, resolveLocal, sendPatient } from './patient.js';
import { createVoiceRecorder, canRecordVoice } from './voice.js';
import { setSound, playCue, animateLine, animateScene, setReducedMotion } from './effects.js';
import {
  loadLocal, saveLocal, mergeAttempts, isCloudConfigured, setupCloud,
  getCloudAttempts, putCloudAttempt, signIn, verifyCode, signOut, getAccessToken,
} from './storage.js';

const app = document.querySelector('#app');
const overlay = document.querySelector('#overlay');
const T = 420000;
const ui = {
  id: { clinic:'Ruang Periksa', start:'Buka berkas pasien', book:'Buku jaga', settings:'Pengaturan', resume:'Lanjutkan', exam:'Simulasi OSCE', practice:'Latihan', drill:'Latihan ulang', chief:'Keluhan utama', task:'Tugas stasiun', tray:'Periksa', back:'Kembali', log:'Riwayat dialog', ask:'Tulis pertanyaan untuk pasien…', send:'Kirim', finish:'Akhiri stasiun', ideas:'Ide pertanyaan', phrases:'Frasa pembuka', findings:'Temuan', ready:'Pasien menunggu pertanyaan Anda.', bedside:'Ruang pemeriksaan', saved:'Tersimpan di perangkat', synced:'Tersinkron', saving:'Menyinkronkan…', noTime:'Tanpa batas waktu', report:'Checklist latihan' },
  en: { clinic:'Ruang Periksa', start:'Open patient files', book:'Shift journal', settings:'Settings', resume:'Continue', exam:'OSCE simulation', practice:'Practice', drill:'Retry practice', chief:'Chief complaint', task:'Station task', tray:'Examine', back:'Back', log:'Dialogue history', ask:'Ask the patient a question…', send:'Send', finish:'End station', ideas:'Question ideas', phrases:'Opening phrases', findings:'Findings', ready:'The patient is waiting for your question.', bedside:'Examination room', saved:'Saved on this device', synced:'Synced', saving:'Syncing…', noTime:'Untimed', report:'Practice checklist' },
};
const escape = (value = '') => String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icons = import.meta.glob(['/node_modules/lucide-static/icons/{door-open,book-open,settings,arrow-right,arrow-left,clipboard,clock,mic,send,stethoscope,ear,history,chevron-right,chevron-down,x,check,folder-open,pause,volume-2,cloud,flask-conical,notebook-pen,repeat-2,headphones,scan-eye,square,circle-help}.svg'], {eager:true,query:'?raw',import:'default'});
function icon(name) {
  return (icons[`/node_modules/lucide-static/icons/${name}.svg`] || '').replace('<svg','<svg aria-hidden="true" focusable="false"');
}
let prefs = { language:'id', model:'deepseek/deepseek-v4.1-flash-1017', sound:false, reduce:false, ...readPrefs() };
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
const field = (obj,key) => prefs.language === 'en' ? obj[key+'En'] || obj[key] : obj[key];
const modeName = mode => labels()[mode];
const all = data => data.groups.flatMap(g => g.actions);
const core = data => all(data).filter(row => !row.optional);
const recordCase = item => caseById.get(item.caseId || 'cranial') || caseById.get('cranial');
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
  document.documentElement.classList.toggle('app-reduced', prefs.reduce);
  try { localStorage.setItem('ruang-periksa:settings',JSON.stringify(prefs)); } catch {}
}
function btn(label, action, symbol, extra='') {
  return `<button ${extra} data-act="${action}">${symbol ? icon(symbol) : ''}<span>${escape(label)}</span></button>`;
}
function home() {
  const active = attempts.find(row => !row.endedAt);
  return `<main id="game" class="lobby" tabindex="-1">
    <img class="lobby-art" src="/art/nurses-station.webp" alt="" fetchpriority="high">
    <div class="lobby-top"><span>${icon('door-open')} ${L('Rumah sakit pendidikan','Teaching hospital')}</span>${btn(labels().settings,'settings','settings','class="quiet"')}</div>
    <div class="lobby-menu">
      <h1>Ruang<br>Periksa</h1>
      <p>${L('Visual novel latihan klinis','A clinical practice visual novel')}</p>
      ${active ? btn(labels().resume,'continue','arrow-right',`class="main-control gold" data-id="${escape(active.id)}"`) : ''}
      ${btn(labels().start,'files','folder-open',`class="main-control ${active ? 'quiet' : 'gold'}"`)}
      ${btn(labels().book,'journal','book-open','class="main-control quiet"')}
    </div>
    <div class="lobby-props">
      ${btn(L('Ruang pasien','Patient rooms'),'files','door-open','class="prop-door"')}
      ${btn(L('Buka buku jaga','Open the shift journal'),'journal','book-open','class="prop-book"')}
    </div>
  </main>`;
}
function showDialog(title,content,style='') {
  overlay.innerHTML = `<dialog class="dialog ${style}" aria-labelledby="dialog-title">
     <div class="dialog-head"><h2 id="dialog-title">${escape(title)}</h2><button class="icon-control" data-act="close" aria-label="${L('Tutup','Close')}">${icon('x')}</button></div>
     <div class="dialog-content">${content}</div></dialog>`;
  const dialog = overlay.firstElementChild;
  dialog.showModal();
  dialog.addEventListener('close',() => { if (overlay.contains(dialog)) overlay.innerHTML=''; });
  animateScene(dialog,'tray');
}
function closeDialog() {
  overlay.querySelector('dialog')?.close();
  overlay.innerHTML = '';
}
function files() {
  showDialog(L('Berkas pasien','Patient files'),`<div class="file-stack">${cases.map(entry => `<button class="case-file" data-act="brief" data-id="${entry.id}">
    <span class="case-icon">${icon(entry.kind === 'procedure' ? 'flask-conical' : 'clipboard')}</span>
    <span><strong>${escape(field(entry,'title'))}</strong><small>${escape(field(entry,'complaint'))}</small></span>
    <span class="file-kind">${entry.kind === 'exam' ? 'OSCE' : L('Latihan terarah','Guided rehearsal')}</span>${icon('chevron-right')}
  </button>`).join('')}</div>`,'case-dialog');
}
function brief(entry) {
  chosen = entry;
  showDialog(field(entry,'title'),`
    <div class="case-brief"><span>${labels().chief}</span><strong>${escape(field(entry,'complaint'))}</strong></div>
    <p class="case-task"><strong>${labels().task}</strong><br>${escape(field(entry,'brief'))}</p>
    <p class="secondary-copy">${entry.kind === 'exam' ? L('OSCE 7 menit. Tinjau checklist setelah selesai. Tidak perlu melaporkan temuan.','Seven-minute OSCE. Review the checklist after the station. No findings presentation is required.') : L('Latihan urutan, komunikasi dan kesiapan. Untuk simulasi preklinik.','Rehearse sequencing, communication and preparation in a preclinical simulation.')}</p>
    <div class="dialog-actions">
      ${btn(labels().practice,'start','book-open','class="paper-control" data-mode="practice"')}
      ${entry.kind === 'exam' ? btn(labels().exam,'start','clock','class="gold" data-mode="exam"') : ''}
    </div>`);
}
function sceneArt() {
  if (chosen.kind === 'procedure') return '/art/skills-lab.webp';
  if (chosen.id !== 'cranial') return '/art/exam-room.webp';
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
function game() {
  return `<main id="game" class="encounter ${chosen.kind === 'procedure' ? 'lab' : ''}" tabindex="-1">
    <div class="view" aria-hidden="true"><img id="scene-art" src="${sceneArt()}" alt="" fetchpriority="high">
      ${chosen.id === 'motor-reflex' ? `<img id="patient-sprite" class="sprite" src="/art/mira-${motorPose()}.webp" alt="">` : ''}
      ${chosen.kind === 'procedure' ? `<div class="lab-kit"><img src="/art/kit-${chosen.id}.webp" alt=""></div>` : ''}
    </div>
    <header class="hud">
      ${btn(L('Koridor','Corridor'),'home','arrow-left','class="quiet"')}
      <button data-act="case-info" class="hud-case"><strong>${escape(field(chosen,'title'))}</strong><span>${escape(field(chosen,'complaint'))}</span></button>
      <div class="hud-end">
        ${attempt.mode === 'exam' ? `<div class="timer" id="timer" role="timer" aria-label="${L('Sisa waktu','Time remaining')}">${icon('clock')}<span>07:00</span></div>` : `<span class="untimed">${labels().noTime}</span>`}
        ${btn(labels().finish,'finish',null,'class="quiet end-control"')}<button data-act="settings" class="icon-control hud-settings" aria-label="${labels().settings}">${icon('settings')}</button>
      </div>
    </header>
    <aside id="tray" class="tray" aria-label="${labels().tray}" hidden></aside>
    <div class="scene-controls">
      ${btn(chosen.kind === 'procedure' ? L('Langkah latihan','Rehearsal steps') : labels().tray,'tray',chosen.kind === 'procedure' ? 'flask-conical' : 'stethoscope','class="gold" aria-expanded="false" aria-controls="tray"')}
      ${btn(labels().log,'backlog','history','class="quiet"')}
      ${btn(labels().findings,'findings','notebook-pen','class="quiet"')}
    </div>
    <section class="dialogue" aria-label="${L('Percakapan','Conversation')}">
      <div class="dialogue-top"><strong id="speaker">${escape(chosen.name)}</strong><span id="save-status" role="status"></span></div>
      <p id="patient-line" aria-live="polite" aria-atomic="true"></p>
      <p class="observed" id="observed" role="status" hidden></p>
      ${attempt.mode !== 'drill' ? `<form id="chat">
        ${btn(attempt.mode === 'exam' ? labels().phrases : labels().ideas,'ideas','circle-help','type="button" class="chat-ideas paper-control" aria-controls="ideas" aria-expanded="false"')}
        <label class="sr-only" for="utterance">${L('Pertanyaan untuk pasien','Question for patient')}</label>
        <input id="utterance" name="utterance" maxlength="${maxPatientText}" placeholder="${labels().ask}" autocomplete="off">
        <button type="button" id="mic" class="icon-control" data-act="mic" aria-label="${L('Rekam pertanyaan','Record question')}">${icon('mic')}</button>
        <button class="gold send">${icon('send')} <span>${labels().send}</span></button>
      </form><div id="ideas" hidden></div><p class="input-status" id="input-status" role="status"></p>` : ''}
    </section>
  </main>`;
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
  app.querySelector('[data-act="tray"]').setAttribute('aria-expanded',String(open));
  if (!open) return;
  const rows = viewGroups();
  const group = rows.find(row => row.id === section);
  const actions = group ? available(group) : [];
  const sides = actions.some(row => row.side);
  const list = actions.filter(row => !row.side || !arm || row.side === arm);
  const guided = attempt.mode !== 'exam';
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
  if (sprite) {
    const src = `/art/mira-${motorPose()}.webp`;
    if (sprite.getAttribute('src') !== src) {
      sprite.src = src;
      if (animate) animateScene(sprite,'pose');
    }
  }
  const line = document.querySelector('#patient-line');
  const reaction = attempt.reaction;
  const message = reaction?.text || reaction?.response || field(chosen,'opening') || labels().ready;
  document.querySelector('#speaker').textContent = reaction?.speaker || chosen.name;
  if (line.textContent !== message) {
    if (animate) animateLine(line,message);
    else line.textContent = message;
  }
  const observed = document.querySelector('#observed');
  if (observed.textContent !== (reaction?.observation || '')) observed.textContent = reaction?.observation || '';
  observed.hidden = !reaction?.observation;
  document.querySelector('#game').classList.toggle('closeup',chosen.id === 'cranial' && target !== '/art/room.webp');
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
  showDialog(labels().book,attempts.length ? `<div class="file-stack">${attempts.map(row => `<button class="case-file" data-act="${row.endedAt ? 'result' : 'continue'}" data-id="${escape(row.id)}">
    ${icon(row.endedAt ? 'check' : 'arrow-right')}<span><strong>${escape(field(recordCase(row),'title'))}</strong><small>${escape(modeName(row.mode))} · ${displayDate(row.updatedAt)}</small></span>
    <span>${row.endedAt ? labels().report : labels().resume}</span></button>`).join('')}</div>` : `<p>${L('Stasiun yang Anda kerjakan akan muncul di sini.','Your attempts will appear here.')}</p>`,'case-dialog');
}
function actionStatus(row) {
  if (attempt.done[row.id]) return attempt.hints.includes(row.id) ? 'guided' : 'done';
  return row.optional ? 'optional' : 'missed';
}
function grade(item) {
  const base = core(recordCase(item));
  const rows = item.mode === 'drill' ? base.filter(row => item.target.includes(row.id)) : base;
  return { total:rows.length, completed:rows.filter(row => item.done[row.id]).length };
}
function review() {
  const {total,completed} = grade(attempt);
  const statusLabels = {done:L('Selesai','Complete'),guided:L('Dengan contoh','Used example'),missed:L('Terlewat','Missed'),optional:L('Tambahan','Optional')};
  const groups = chosen.groups.map(group => ({
    ...group, actions:available(group).filter(row => filter === 'all' || actionStatus(row) === 'missed'),
  })).filter(group => group.actions.length);
  const actions = all(chosen);
  const examOrder = attempt.order || [];
  const requiredBeforeContact = new Set(['light-reflex','swinging-light','face-touch','jaw-strength','jaw-jerk','rinne','weber','shrug','head-turn','tongue-strength']);
  const orderWarning = attempt.mode !== 'drill' && actions.some(row => {
    if (row.optional || !attempt.done[row.id]) return false;
    const previous = examOrder.indexOf(row.id);
    if (previous < 0) return false;
    const needed = row.requires || (chosen.id === 'cranial' && requiredBeforeContact.has(row.id) ? ['hygiene','consent'] : []);
    return needed.some(id => !attempt.done[id] || examOrder.indexOf(id) > previous);
  });
  const notes = examOrder.flatMap(id => {
    const event = (attempt.log || []).find(row => row.actionId === id || row.key === id);
    const row = all(chosen).find(entry => entry.id === id);
    return row ? [{ title:field(row,'label'),text:event?.text || field(row,'observation') }] : [];
  });
  return `<main id="game" class="review" tabindex="-1">
    <header class="review-top">${btn(L('Ke ruang jaga','Back to the desk'),'home','arrow-left','class="quiet"')}${btn(labels().book,'journal','book-open','class="quiet"')}</header>
    <div class="debrief">
      <aside class="debrief-summary">
        <span>${icon('clipboard')} ${escape(modeName(attempt.mode))}</span><h1>${labels().report}</h1>
        <p>${escape(field(chosen,'title'))}</p><div class="score">${completed}<small>/${total}</small></div>
        <p>${attempt.reason === 'timeout' ? L('Waktu habis · langkah inti selesai','Time expired · core actions complete') : L('Langkah inti selesai','Core actions complete')}</p>
        ${completed < total ? btn(L('Ulangi yang terlewat','Retry missed actions'),'drill','repeat-2','class="gold"') : ''}
        ${btn(L('Ulangi stasiun','Restart station'),'brief','arrow-right',`class="quiet" data-id="${chosen.id}"`)}
        ${btn(L('Pesan untukmu','A note for you'),'note',null,'class="quiet"')}
      </aside>
      <section class="debrief-sheet">
        <div class="sheet-head"><h2>${L('Langkah pemeriksaan','Station actions')}</h2>
          <div class="view-toggle">${[['all',L('Semua','All')],['missed',L('Terlewat','Missed')],['timeline',L('Urutan tindakan','Timeline')]].map(([key,label]) => btn(label,'filter',null,`data-id="${key}" aria-pressed="${filter === key}"`)).join('')}</div></div>
        ${orderWarning ? `<p class="order-note">${L('Periksa urutannya. Satu atau lebih tindakan dilakukan sebelum langkah persiapan yang diperlukan.','Review the sequence. At least one action preceded a required preparation step.')}</p>` : ''}
        ${filter === 'timeline' ? (notes.length ? `<ol class="event-log">${notes.map(note => `<li><strong>${escape(note.title)}</strong><span>${escape(note.text)}</span></li>`).join('')}</ol>` : `<p>${L('Belum ada tindakan.','No actions recorded.')}</p>`)
          : groups.length ? groups.map(group => `<section class="rubric-group"><h3>${escape(field(group,'title'))}</h3><ul>
              ${group.actions.map(row => `<li><span class="mark ${actionStatus(row)}">${statusLabels[actionStatus(row)]}</span><div><strong>${escape(field(row,'label'))}</strong><p>${escape(field(row,'why') || '')}</p></div></li>`).join('')}</ul></section>`).join('')
            : `<p>${L('Semua langkah inti selesai.','All core actions are complete.')}</p>`}
        <footer>${L('Acuan latihan','Practice references')} · ${chosen.references.map(ref => `<a target="_blank" rel="noreferrer" href="${escape(ref.href)}">${escape(ref.title)}</a>`).join(' · ')}</footer>
      </section>
    </div>
  </main>`;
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
  attempt = item;
  chosen = recordCase(item);
  panel = item.view?.panel === 'tray' || item.view?.groupId ? 'tray' : '';
  section = item.view?.section || item.view?.groupId || '';
  arm = item.view?.arm || '';
  hint = '';
  filter = 'all';
  scene = item.endedAt ? 'review' : 'game';
  if (scene === 'game' && chosen.id === 'motor-reflex') {
    for (const pose of ['speak','effort','turn']) new Image().src = `/art/mira-${pose}.webp`;
  }
  render();
}
function start(mode, target = []) {
  const now = Date.now();
  const item = {schemaVersion:2,id:crypto.randomUUID(),caseId:chosen.id,mode,model:prefs.model,language:prefs.language,startedAt:now,updatedAt:now,endedAt:null,done:{},hints:[],order:[],target,log:[],transcript:[],reaction:null,view:{panel:'',section:'',arm:''}};
  put(item);
  openAttempt(item);
  playCue('open');
  animateScene(document.querySelector('.view'),'enter');
}
function updatedResult(item, reason) {
  return {...item,endedAt:reason === 'timeout' ? item.startedAt+T : Date.now(),updatedAt:Math.max(Date.now(),item.updatedAt+1),reason};
}
function end(reason) {
  if (scene !== 'game' || attempt.endedAt) return;
  const item = updatedResult(attempt,reason);
  put(item);
  openAttempt(item);
  playCue('complete');
}
function remaining() {
  return attempt.startedAt + T - Date.now();
}
function tick() {
  if (scene !== 'game' || attempt.mode !== 'exam') return;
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
  const expired = attempts.filter(item => item.mode === 'exam' && !item.endedAt && item.startedAt+T <= Date.now()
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
  const options = chosen.suggestions.filter(s => attempt.mode !== 'exam' || !s.coach);
  el.innerHTML = options.map((line,i) => btn(line[prefs.language] || line.id,'suggest',null,`class="paper-control" data-id="${i}"`)).join('');
}
function blocked(row) {
  return (row.requires || []).filter(id => !attempt.done[id]);
}
function perform(id) {
  const row = all(chosen).find(a => a.id === id);
  if (!row || (attempt.mode === 'drill' && !attempt.target.includes(id))) return;
  const prerequisites = blocked(row);
  if (attempt.mode === 'practice' && prerequisites.length) {
    const names = prerequisites.map(key => field(all(chosen).find(a => a.id === key),'label')).join(', ');
    commit({reaction:{text:L('Selesaikan langkah ini terlebih dahulu: ','Complete these steps first: ')+names,speaker:L('Instruktur','Instructor')}});
    updateStage();
    return;
  }
  const title = field(row,'label');
  const order = attempt.order?.includes(id) ? attempt.order : [...(attempt.order || []),id];
  const log = attempt.log.some(item => item.actionId === id || item.key === id) ? attempt.log
    : [...attempt.log,{actionId:id,title,text:field(row,'observation')}];
  const reaction = {action:id,pose:row.pose,text:field(row,'response'),observation:field(row,'observation') === field(row,'response') ? '' : field(row,'observation'),speaker:chosen.kind === 'procedure' ? L('Instruktur','Instructor') : L('Respons pemeriksaan','Exam response')};
  hint = '';
  commit({done:{...attempt.done,[id]:true},order,log,reaction});
  playCue('exam');
  renderTray();
  app.querySelector('[data-act="perform"][data-id="'+id+'"]')?.focus({preventScroll:true});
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
  if (attempt.mode === 'exam' && remaining() <= 0) return end('timeout');
  const response = result.topicIds?.includes('consent') && !attempt.done.explain
    ? (patientLanguage(text,language) === 'en' ? 'Could you explain what you’re going to do first, Doctor?' : 'Boleh jelaskan dulu apa yang akan dilakukan, Dok?') : result.text;
  if (token && result.source === 'local') {
    inputAssist=L('Pasien memakai jawaban lokal.','The patient used a local reply.');
    draftStatus();
  }
  const reaction = {text:response,speaker:chosen.name,pose:'speak'};
  const transcript = [...(attempt.transcript || []).slice(-118),{speaker:L('Anda','You'),text},{speaker:chosen.name,text:response}];
  commit({reaction,transcript,lastIntent:result.intent});
  playCue('reply');
  updateStage();
}
document.addEventListener('click',async event => {
  const button=event.target.closest('[data-act]');
  if (!button) return;
  const {act,id,mode} = button.dataset;
  if (scene === 'game' && attempt.mode === 'exam' && remaining() <= 0) {
    end('timeout'); return;
  }
  if (act === 'close') closeDialog();
  if (act === 'settings') settings();
  if (act === 'account') refreshAccount();
  if (act === 'files') {playCue('paper'); files();}
  if (act === 'brief' && caseById.has(id)) brief(caseById.get(id));
  if (act === 'start') {closeDialog(); start(mode);}
  if (act === 'continue' || act === 'result') openAttempt(attempts.find(row => row.id === id));
  if (act === 'journal') journal();
  if (act === 'home') {
    if (scene === 'game') showDialog(L('Kembali ke ruang jaga?','Return to the desk?'),`
      <p>${attempt.mode === 'exam' ? L('Progres disimpan. Waktu terus berjalan.','Your progress is saved. The clock keeps running.') : L('Progres disimpan. Anda dapat melanjutkan nanti.','Your progress is saved. You can resume anytime.')}</p>
      <div class="dialog-actions">${btn(labels().back,'close',null,'class="paper-control"')}${btn(L('Ke ruang jaga','Return to desk'),'leave','arrow-right','class="gold"')}</div>`);
    else {scene='home'; render();}
  }
  if (act === 'leave') {stopInput(); closeDialog(); scene='home'; sweep(); render();}
  if (act === 'case-info') showDialog(field(chosen,'title'),`<div class="case-brief"><span>${labels().chief}</span><strong>${escape(field(chosen,'complaint'))}</strong></div><p class="case-task">${escape(field(chosen,'brief'))}</p>`);
  if (act === 'tray') {
    setPanel(panel === 'tray' ? '' : 'tray');
    renderTray();
    if (panel) {animateScene(app.querySelector('#tray'),'tray'); app.querySelector('#tray button')?.focus();}
    else app.querySelector('.scene-controls [data-act="tray"]')?.focus();
    playCue('select');
  }
  if (act === 'group' || act === 'side') {
    if (act === 'group') {section=id; arm=''; hint='';}
    else {arm=id; hint='';}
    setPanel('tray');
    renderTray(act === 'group' ? (section ? 'perform' : 'group') : 'side');
  }
  if (act === 'hint' && attempt.mode !== 'exam') {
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
    const options = chosen.suggestions.filter(s => attempt.mode !== 'exam' || !s.coach);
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
  if (act === 'finish') showDialog(labels().finish,`<p>${L('Buka checklist dan tinjau langkah pemeriksaan?','Open the checklist and review your actions?')}</p><div class="dialog-actions">${btn(labels().back,'close',null,'class="paper-control"')}${btn(L('Lihat hasil','See results'),'submit','arrow-right','class="gold"')}</div>`);
  if (act === 'submit') {closeDialog(); end('submitted');}
  if (act === 'filter') {filter=id; render(false); app.querySelector(`[data-act="filter"][data-id="${id}"]`)?.focus();}
  if (act === 'drill') {
    const targets=core(chosen).filter(row => !attempt.done[row.id] && (attempt.mode !== 'drill' || attempt.target.includes(row.id))).map(row => row.id);
    if (targets.length) start('drill',targets);
  }
  if (act === 'note') showDialog(L('Untukmu','For you'),`<p>${L('Semangat, sayang. Kalau ada yang kelewat, besok kita coba lagi. Aku bangga kamu terus latihan.','You’ve got this, love. We can try the missed bits tomorrow. I’m proud of you for keeping at it.')}</p>`);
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
  if (input.id === 'sound' || input.id === 'reduce') {prefs[input.id]=input.checked; applyPrefs(); if (input.id === 'sound') playCue('select');}
});
document.addEventListener('submit',async event => {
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
  if (scene === 'game' && event.key === 'Escape' && !overlay.querySelector('dialog[open]') && panel === 'tray') {
    setPanel('');
    renderTray();
    app.querySelector('.scene-controls [data-act="tray"]')?.focus();
  }
});
setupCloud(next => {
  if (user?.id === next?.id) return;
  stopInput();
  closeDialog();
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
