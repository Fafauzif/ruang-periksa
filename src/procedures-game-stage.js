import { procedureStages } from './procedures-games.js';

const translated = (language, values) => values[language === 'en' ? 1 : 0];
const escape = (value = '') => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const board = { implant: 'arm', iud: 'iud', apn: 'apn' };
const regionIds = ['head', 'body', 'legs'];
const newbornTargets = { head: [355, 151, 75], body: [411, 275, 84], legs: [511, 435, 88] };
const rod = { near: [500, 389, 50], far: [612, 375, 50] };
const scrub = { top: [500, 328, 56], right: [556, 380, 56], bottom: [500, 428, 56], left: [444, 381, 56] };
const pathIud = 'M470 460 C470 430 479 404 472 371 C450 324 478 293 501 265 C524 232 545 196 541 166 Q539 148 512 155';
const centerAt = [
  [0, 470, 460], [.20, 473, 397], [.4, 470, 335], [.57, 496, 275], [.77, 530, 214], [.90, 541, 168], [1, 512, 155],
];
const gestureIds = new Set(['mark-site', 'antisepsis', 'trocar-insert', 'verify-placement', 'sound-uterus',
  'set-flange', 'insert-iud', 'trim-threads', 'newborn-warm-dry']);
const bound = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const round = (value, multiple = 10) => Math.round(value * multiple) / multiple;
const trocarTravel = x => bound((x - 500) / 130);
const trocarLine = travel => 389 - travel * 16;
const trocarDepth = point => .25 + (point.y - trocarLine(trocarTravel(point.x))) / 109;

function marker(x, y, radius, checked = false, details = '') {
  return `<circle class="pg-marker${checked ? ' pg-marker-checked' : ''}" cx="${x}" cy="${y}" r="${radius}" ${details}/>`;
}
const labelAt = (x, y, label, anchor = 'start') => `<text class="pg-svg-label" x="${x}" y="${y}" text-anchor="${anchor}">${escape(label)}</text>`;
const sprite = (asset, x, y, size = 132, rotation = 0, offsetX = 0, offsetY = 0) =>
  `<g class="pg-tool" data-pg-tool data-offset-x="${offsetX}" data-offset-y="${offsetY}" data-rotation="${rotation}" transform="translate(${x + offsetX} ${y + offsetY}) rotate(${rotation})"><image href="/art/proc-tool-${asset}.webp" x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}"/></g>`;
const guide = (path, extra = '') => `<path class="pg-guide" d="${path}" ${extra}/>`;

function canalPoint(progress) {
  const selected = centerAt.findIndex(([at]) => at >= progress);
  if (selected <= 0) return centerAt[selected < 0 ? centerAt.length - 1 : 0].slice(1);
  const [a, ax, ay] = centerAt[selected - 1];
  const [b, bx, by] = centerAt[selected];
  const offset = (progress - a) / (b - a);
  return [round(ax + (bx - ax) * offset), round(ay + (by - ay) * offset)];
}

function armArt(id, game, T) {
  if (id === 'mark-site') {
    const x = 250 + (game.proximalCm ?? 6) * (250 / 9);
    const y = 289 + (game.posteriorCm ?? 2) * 25;
    return `${guide('M250 380H500 M250 380V289H515V389')}
      ${marker(250, 380, 15)}${marker(500, 389, 26)}${marker(630, 373, 18)}
      ${labelAt(253, 474, T('Epikondilus medial', 'Medial epicondyle'), 'middle')}
      ${labelAt(512, 261, T('Alur biseps–triseps', 'Biceps–triceps sulcus'), 'middle')}
      ${sprite('marker', x, y, 138, -90, -54)}`;
  }
  if (id === 'antisepsis') {
    if (game.dry) return `${guide('M431 390H670')}${marker(670, 390, 22)}
      ${sprite('syringe', 432 + (game.progress ?? 0) * 230, 390, 172, 90)}`;
    return `${guide('M500 316C582 316 582 443 500 443C415 443 415 316 500 316Z')}
      ${Object.entries(scrub).map(([key, [x, y]]) => marker(x, y, 29, game.sectors?.includes(key))).join('')}
      ${sprite('antiseptic-swab', 483, 362, 125)}`;
  }
  if (id === 'trocar-insert') {
    const travel = game.progress ?? 0;
    const x = 500 + travel * 130;
    const y = trocarLine(travel) + ((game.depth ?? .25) - .25) * 109;
    return `<path class="pg-depth-band" d="M500 389L630 373" />
      ${guide('M500 389L630 373')}${marker(500, 389, 21)}${marker(630, 373, 24, game.progress === 1)}
      ${labelAt(560, 318, T('Lapisan subdermal', 'Subdermal layer'), 'middle')}
      ${sprite('implant-applicator', x, y, 170, 90, -57)}`;
  }
  return `${guide('M500 389L612 375')}${Object.entries(rod)
    .map(([id, [x, y]]) => marker(x, y, 29, game.ends?.includes(id))).join('')}`;
}

