export const newbornTargets = { head: [355, 151, 75], body: [411, 275, 84], legs: [511, 435, 88] };
export const rod = { near: [500, 389, 50], far: [612, 375, 50] };
export const scrub = { top: [500, 328, 56], right: [556, 380, 56], bottom: [500, 428, 56], left: [444, 381, 56] };
export const pathIud = 'M470 460 C470 430 479 404 472 371 C450 324 478 293 501 265 C524 232 545 196 541 166 Q539 148 512 155';
const centerAt = [
  [0, 470, 460], [.20, 473, 397], [.4, 470, 335], [.57, 496, 275], [.77, 530, 214], [.90, 541, 168], [1, 512, 155],
];

export const bound = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export const round = (value, multiple = 10) => Math.round(value * multiple) / multiple;
const trocarTravel = x => bound((x - 500) / 130);
export const trocarLine = travel => 389 - travel * 16;
const trocarDepth = point => .25 + (point.y - trocarLine(trocarTravel(point.x))) / 109;

export function canalPoint(progress) {
  const selected = centerAt.findIndex(([at]) => at >= progress);
  if (selected <= 0) return centerAt[selected < 0 ? centerAt.length - 1 : 0].slice(1);
  const [a, ax, ay] = centerAt[selected - 1];
  const [b, bx, by] = centerAt[selected];
  const offset = (progress - a) / (b - a);
  return [round(ax + (bx - ax) * offset), round(ay + (by - ay) * offset)];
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
    const resistance = points.some(point => Math.abs(canalPoint(pathProgress(point))[0]-point.x) > 112);
    return { depthCm:bound(depthCm,0,10.5), speed, resistance };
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

const skinTarget = [762, 268, 131];
const pointId = p => [p.x,p.y];
const translate = (element,x,y,rotation = 0) => element?.setAttribute('transform',`translate(${round(x)} ${round(y)}) rotate(${rotation})`);

export function bindProcedureCanvas(stage, {signal, workbench, emit, feedback, animate}) {
  const canvas = stage.querySelector('[data-pg-canvas]');
  if (!canvas) return;
  const id = stage.dataset.pgStage;
  const game = workbench.games?.[id] ?? {};
  const q = target => canvas.querySelector(target);
  const tool = q('[data-pg-tool]');
  const pose = tool?.getAttribute('transform');
  const [dx,dy,angle] = ['offsetX','offsetY','rotation'].map(key => Number(tool?.dataset[key]) || 0);
  const meters = new Map([...stage.querySelectorAll('[data-pg-live]')].map(node => [node.dataset.pgLive,{node,progress:node.querySelector('progress'),value:node.querySelector('strong')} ]));
  const originalMeters = [...meters.values()].map(({ node, progress, value }) => ({node,progress,value,start:progress.value,initial:value.textContent}));
  const palpation = new Set(game.ends ?? []);
  const ink = q('[data-pg-paint]');
  const hand = q('[data-pg-hand]');
  const scratch = [...canvas.querySelectorAll('[data-pg-caliper],[data-pg-stamp],[data-pg-wheal],[data-pg-tent],[data-pg-cutline],[data-pg-cut-blades],[data-pg-hand],.pg-flange')]
    .map(node => ({node,attributes:[...node.attributes].map(({name,value}) => [name,value])}));
  const options = { signal };
  let gesture;
  let pinch;

  function coordinates(event) {
    const box = canvas.getBoundingClientRect();
    return {x:bound((event.clientX-box.left) * 960 / box.width,0,960), y:bound((event.clientY-box.top) * 600 / box.height,0,600)};
  }
  function meter(name, number, text, caution = false) {
    const record = meters.get(name);
    if (!record) return;
    record.progress.value = number;
    record.value.textContent = text;
    record.node.dataset.caution = String(caution);
  }
  function place(x,y) { translate(tool, x+dx, y+dy, angle); }
  function paintCoverage(points, targets, visited, attr) {
    for (const key of regions(points,targets)) visited.add(key);
    for (const target of canvas.querySelectorAll(`[${attr}]`)) target.classList.toggle('pg-region-touched', visited.has(target.getAttribute(attr)));
  }
  function feel(point, tactile) {
    for (const tip of regions([point],rod)) {
      if (!palpation.has(tip)) {
        palpation.add(tip);
        q(`[data-pg-rod-end="${tip}"]`)?.classList.add('pg-pulsing');
        if (tactile) globalThis.navigator?.vibrate?.(18);
      }
      q(`[data-pg-rod-end="${tip}"]`)?.classList.add('pg-region-touched');
    }
    meter('ends',palpation.size,`${palpation.size}/2`);
    const confirmation = stage.querySelector('[data-pg-command="verify"]');
    if (confirmation) confirmation.disabled = palpation.size < 2;
  }
  function paintMark(point) {
    place(point.x,point.y);
    const line = q('[data-pg-caliper]');
    line?.setAttribute('d',`M250 ${point.y} H${point.x} V289`);
    const proximal = bound(round((point.x-250)/(250/9)),0,12);
    const posterior = bound(round((point.y-289)/25),0,6);
    meter('proximal',proximal,`${proximal.toFixed(1)} cm`);
    meter('posterior',posterior,`${posterior.toFixed(1)} cm`);
    line?.classList.toggle('pg-in-range',proximal >= 8 && proximal <= 10 && posterior >= 3 && posterior <= 5);
    translate(q('[data-pg-stamp]'),point.x,point.y);
  }
  function paintSwab(current) {
    if (game.dry) {
      const progress = bound((current.x-431)/239);
      place(432+progress*238,390);
      const wheal = q('[data-pg-wheal]');
      wheal?.setAttribute('rx', 2 + progress*31);
      wheal?.setAttribute('ry', 1 + progress*13);
      meter('plunger',progress*100,`${round(progress*100,1)}%`);
      const speed = gesture ? (progress-(game.progress ?? 0))*400/Math.max(performance.now()-gesture.started,25) : 0;
      meter('speed',Math.min(1.3,speed), speed > 1.1 ? feedback.fast : feedback.steady,speed > 1.1);
      stage.toggleAttribute('data-motion-caution',speed > 1.1);
      return;
    }
    place(current.x,current.y);
    if (!gesture) return;
    const sectors = new Set(game.sectors ?? []);
    paintCoverage(gesture.points,scrub,sectors,'data-pg-swab-region');
    meter('coverage',sectors.size*25,`${sectors.size*25}%`);
    const onSkin = gesture.points.filter(p => distance(p,[500,381]) < 114);
    ink?.setAttribute('d',onSkin.map(({x,y},index) => `${index ? 'L':'M'}${round(x)} ${round(y)}`).join(' '));
  }
  function paintCanal(current) {
    const progress = pathProgress(current);
    const [x,y] = canalPoint(progress);
    place(x,y);
    const offPath = Math.abs(x-current.x) > 112;
    const speed = gesture ? Math.abs(progress-(id === 'sound-uterus' ? (game.depthCm ?? 0)/7 : game.progress ?? 0))*430/Math.max(performance.now()-gesture.started,25) : 0;
    const depth = current.y < 145 ? 7+(155-current.y)/31 : round(progress*7);
    stage.toggleAttribute('data-motion-caution', Boolean(gesture && (offPath || speed > 1.15 || depth > 7.22)));
    if (id === 'sound-uterus') meter('sound',depth,`${depth.toFixed(1)} cm`,depth > 7.22 || offPath || speed > 1.15);
    else meter('progress',round(progress*100,1),`${round(progress*100,1)}%`,offPath || speed > 1.1);
  }
  function paintFlange(point) {
    const value = bound(round(5.5+(point.x-285)*3.5/390),5.5,9);
    const x = 285+(value-5.5)*390/3.5;
    for (const edge of canvas.querySelectorAll('.pg-flange')) { edge.setAttribute('x1',x); edge.setAttribute('x2',x); }
    meter('flange',value,`${value.toFixed(1)} cm`);
  }
  function paintTrim(current) {
    const value = bound(round((current.y-461)/20),0,5);
    const y = 461+value*20;
    place(470,y);
    q('[data-pg-cutline]')?.setAttribute('d',`M429 ${y} H511`);
    translate(q('[data-pg-cut-blades]'),470,y);
    meter('cut',value,`${value.toFixed(1)} cm`,value < 3 || value > 4);
  }
  function paintBaby(current) {
    if (gesture?.kind === 'wrap' || gesture?.kind === 'newborn') { place(current.x,current.y); return; }
    if (game.freshTowel || game.areas?.length >= 3) return;
    place(current.x,current.y);
    if (!gesture) return;
    const wet = new Set(game.areas ?? []);
    paintCoverage(gesture.points,newbornTargets,wet,'data-pg-droplets');
    meter('areas',wet.size,`${wet.size}/3`);
  }
  function update(current, type) {
    switch (id) {
      case 'mark-site': paintMark(current); break;
      case 'antisepsis': paintSwab(current); break;
      case 'trocar-insert': {
        const progress = round(trocarTravel(current.x)*100,1);
        const depth = round(bound(trocarDepth(current))*100,1);
        place(current.x,current.y);
        const caution = depth < 15 || depth > 40;
        meter('progress',progress,`${progress}%`);
        meter('depth',depth,`${depth}%`,caution);
        stage.toggleAttribute('data-motion-caution',caution);
        const tent = q('[data-pg-tent]');
        translate(tent,current.x,current.y);
        tent?.classList.toggle('pg-in-range',!caution);
        break;
      }
      case 'verify-placement': translate(hand,current.x-7,current.y-6,8); feel(current,type === 'touch'); break;
      case 'sound-uterus':
      case 'insert-iud': paintCanal(current); break;
      case 'set-flange': if (gesture?.kind === 'flange') paintFlange(current); break;
      case 'trim-threads': if (Math.abs(current.x-470) < 170) paintTrim(current); break;
      case 'newborn-warm-dry': paintBaby(current); break;
    }
  }
  function resetVisual() {
    if (pose) tool?.setAttribute('transform',pose);
    for (const {node,attributes} of scratch) for (const [name,value] of attributes) node.setAttribute(name,value);
    stage.removeAttribute('data-motion-caution');
    for (const {node,progress,value,start,initial} of originalMeters) {
      delete node.dataset.caution;
      progress.value = start;
      value.textContent = initial;
    }
    for (const mark of canvas.querySelectorAll('.pg-region-touched')) mark.classList.remove('pg-region-touched');
    ink?.removeAttribute('d');
  }
  function capture(event) {
    try { canvas.setPointerCapture(event.pointerId); } catch { /* Pointer already ended. */ }
  }
  function stopGesture() {
    const current = gesture;
    gesture = undefined;
    pinch = undefined;
    canvas.classList.remove('pg-dragging');
    return current;
  }
  function runInput(input, command = 'canvas') {
    if (!input) { resetVisual(); return; }
    emit(input,command);
  }
  function startsAtInstrument(point) {
    if (id === 'trocar-insert') {
      const x = 500+(game.progress ?? 0)*130;
      return distance(point,[x-27,trocarLine(game.progress ?? 0)]) <= 83;
    }
    if (id === 'sound-uterus' || id === 'insert-iud') {
      const progress = id === 'sound-uterus' ? (game.depthCm ?? 0)/7 : game.progress ?? 0;
      const [x,y] = canalPoint(bound(progress));
      return distance(point,[x-3,y+22]) <= 88;
    }
    if (id === 'antisepsis' && game.dry) return distance(point,[432+(game.progress ?? 0)*238,390]) <= 110;
    return true;
  }
  canvas.addEventListener('pointerdown',event => {
    if (event.button !== 0) return;
    const current = coordinates(event);
    const grip = event.target.closest('[data-pg-grip]')?.dataset.pgGrip;
    if (gesture) {
      if (id === 'set-flange' && gesture.kind === 'arms') {
        pinch = {pointer:event.pointerId, point:current, spread:distance(current,pointId(gesture.points.at(-1)))};
        capture(event);
      }
      return;
    }
    if (!event.isPrimary || (id === 'set-flange' && !grip) || !startsAtInstrument(current)) return;
    if (id === 'newborn-warm-dry' && !grip && game.areas?.length >= 3 && distance(current,newbornTargets.body) > newbornTargets.body[2]) return;
    gesture = { pointer:event.pointerId, points:[current], started:performance.now(), kind:grip };
    capture(event);
    canvas.classList.add('pg-dragging');
    update(current,event.pointerType);
  },options);
  canvas.addEventListener('pointermove',event => {
    const current = coordinates(event);
    if (!gesture) {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') update(current,event.pointerType);
      return;
    }
    if (pinch?.pointer === event.pointerId) pinch.point = current;
    else if (event.pointerId !== gesture.pointer) return;
    else if (distance(current,pointId(gesture.points.at(-1))) >= 2) gesture.points.push(current);
    update(gesture.points.at(-1),event.pointerType);
    if (pinch && distance(pinch.point,pointId(gesture.points.at(-1))) <= pinch.spread * .66) {
      stopGesture(); runInput({command:'fold'}); return;
    }
    if (id === 'insert-iud' && workbench.pause !== 'ready' && pathProgress(current) >= .5) {
      const input = miniGameGestureInput(id,gesture.points,game,performance.now()-gesture.started);
      if (input && !input.offPath) { stopGesture(); runInput(input); }
    }
  },options);
  canvas.addEventListener('pointerup',event => {
    if (!gesture || (event.pointerId !== gesture.pointer && event.pointerId !== pinch?.pointer)) return;
    const current = coordinates(event);
    const {kind,points,started} = stopGesture();
    points.push(current);
    const moved = distance(current,pointId(points[0])) > 11;
    if (id === 'verify-placement') {
      feel(current,event.pointerType === 'touch');
      if (palpation.size > (game.ends?.length ?? 0)) runInput({ends:[...palpation]});
      return;
    }
    if (id === 'mark-site') {
      paintMark(current);
      const input = miniGameGestureInput(id,points,game,performance.now()-started);
      if (input.proximalCm >= 8 && input.proximalCm <= 10 && input.posteriorCm >= 3 && input.posteriorCm <= 5) animate('pg-stamping',input,'canvas');
      else runInput(input);
      return;
    }
    if (id === 'set-flange') {
      if (kind === 'arms') { if (moved) runInput({command:'fold'}); return; }
      const input = miniGameGestureInput(id,points,game,performance.now()-started);
      if (game.folded && Math.abs(input.value-workbench.soundedCm) < .11) runInput({command:'lock',flangeCm:workbench.soundedCm});
      else runInput(input);
      return;
    }
    if (id === 'trim-threads') {
      if (Math.abs(current.x-470)>104) { resetVisual(); return; }
      const cutCm = bound(round((current.y-461)/20),0,5);
      if (cutCm >= 3 && cutCm <= 4) animate('pg-snipping',{command:'snip',cutCm},'canvas');
      else runInput({command:'snip',cutCm});
      return;
    }
    if (id === 'newborn-warm-dry') {
      if (kind === 'wrap') { runInput(moved && distance(current,newbornTargets.body) <= 106 ? {command:'replace-towel'} : null); return; }
      if (kind === 'newborn' && moved) {
        if (distance(current,skinTarget) <= skinTarget[2] && game.breathing) animate('pg-skin-settling',{command:'skin-to-skin'},'canvas');
        else runInput(distance(current,skinTarget) <= skinTarget[2] ? {command:'skin-to-skin'} : null);
        return;
      }
      if (!moved && distance(current,newbornTargets.body) <= 57 && !game.breathing) { runInput({command:'breath-count'}); return; }
      if (game.areas?.length >= 3) return;
    }
    if (id === 'antisepsis' && game.dry && !moved) { resetVisual(); return; }
    const input = miniGameGestureInput(id,points,game,performance.now()-started);
    runInput(input);
  },options);
  canvas.addEventListener('pointercancel',() => { stopGesture(); resetVisual(); },options);
  canvas.addEventListener('pointerleave',() => {
    if (gesture) return;
    if (id === 'verify-placement' && palpation.size > (game.ends?.length ?? 0)) runInput({ends:[...palpation]});
    else resetVisual();
  },options);
  return { palpation };
}
