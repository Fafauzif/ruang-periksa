import { assessAttempt } from '../assessment.js';
import { esc, phrase } from './base.js';
import { neuroMap } from './neuro-map.js';
import { fundoscopy, hearing, vestibular, scopePan } from './eye-ent.js';
import { bindExamDrag } from '../exam-gestures.js';
import { playCue } from '../effects.js';
import { abdomen, breast, dopplerReading, nearestAuscultationSite, speculum } from './obgyn-exam.js';
import { abdomenPointer, bindBroomWheel, dragArtwork, paintAbdomenDrag, paintPenlight, resetTactilePreview } from './tactile.js';

const modules = {
  'motor-reflex': [neuroMap],
  'upper-limb-neuro': [neuroMap],
  'lower-limb-neuro': [neuroMap],
  cranial: [fundoscopy, hearing],
  'eye-fundoscopy': [fundoscopy],
  'dix-hallpike-epley': [vestibular],
  'pregnant-abdomen': [abdomen],
  'speculum-exam': [speculum],
  'cervical-smear': [speculum],
  'vaginal-swabs': [speculum],
  'breast-exam': [breast],
};

const getModules = station => modules[station.stationId || station.id] ?? [];

function createContext(station, attempt, language, module) {
  const assessment = assessAttempt(station, attempt);
  const state = attempt.widget?.[module.id] ?? {};
  return {
    station, attempt, language, assessment,
    state: state.noticeLanguage && state.noticeLanguage !== language ? { ...state, notice: '' } : state,
    actions: new Map(station.groups.flatMap(group => group.actions.map(row => [row.id, row]))),
    credited: new Set(assessment.groups.flatMap(group => group.rows.flatMap(row => row.credited))),
    simulation: station.simulation ?? {},
  };
}

export function examWidgetActionIds(station) {
  const modulesForStation = getModules(station);
  const existing = new Set(station.groups.flatMap(group => group.actions.map(row => row.id)));
  return [...new Set(modulesForStation.flatMap(module => module.actionIds(station)))].filter(id => existing.has(id));
}

export function renderExamWidget(station, attempt, language) {
  const available = getModules(station);
  if (!available.length) return '';
  const selected = available.find(module => module.id === attempt.widget?.active) ?? available[0];
  const context = createContext(station, attempt, language, selected);
  const tabs = available.length > 1 ? `<div class="exam-choices" role="group" aria-label="${phrase(context, 'Alat pemeriksaan', 'Examination tools')}">
    ${available.map(module => `<button type="button" class="exam-control" data-w-cmd="module-${module.id}"
      aria-pressed="${module === selected}">${esc(phrase(context, ...module.name))}</button>`).join('')}
  </div>` : '';
  return `<div class="exam-widget" data-widget="${selected.id}">${tabs}${selected.render(context)}</div>`;
}

export function applyWidgetCommand(station, attempt, language, command) {
  const available = getModules(station);
  const selected = available.find(module => module.id === attempt.widget?.active) ?? available[0];
  if (!selected || attempt.endedAt) return null;
  if (command.id.startsWith('module-')) {
    const target = available.find(module => command.id === 'module-' + module.id);
    if (!target) return null;
    return { widget: { ...attempt.widget, active: target.id }, focus: command.id };
  }
  const result = selected.apply(createContext(station, attempt, language, selected), command);
  if (!result) return null;
  return {
    widget: { ...attempt.widget, active: selected.id, [selected.id]: { ...result.state, noticeLanguage: language } },
    actionId: result.actionId,
    focus: result.focus,
    sound: result.sound,
  };
}

function playHeartRate(bpm) {
  if (!bpm || !(globalThis.AudioContext || globalThis.webkitAudioContext)) return;
  let audio;
  try {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    audio = new Audio();
    const start = audio.currentTime + 0.02;
    for (let beat = 0; beat < 4; beat++) {
      const at = start + beat * (60 / bpm);
      for (const [offset, hz, volume] of [[0, 66, 0.12], [0.085, 84, 0.07]]) {
        const pulse = audio.createOscillator();
        const envelope = audio.createGain();
        pulse.frequency.value = hz;
        pulse.connect(envelope).connect(audio.destination);
        envelope.gain.setValueAtTime(0.001, at + offset);
        envelope.gain.exponentialRampToValueAtTime(volume, at + offset + 0.012);
        envelope.gain.exponentialRampToValueAtTime(0.001, at + offset + 0.065);
        pulse.start(at + offset);
        pulse.stop(at + offset + 0.07);
      }
    }
    setTimeout(() => audio.close().catch(() => {}), 2500);
  } catch {
    if (audio) void audio.close().catch(() => {});
  }
}