function iudArt(id, game, bench, T) {
  if (id === 'set-flange') {
    const flange = 285 + ((game.flangeCm ?? 6) - 5.5) / 3.5 * 390;
    const target = 285 + ((bench.soundedCm ?? 7) - 5.5) / 3.5 * 390;
    return `<rect class="pg-instrument-panel" x="185" y="122" width="588" height="357" rx="26"/>
      ${guide('M285 314H675')}${marker(target, 314, 24, game.locked)}
      <line class="pg-flange" x1="${flange}" y1="267" x2="${flange}" y2="361"/>
      ${labelAt(285, 393, '5.5 cm', 'middle')}${labelAt(675, 393, '9 cm', 'middle')}
      ${game.folded ? '' : '<path class="pg-iud" d="M689 278v70m-29-70h58"/>'}
      ${sprite('iud-inserter', 461, 312, 276, 90)}`;
  }
  if (id === 'trim-threads') {
    const cutCm = game.cutCm ?? 1.5;
    const y = 461 + cutCm * 20;
    return `${marker(470, 460, 14)}${guide('M424 521h106')}
      <path class="pg-thread" d="M465 462q-6 42 7 93m-4-95q12 38 8 92"/>
      ${labelAt(550, 471, T('Ostium luar', 'External os'))}
      ${labelAt(542, 529, '3 cm')}${sprite('scissors', 470, y, 140, -18, 50, -17)}`;
  }
  const isSound = id === 'sound-uterus';
  const instrument = isSound ? 'uterine-sound' : 'iud-inserter';
  const progress = isSound ? (game.depthCm ?? 0) / 7 : game.progress ?? (bench.pause === 'ready' ? .5 : 0);
  const [x, y] = canalPoint(bound(progress));
  const name = isSound ? T('Batas fundus model', 'Trainer fundal stop') : T('Batas akhir', 'Final stop');
  return `${guide(pathIud)}${marker(470, 460, 15)}${marker(512, 155, 21, progress >= 1)}
    ${labelAt(556, 160, name)}${labelAt(513, 477, T('Ostium luar', 'External os'))}
    ${game.released ? '<path class="pg-iud" d="M514 172v52m-26-52h52"/>' : sprite(instrument, x, y, 174, 0, -5, 54)}`;
}

function newbornArt(game, T) {
  return `${Object.entries(newbornTargets).map(([id, [x, y, radius]]) =>
    marker(x, y, radius * .52, game.areas?.includes(id))).join('')}
    ${sprite('warm-towel', 115, 320, 162)}
    ${labelAt(117, 426, T('Kain hangat', 'Warm towel'), 'middle')}`;
}

const control = (command, label, unavailable = false, selected) =>
  `<button type="button" class="pg-button" data-pg-command="${command}" ${unavailable ? 'disabled' : ''}
    ${selected == null ? '' : `aria-pressed="${Boolean(selected)}"`}>${escape(label)}</button>`;

function ranger(key, label, value, min, max, step, unit) {
  const id='pg-ranger-' + key;
  const reading=value+unit;
  return `<div class="pg-range-label"><span><label for="${id}">${escape(label)}</label>
    <output data-pg-range-output="${key}" aria-hidden="true">${reading}</output></span>
    <input id="${id}" type="range" class="pg-ranger" data-pg-ranger="${key}" data-pg-unit="${unit}" aria-valuetext="${reading}"
      value="${value}" min="${min}" max="${max}" step="${step}"></div>`;
}
const readout = (label, value, max, valueText, live) =>
  `<div class="pg-readout" ${live ? `data-pg-live="${live}"` : ''}><span>${escape(label)}</span><progress max="${max}" value="${value}" aria-label="${escape(label)}"></progress><strong>${escape(valueText)}</strong></div>`;

