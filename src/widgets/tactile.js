import { pupilResponse } from './eye-ent.js';
import { dopplerReading } from './obgyn-exam.js';
import { toolArt } from './base.js';

const turn = 2 * Math.PI;
const cap = (value, maximum = 100) => Math.min(maximum, Math.max(0, value));
const svg = {
  penlight: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><g transform="rotate(-38 48 48)"><rect x="11" y="40" width="68" height="18" rx="8" fill="#2c4f63" stroke="#1b1613" stroke-width="2"/><path d="M29 41v16m6-16v16" stroke="#dfa958" stroke-width="2"/><rect x="66" y="37" width="14" height="24" rx="4" fill="#e7d1a2"/><path d="M80 43h9v12h-9" fill="#fff0c2"/></g></svg>',
  head: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M59 70c-4 10-20 12-27 1l-9-15 7-7 5 5V29c0-5 6-6 8-2l2 19V23c1-5 7-5 8 0l2 23 3-16c1-5 8-4 8 1v23l4-6c3-4 9 0 6 4z" fill="#e3ebf0" stroke="#2c4f63" stroke-width="4"/></svg>',
};
export const dragArtwork = source => toolArt[source.dataset.wSource]
  || (svg[source.dataset.wSource] && 'data:image/svg+xml,' + encodeURIComponent(svg[source.dataset.wSource]));

export function broomRotation(previous, current, turns) {
  const delta = Math.atan2(Math.sin(current - previous), Math.cos(current - previous));
  if (!Number.isFinite(delta) || Math.abs(delta) > Math.PI / 2) return turns;
  return cap(turns + delta / turn, 5);
}

export function bindBroomWheel(element, signal, submit) {
  const dial = element.querySelector('[data-w-wheel]');
  if (!dial) return;
  const rotary = dial.closest('[data-w-rotary]');
  const startingTurns = Number(rotary.dataset.turns);
  const options = { signal };
  let rotation;
  let suppress = false;
  function angle(event) {
    const rect = dial.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const radius = Math.hypot(x, y);
    return radius >= rect.width * .15 && radius <= rect.width * .85 ? Math.atan2(y, x) : null;
  }
  function paint(turns) {
    rotary.style.setProperty('--rotation', (turns * 360) + 'deg');
    rotary.querySelector('progress').value = turns;
    rotary.querySelector('[data-w-turn-count]').textContent = Math.floor(turns + .002) + '/5';
  }
  dial.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppress = false;
    rotation = {
      id: event.pointerId, previous: angle(event), turns: startingTurns, moved: false,
      startX:event.clientX, startY:event.clientY,
    };
    dial.setPointerCapture?.(event.pointerId);
  }, options);
  dial.addEventListener('pointermove', event => {
    if (rotation?.id !== event.pointerId) return;
    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) {
      if (Math.hypot(sample.clientX - rotation.startX, sample.clientY - rotation.startY) >= 8) rotation.moved = true;
      const nextAngle = angle(sample);
      if (rotation.previous !== null && nextAngle !== null) {
        const updated = broomRotation(rotation.previous, nextAngle, rotation.turns);
        if (Math.abs(updated - rotation.turns) > .00001) {
          rotation.turns = updated;
          paint(updated);
        }
      }
      rotation.previous = nextAngle;
    }
  }, options);
  dial.addEventListener('pointerup', event => {
    if (rotation?.id !== event.pointerId) return;
    const result = rotation;
    rotation = null;
    if (!result.moved) return;
    suppress = true;
    submit('collect-smear', { turns: result.turns, gesture: true });
  }, options);
  dial.addEventListener('pointercancel', () => {
    rotation = null;
    paint(startingTurns);
  }, options);
  dial.addEventListener('click', event => {
    if (!suppress || event.detail === 0) return;
    event.stopPropagation();
    suppress = false;
  }, options);
}

export function abdomenPointer(figure, x, y) {
  if (!figure) return null;
  const rect = figure.getBoundingClientRect();
  if (!rect.width || !rect.height || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
  return [(x - rect.left) * 100 / rect.width, (y - rect.top) * 100 / rect.height];
}

export function paintAbdomenDrag(element, source, pointer, simulation) {
  const figure = element.querySelector('[data-w-abdomen]');
  const point = abdomenPointer(figure, pointer.x, pointer.y);
  const id = source.dataset.wSource;
  if (id === 'tape' && source.dataset.wCmd === 'pubis') {
    const tape = figure?.querySelector('[data-w-tape-live]');
    if (!tape || !point) return;
    const [u, v] = point;
    const x = 260 * u / 100;
    const y = 240 * v / 100;
    tape.removeAttribute('hidden');
    tape.setAttribute('d', `M130 190Q${Math.max(138, x + 22)} ${(190 + y) / 2} ${x} ${y}`);
  } else if (id === 'doppler' || id === 'pinard') {
    const readout = element.querySelector('[data-w-doppler]');
    if (!readout) return;
    readout.hidden = false;
    const strength = point ? dopplerReading(simulation, ...point) : 0;
    readout.querySelector('meter').value = strength;
    readout.querySelector('output').textContent = strength + '%';
    readout.dataset.signal = strength >= 78 ? 'strong' : strength >= 35 ? 'fair' : 'weak';
  }
}

export function paintPenlight(element, target, affected) {
  const pair = element.querySelector('[data-w-eye-pair]');
  if (!pair) return;
  const active = target?.closest('[data-w-light]')?.dataset.wLight || '';
  pair.dataset.hoverEye = active;
  const lit = active || pair.dataset.lit;
  const { diameter } = pupilResponse(lit, pair.dataset.lit, affected);
  for (const pupil of pair.querySelectorAll('.exam-pupil')) pupil.setAttribute('r', diameter);
}

export function resetTactilePreview(element, source, simulation) {
  if (source.dataset.wSource === 'penlight') paintPenlight(element, null, simulation.rapd);
  if (source.dataset.wSource === 'tape') {
    const tape = element.querySelector('[data-w-tape-live]');
    if (tape) tape.setAttribute('hidden', '');
  }
  const doppler = element.querySelector('[data-w-doppler]');
  if (doppler && ['doppler', 'pinard'].includes(source.dataset.wSource)) {
    doppler.querySelector('meter').value = 0;
    doppler.querySelector('output').textContent = '0%';
    doppler.dataset.signal = 'weak';
  }
}