const events = new WeakMap();

export function bindExamWidget(element, station, attempt, language, update, { sound = false } = {}) {
  events.get(element)?.abort();
  const controller = new AbortController();
  const listeners = { signal: controller.signal };
  events.set(element, controller);
  const submit = (id, values = {}, origin) => {
    const result = applyWidgetCommand(station, attempt, language, { id, ...values });
    if (!result) return;
    const focus = result.focus === id && origin ? { id, origin } : result.focus;
    if (sound && result.sound?.bpm) playHeartRate(result.sound.bpm);
    if (sound && result.sound?.cue) void playCue(result.sound.cue);
    update({ ...result, focus });
  };
  const simulation = station.simulation ?? {};
  bindBroomWheel(element, controller.signal, submit);
  bindExamDrag(element,{
    signal:controller.signal,
    sourceSelector:'[data-w-source],[data-w-pan]',
    ghost:dragArtwork,
    targetAt(node,source) {
      if (source.dataset.wPan) return null;
      const lightButton = source.dataset.wSource === 'penlight' && node?.closest('[data-w-light]')?.querySelector('[data-w-drop]');
      const target = lightButton || node?.closest('[data-w-drop]');
      return target && element.contains(target) ? target : null;
    },
    accept(source,target) {
      return target.dataset.wAccept?.split(' ').includes(source.dataset.wSource);
    },
    drag(source,x,y,pointer) {
      if (source.dataset.wSource === 'penlight') paintPenlight(element, pointer.valid ? pointer.target : null, simulation.rapd);
      paintAbdomenDrag(element, source, pointer, simulation);
      if (!source.dataset.wPan) return;
      const [px,py]=scopePan(Number(source.dataset.scopeX),Number(source.dataset.scopeY),x/source.clientWidth,y/source.clientHeight);
      source.style.setProperty('--scope-x',`${px}%`);
      source.style.setProperty('--scope-y',`${py}%`);
    },
    end(source) {
      resetTactilePreview(element, source, simulation);
    },
    drop(source,target,x,y,pointer) {
      const tool = source.dataset.wSource;
      if (target && pointer.valid) {
        if (sound) void playCue('step-ok');
        submit(target.dataset.wDrop, {source:tool, origin:source.dataset.wCmd},target.dataset.wOrigin);
      }
      else if (source.dataset.wPan) submit(source.dataset.wPan,{x:x/source.clientWidth,y:y/source.clientHeight});
      else if (['doppler','pinard'].includes(tool) && !target) {
        const point = abdomenPointer(element.querySelector('[data-w-abdomen]'), pointer.x, pointer.y);
        if (point) {
          const command = dopplerReading(simulation, ...point) >= 65 ? 'fhr-' + nearestAuscultationSite(...point) : 'fhr-weak';
          submit(command, { source:tool });
        }
      }
    },
  });
  element.addEventListener('click', event => {
    const button=event.target.closest('[data-w-cmd]');
    if (button) submit(button.dataset.wCmd,{},button.dataset.wOrigin);
  },listeners);
  element.addEventListener('input', event => {
    const node = event.target;
    const id = node.dataset.wControl;
    if (!id) return;
    const output = element.querySelector(`[data-w-value="${id}"]`);
    if (output) {
      const value = node.value + (node.dataset.wUnit ?? '');
      output.textContent = value;
      node.setAttribute('aria-valuetext', value);
    }
  }, listeners);
  element.addEventListener('change', event => {
    const node = event.target;
    if (node.dataset.wControl) submit(node.dataset.wControl, { value: Number(node.value) });
  }, listeners);

}

export function focusExamWidget(element, focus) {
  if (!focus) return;
  const { id, origin } = typeof focus === 'string' ? { id: focus } : focus;
  const matches = [...element.querySelectorAll('[data-w-cmd],[data-w-control]')]
    .filter(node => node.dataset.wCmd === id || node.dataset.wControl === id);
  const control = matches.find(node => node.dataset.wOrigin === origin) ?? matches[0];
  (control || element.querySelector('[data-w-cmd]'))?.focus({ preventScroll: true });
}