function armControls(id, game, T) {
  if (id === 'mark-site') return `
    ${ranger('proximalCm', T('Jarak proksimal dari epikondilus', 'Proximal to epicondyle'), game.proximalCm ?? 6, 0, 12, .5, ' cm')}
    ${ranger('posteriorCm', T('Jarak posterior dari alur', 'Posterior to sulcus'), game.posteriorCm ?? 2, 0, 6, .5, ' cm')}
    ${control('mark', T('Tandai titik', 'Mark the site'))}`;
  if (id === 'antisepsis') {
    const count = game.sectors?.length ?? 0;
    const percentage = count * 25;
    return `${readout(T('Cakupan antisepsis', 'Antisepsis coverage'), percentage, 100, percentage + '%')}
      ${control('wipe', T('Usap area berikutnya', 'Swab the next area'), count >= 4)}
      ${control('dry', T('Biarkan antiseptik kering', 'Allow the antiseptic to dry'), count < 4 || game.dry)}
      ${control('inject', T('Geser plunger perlahan', 'Glide the plunger slowly'), !game.dry)}`;
  }
  if (id === 'trocar-insert') {
    const percentage = round((game.progress ?? 0) * 100, 1);
    return `${readout(T('Jarak tempuh aplikator', 'Applicator advance'), percentage, 100, percentage + '%', 'progress')}
      ${readout(T('Kedalaman simulasi', 'Simulated depth'), round((game.depth ?? .25) * 100, 1), 100,
        round((game.depth ?? .25) * 100, 1) + '%', 'depth')}
      ${ranger('depth', T('Kedalaman pada model (%)', 'Trainer depth (%)'), round((game.depth ?? .25) * 100, 1), 0, 100, 5, '%')}
      ${control('advance', T('Majukan perlahan', 'Advance gently'))}`;
  }
  const ends = game.ends ?? [];
  return `${readout(T('Ujung teraba', 'Ends felt'), ends.length, 2, ends.length + '/2')}
    ${control('palpate-near', T('Raba ujung dekat', 'Feel the near end'), false, ends.includes('near'))}
    ${control('palpate-far', T('Raba ujung jauh', 'Feel the far end'), false, ends.includes('far'))}
    ${control('verify', T('Konfirmasi kedua ujung teraba', 'Confirm both ends are palpable'), ends.length < 2)}`;
}

function iudControls(id, game, bench, T) {
  if (id === 'sound-uterus') return `
    ${readout(T('Skala sonde pada model', 'Trainer sound reading'), game.depthCm ?? 0, 10.5, (game.depthCm ?? 0).toFixed(1) + ' cm', 'sound')}
    ${ranger('depthCm', T('Geser sonde', 'Slide the sound'), game.depthCm ?? 0, 0, 10.5, .1, ' cm')}
    ${control('measure', T('Baca kedalaman', 'Read the depth'))}`;
  if (id === 'set-flange') return `
    <p class="pg-measurement">${T('Kedalaman tercatat', 'Recorded depth')} <strong>${Number.isFinite(bench.soundedCm) ? bench.soundedCm.toFixed(1) + ' cm' : '—'}</strong></p>
    ${control('fold', T('Lipat kedua lengan T', 'Fold both T arms'), false, game.folded ?? false)}
    ${ranger('flangeCm', T('Posisi penanda biru', 'Blue flange position'), game.flangeCm ?? 6, 5.5, 9, .1, ' cm')}
    ${control('lock', T('Kunci penanda', 'Lock the flange'), !game.folded)}`;
  if (id === 'insert-iud') {
    const blocked = ['requested', 'stopped'].includes(bench.pause);
    const percentage = round((game.progress ?? 0) * 100, 1);
    return `${readout(T('Jarak tempuh inserter', 'Inserter advance'), percentage, 100, percentage + '%', 'progress')}
      ${control('advance', T('Majukan perlahan', 'Advance gently'), blocked || percentage === 100)}
      ${control('release', T('Lepaskan IUD', 'Release the IUD'), bench.pause !== 'ready' || percentage < 100)}`;
  }
  return `${ranger('cutCm', T('Jarak potong dari ostium luar', 'Distance from external os'), game.cutCm ?? 1.5, 0, 5, .1, ' cm')}
    ${control('snip', T('Potong benang', 'Snip the threads'))}`;
}

function newbornControls(game, T) {
  const areas = game.areas ?? [];
  const moves = [['head', 'Keringkan kepala', 'Dry the head'], ['body', 'Keringkan badan', 'Dry the body'], ['legs', 'Keringkan tungkai', 'Dry the legs']];
  return `${readout(T('Area sudah kering', 'Areas dried'), areas.length, 3, areas.length + '/3')}
    ${moves.map(([id, name, nameEn]) => control('dry-' + id, T(name, nameEn), false, areas.includes(id))).join('')}
    ${control('breathing', T('Nilai napas', 'Assess breathing'), false, game.breathing ?? false)}
    ${control('replace-towel', T('Ganti kain basah', 'Replace wet towel'), areas.length < 3, game.freshTowel ?? false)}
    ${control('skin-to-skin', T('Jaga hangat dalam kontak kulit', 'Keep warm and skin-to-skin'), !game.freshTowel || !game.breathing)}`;
}

export function renderMiniGameStage(stationId, workbench = {}, stepId, language = 'id') {
  const id = stepId === 'antisepsis-anaesthesia' ? 'antisepsis' : stepId === 'palpate-rod' ? 'verify-placement' : stepId === 'newborn' ? 'newborn-warm-dry' : stepId;
  const stage = procedureStages(stationId).find(stage => stage.id === id);
  if (!stage || !gestureIds.has(id)) return '';
  const T = (id, en) => translated(language, [id, en]);
  const game = workbench.games?.[id] ?? {};
  const blocked = id === 'insert-iud' && ['requested', 'stopped'].includes(workbench.pause);
  const art = stationId === 'implant' ? armArt(id, game, T) : stationId === 'iud' ? iudArt(id, game, workbench, T) : newbornArt(game, T);
  const controls = stationId === 'implant' ? armControls(id, game, T) : stationId === 'iud' ? iudControls(id, game, workbench, T) : newbornControls(game, T);
  const title = translated(language, stage.title);
  const leading = id === 'mark-site' ? T('Ketuk titik sasaran atau atur jarak dengan tombol panah.', 'Tap the target point or set distances with the arrow keys.')
    : T('Seret alat pada model atau gunakan kontrol di bawah.', 'Drag the tool on the trainer or use the controls below.');
  return `<section class="pg-game" data-pg-stage="${id}" data-state="${blocked ? 'paused' : 'ready'}" aria-label="${escape(title)}">
    <figure class="pg-stage">
      <svg viewBox="0 0 960 600" class="pg-canvas" ${blocked ? '' : 'data-pg-canvas'} role="img" aria-label="${escape(title)}">
        <image href="/art/proc-stage-${board[stationId]}.webp" x="0" y="0" width="960" height="600" preserveAspectRatio="none"/>
        ${art}
      </svg>
      <figcaption>${escape(blocked ? T('Tanggapi permintaan jeda sebelum menyentuh alat.', 'Respond to the pause request before moving the instrument.') : leading)}</figcaption>
    </figure>
    <div class="pg-controls">${controls}</div>
  </section>`;
}

const distance = (point, [x, y]) => Math.hypot(point.x - x, point.y - y);
function regions(points, targets) {
  return Object.entries(targets).filter(([, target]) => points.some(point => distance(point, target) <= target[2]))
    .map(([key]) => key);
}

function pathProgress(point) {
  const [first, last] = [centerAt[0], centerAt.at(-1)];
  if (point.y >= first[2]) return 0;
  if (point.y <= last[2]) return 1;
  const next = centerAt.findIndex(([, , y]) => y <= point.y);
  const [atA, , yA] = centerAt[next - 1];
  const [atB, , yB] = centerAt[next];
  return bound(atA + (atB - atA) * (yA - point.y) / (yA - yB));
}

export function miniGameGestureInput(id, points, game = {}, elapsedMs = 700) {
  const normalized = id === 'palpate-rod' ? 'verify-placement' : id;
  id = normalized;
  const last = points.at(-1);
  const first = points[0];
  if (!last || !first) return null;
  const axisStroke = Math.hypot(last.x - first.x, last.y - first.y) >= 7;
  if (id === 'mark-site') {
    return { proximalCm: bound(round((last.x - 250) / (250 / 9)), 0, 12),
      posteriorCm: bound(round((last.y - 289) / 25), 0, 6) };
  }
  if (id === 'antisepsis') {
    if (!game.dry) return { command: 'wipe', sectors: regions(points, scrub) };
    const progress = bound((last.x - 431) / 239);
    const speed = (progress - (game.progress ?? 0)) * 400 / Math.max(elapsedMs, 25);
    return { command: 'inject', progress: progress >= .92 ? 1 : progress, speed: axisStroke ? speed : 0 };
  }
  if (id === 'trocar-insert') {
    const progress = trocarTravel(last.x);
    const depthSamples = points.filter(point => point.x >= 480 && point.x <= 662).map(trocarDepth);
    const finalDepth = bound(trocarDepth(last));
    const depth = depthSamples.some(sample => sample > .4) ? bound(Math.max(...depthSamples))
      : depthSamples.some(sample => sample < .15) ? bound(Math.min(...depthSamples)) : finalDepth;
    const steady = 1 - Math.max(0, progress - (game.progress ?? 0)) * 140 / Math.max(elapsedMs, 25);
    if (!axisStroke) return null;
    return { progress: progress >= .96 ? 1 : progress, depth: round(depth, 100), steady: bound(steady) };
  }
  if (id === 'verify-placement') return { ends: regions(points, rod) };
  if (id === 'sound-uterus') {
    if (!axisStroke) return null;
    const progress = pathProgress(last);
    const overshoot = Math.min(...points.map(point => point.y));
    const depthCm = overshoot < 145 ? 7 + (155 - overshoot) / 31 : progress > .96 ? 7 : round(progress * 7);
    const speed = Math.abs(depthCm - (game.depthCm ?? 0)) / 7 * 430 / Math.max(elapsedMs, 25);
    return { depthCm: bound(depthCm, 0, 10.5), speed: axisStroke ? speed : 0 };
  }
  if (id === 'set-flange') return {
    command: 'adjust', key: 'flangeCm', value: bound(round(5.5 + (last.x - 285) * 3.5 / 390), 5.5, 9),
  };
  if (id === 'insert-iud') {
    if (!axisStroke) return null;
    const progress = pathProgress(last);
    const speed = Math.abs(progress - (game.progress ?? 0)) * 465 / Math.max(elapsedMs, 25);
    const offPath = points.some(point => Math.abs(canalPoint(pathProgress(point))[0] - point.x) > 112);
    return { progress: progress >= .96 ? 1 : progress, speed: axisStroke ? speed : 0, offPath };
  }
  if (id === 'trim-threads') return { command: 'adjust', key: 'cutCm', value: bound(round((last.y - 461) / 20), 0, 5) };
  if (id === 'newborn-warm-dry') return { areas: regions(points, newbornTargets) };
  return null;
}

const stageBindings = new WeakMap();
export function bindMiniGameStage(root, { signal, onInput, workbench = {} } = {}) {
  const stage = root?.matches('.pg-game') ? root : root?.querySelector('.pg-game');
  if (!stage || !onInput || signal?.aborted) return;
  stageBindings.get(stage)?.abort();
  const binding = new AbortController();
  stageBindings.set(stage, binding);
  signal?.addEventListener('abort', () => binding.abort(), { once: true });
  const opts = { signal: binding.signal };
  const id = stage.dataset.pgStage;
  const game = workbench.games?.[id] ?? {};
  const canvas = stage.querySelector('[data-pg-canvas]');
  let gesture;

  function emit(input, command, keyboard = false) {
    onInput(id, input, { command, value: id, keyboard, mini: true });
  }
  stage.addEventListener('click', event => {
    const button = event.target.closest('[data-pg-command]');
    if (!button || button.disabled) return;
    const command = button.dataset.pgCommand;
    emit({ command }, command, event.detail === 0);
  }, opts);
  stage.addEventListener('input', event => {
    const input = event.target.closest('[data-pg-ranger]');
    if (!input) return;
    const output = stage.querySelector(`[data-pg-range-output="${input.dataset.pgRanger}"]`);
    const reading = input.value + input.dataset.pgUnit;
    input.setAttribute('aria-valuetext',reading);
    if (output) output.textContent = reading;
  }, opts);
  stage.addEventListener('change', event => {
    const input = event.target.closest('[data-pg-ranger]');
    if (!input) return;
    const key = input.dataset.pgRanger;
    const value = key === 'depth' ? Number(input.value) / 100 : Number(input.value);
    emit({ command: 'adjust', key, value }, key, input.matches(':focus-visible'));
  }, opts);

  if (!canvas) return;
  const tool = canvas.querySelector('[data-pg-tool]');
  const originalTransform = tool?.getAttribute('transform');
  const toolOffset = [Number(tool?.dataset.offsetX ?? 0), Number(tool?.dataset.offsetY ?? 0)];
  const toolRotation = Number(tool?.dataset.rotation ?? 0);
  const meters = Object.fromEntries([...stage.querySelectorAll('[data-pg-live]')].map(node => [
    node.dataset.pgLive, {
      meter: node.querySelector('progress'), value: node.querySelector('strong'), node,
      originalValue: node.querySelector('progress').value, originalText: node.querySelector('strong').textContent,
    },
  ]));
  function paint(key, number, text, caution = false) {
    const item = meters[key];
    if (!item) return;
    item.meter.value = number;
    item.value.textContent = text;
    item.node.dataset.caution = String(caution);
  }
  const point = event => {
    const bounds = canvas.getBoundingClientRect();
    return { x: bound((event.clientX - bounds.left) * 960 / bounds.width, 0, 960),
      y: bound((event.clientY - bounds.top) * 600 / bounds.height, 0, 600) };
  };
  const getGestureInput = () => miniGameGestureInput(id, gesture.points, game, performance.now() - gesture.started);

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { pointer: event.pointerId, points: [point(event)], started: performance.now() };
    canvas.setPointerCapture?.(event.pointerId);
    canvas.classList.add('pg-dragging');
  }, opts);
  canvas.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.pointer) return;
    const current = point(event);
    if (distance(current, [gesture.points.at(-1).x, gesture.points.at(-1).y]) < 2) return;
    gesture.points.push(current);
    if (tool) tool.setAttribute('transform',
      `translate(${current.x + toolOffset[0]} ${current.y + toolOffset[1]}) rotate(${toolRotation})`);
    if (id === 'trocar-insert') {
      const progress = round(trocarTravel(current.x) * 100, 1);
      const depth = round(bound(trocarDepth(current)) * 100, 1);
      paint('progress', progress, progress + '%');
      paint('depth', depth, depth + '%', depth < 15 || depth > 40);
    } else if (id === 'sound-uterus') {
      const depth = current.y < 145 ? 7 + (155 - current.y) / 31 : round(pathProgress(current) * 7);
      paint('sound', depth, depth.toFixed(1) + ' cm', depth > 7.22);
    } else if (id === 'insert-iud') {
      const progress = round(pathProgress(current) * 100, 1);
      paint('progress', progress, progress + '%');
    }
    if (id === 'insert-iud' && workbench.pause !== 'ready' && pathProgress(current) >= .5) {
      const input = getGestureInput();
      if (input) {
        gesture = null;
        canvas.classList.remove('pg-dragging');
        emit(input, 'canvas');
      }
    }
  }, opts);
  canvas.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.pointer) return;
    gesture.points.push(point(event));
    const input = getGestureInput();
    gesture = null;
    canvas.classList.remove('pg-dragging');
    if (input) emit(input, 'canvas');
    else if (tool && originalTransform) tool.setAttribute('transform', originalTransform);
  }, opts);
  canvas.addEventListener('pointercancel', () => {
    gesture = null;
    canvas.classList.remove('pg-dragging');
    if (tool && originalTransform) tool.setAttribute('transform', originalTransform);
    for (const [key, item] of Object.entries(meters)) paint(key, item.originalValue, item.originalText);
  }, opts);
}

export function focusMiniGameStage(root, focus) {
  if (!root || (focus && (!focus.mini || !focus.keyboard))) return false;
  const stage = root.querySelector('.pg-game');
  if (!stage) return false;
  const controls = [...stage.querySelectorAll('[data-pg-command]:not(:disabled),[data-pg-ranger]')];
  const target = controls.find(element => focus && (element.dataset.pgCommand === focus.command || element.dataset.pgRanger === focus.command))
    || controls[0];
  if (!target) return false;
  target.focus({ preventScroll: true });
  return true;
}
