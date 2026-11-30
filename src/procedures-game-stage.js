import { procedureStages } from './procedures-games.js';
import { bindProcedureCanvas, bound, canalPoint, newbornTargets, rod, round, scrub, pathIud, trocarLine } from './procedures-hand-gestures.js';
export { miniGameGestureInput } from './procedures-hand-gestures.js';

const translated = (language, values) => values[language === 'en' ? 1 : 0];
const escape = (value = '') => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const board = { implant: 'arm', iud: 'iud', apn: 'apn' };
const gestureIds = new Set(['mark-site', 'antisepsis', 'trocar-insert', 'verify-placement', 'sound-uterus',
  'set-flange', 'insert-iud', 'trim-threads', 'newborn-warm-dry']);
function marker(x, y, radius, checked = false, details = '') {
  return `<circle class="pg-marker${checked ? ' pg-marker-checked' : ''}" cx="${x}" cy="${y}" r="${radius}" ${details}/>`;
}
const labelAt = (x, y, label, anchor = 'start') => `<text class="pg-svg-label" x="${x}" y="${y}" text-anchor="${anchor}">${escape(label)}</text>`;
const sprite = (asset, x, y, size = 132, rotation = 0, offsetX = 0, offsetY = 0, grip = '') =>
  `<g class="pg-tool" data-pg-tool data-offset-x="${offsetX}" data-offset-y="${offsetY}" data-rotation="${rotation}" transform="translate(${x + offsetX} ${y + offsetY}) rotate(${rotation})" ${grip ? `data-pg-grip="${grip}"` : ''}><image href="/art/proc-tool-${asset}.webp" x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}"/></g>`;
const guide = (path, extra = '') => `<path class="pg-guide" d="${path}" ${extra}/>`;

function armArt(id, game, T) {
  if (id === 'mark-site') {
    const x = 250 + (game.proximalCm ?? 6) * (250 / 9);
    const y = 289 + (game.posteriorCm ?? 2) * 25;
    return `${guide('M250 380V289H515')}
      ${marker(250,380,15)}<g class="pg-ink-stamp" data-pg-stamp transform="translate(${x} ${y})"><circle r="8"/><circle r="17"/></g><path class="pg-caliper" data-pg-caliper d="M250 ${y} H${x} V289"/>
      ${labelAt(253,474,T('Epikondilus medial','Medial epicondyle'),'middle')}
      ${labelAt(512,261,T('Alur biseps–triseps','Biceps–triceps sulcus'),'middle')}
      ${sprite('marker',x,y,138,-90,-54)}`;
  }
  if (id === 'antisepsis') {
    if (game.dry) return `${guide('M431 390H670')}${marker(670,390,22)}
      <ellipse class="pg-wheal" data-pg-wheal cx="650" cy="391" rx="${2+(game.progress ?? 0)*31}" ry="${1+(game.progress ?? 0)*13}"/>
      ${sprite('syringe',432+(game.progress ?? 0)*238,390,172,90)}`;
    const wet = game.sectors?.length === 4;
    return `${guide('M500 316C582 316 582 443 500 443C415 443 415 316 500 316Z')}
      <g class="pg-swab-wash${wet ? ' pg-evaporating' : ''}">
      ${Object.entries(scrub).map(([key,[x,y]]) => `<circle class="pg-wet-region${game.sectors?.includes(key) ? ' pg-was-touched' : ''}" data-pg-swab-region="${key}" cx="${x}" cy="${y}" r="40"/>`).join('')}
      <path class="pg-wash-stroke" data-pg-paint/></g>
      ${sprite('antiseptic-swab',483,362,125)}`;
  }
  if (id === 'trocar-insert') {
    const travel = game.progress ?? 0;
    const x = 500 + travel*130;
    const y = trocarLine(travel) + ((game.depth ?? .25)-.25)*109;
    return `<path class="pg-depth-band" d="M500 389L630 373" />
      ${guide('M500 389L630 373')}${marker(500,389,21)}${marker(630,373,24,game.progress === 1)}
      ${labelAt(560,318,T('Lapisan subdermal','Subdermal layer'),'middle')}
      <g class="pg-tent" data-pg-tent transform="translate(${x} ${y})"><path d="M-30 3 Q0 -25 35 -4"/><ellipse rx="24" ry="11"/></g>
      ${sprite('implant-applicator',x,y,170,90,-57)}`;
  }
  return `${guide('M500 389L612 375')}${Object.entries(rod)
    .map(([key,[x,y]]) => marker(x,y,28,game.ends?.includes(key),`data-pg-rod-end="${key}"`)).join('')}
    <g class="pg-hand" data-pg-hand transform="translate(559 388)"><image href="/art/proc-tool-hand-palpate.webp" x="-9" y="-8" width="141" height="141"/></g>`;
}

function iudArt(id, game, bench, T) {
  if (id === 'set-flange') {
    const flange = 285 + ((game.flangeCm ?? 6)-5.5)/3.5*390;
    const target = 285 + ((bench.soundedCm ?? 7)-5.5)/3.5*390;
    return `<rect class="pg-instrument-panel" x="185" y="122" width="588" height="357" rx="26"/>
      ${guide('M285 314H675')}${marker(target,314,24,game.locked)}
      ${[0,1,2,3,4,5,6,7].map(n => `<path class="pg-ruler-tick" d="M${285+n*390/7} 302v24"/>`).join('')}
      ${labelAt(285,393,'5.5 cm','middle')}${labelAt(target,255,'7.0 cm','middle')}${labelAt(675,393,'9 cm','middle')}
      ${sprite('iud-inserter',461,312,276,90)}
      <line class="pg-flange" x1="${flange}" y1="267" x2="${flange}" y2="361"/>
      <line class="pg-flange pg-flange-touch" data-pg-grip="flange" x1="${flange}" y1="242" x2="${flange}" y2="385"/>
      ${game.folded ? '<path class="pg-iud" d="M689 278v70m0-69-11 30m11-30 11 30"/>' : '<g data-pg-grip="arms"><path class="pg-iud" d="M689 278v70m-29-70h58"/><rect class="pg-touch-target" x="645" y="233" width="114" height="95"/></g>'}`;
  }
  if (id === 'trim-threads') {
    const cutCm = game.cutCm ?? 1.5;
    const y = 461 + cutCm*20;
    return `${marker(470,460,14)}${guide('M424 521h106')}
      <path class="pg-thread pg-thread-body" d="M465 462q-3 29 1 61m2-62q7 28 7 62"/>
      <path class="pg-thread pg-thread-tail" d="M466 523q1 17 6 32m3-32 1 30"/>
      <path class="pg-cutline" data-pg-cutline d="M429 ${y} H511"/>
      ${labelAt(550,471,T('Ostium luar','External os'))}${labelAt(542,529,'3.0 cm')}
      ${sprite('scissors',470,y,140,-18,50,-17)}
      <g class="pg-cut-blades" data-pg-cut-blades transform="translate(470 ${y})"><path d="M-31 -18L5 0"/><path d="M-31 18L5 0"/></g>`;
  }
  const isSound = id === 'sound-uterus';
  const instrument = isSound ? 'uterine-sound' : 'iud-inserter';
  const progress = isSound ? (game.depthCm ?? 0)/7 : game.progress ?? (bench.pause === 'ready' ? .5 : 0);
  const [x,y] = canalPoint(bound(progress));
  return `${guide(pathIud)}${marker(470,460,15)}<circle class="pg-stop-ring" cx="512" cy="155" r="26"/>
    ${labelAt(560,160,T('Fundus · 7,0 cm','Fundus · 7.0 cm'))}${labelAt(513,477,T('Ostium luar','External os'))}
    ${sprite(instrument,x,y,174,0,-5,54)}
    ${isSound ? '' : '<g class="pg-release-iud" transform="translate(512 155)"><path class="pg-iud" d="M0 0v69"/><path class="pg-iud pg-arm-left" d="M0 0h-27"/><path class="pg-iud pg-arm-right" d="M0 0h27"/></g>'}`;
}

function newbornArt(game, T) {
  const dried = game.areas?.length >= 3;
  const swaddled = game.freshTowel;
  return `${Object.entries(newbornTargets).map(([id,[x,y,radius]]) => {
    const wet = !game.areas?.includes(id);
    return `<g class="pg-droplets${wet ? '' : ' pg-was-touched'}" data-pg-droplets="${id}" transform="translate(${x} ${y})">
      <path d="M0-23Q-25 14-13 21 0 34 12 21Q25 14 0-23Z"/><path transform="translate(31 20) scale(.68)" d="M0-23Q-25 14-13 21 0 34 12 21Q25 14 0-23Z"/>
      <circle class="pg-touch-target" r="${radius}"/></g>`;
  }).join('')}
    ${!game.breathing ? '<circle class="pg-breath-ring" cx="411" cy="275" r="37"/>' : marker(411,275,22,true)}
    ${swaddled ? `<image href="/art/proc-tool-maternal-trainer.webp" class="pg-maternal-trainer" x="610" y="171" width="306" height="327"/>
      <ellipse class="pg-skin-target" cx="762" cy="268" rx="94" ry="70"/>
      ${sprite('newborn-wrap',408,278,265,10,0,0,'newborn')}
      <image href="/art/proc-tool-skin-contact.webp" class="pg-skin-final" x="674" y="189" width="177" height="194"/>
      ${labelAt(761,529,T('Dada ibu','Mother’s chest'),'middle')}`
      : dried ? `${sprite('baby-blanket',127,320,172,0,0,0,'wrap')}${labelAt(123,434,T('Kain kering','Dry wrap'),'middle')}`
      : `${sprite('warm-towel',116,320,162)}${labelAt(116,426,T('Kain hangat','Warm towel'),'middle')}`}`;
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

function keyboard(T, options) {
  return `<details class="pg-keyboard"><summary>${T('Kontrol keyboard','Keyboard controls')}</summary><div class="pg-keyboard-body">${options}</div></details>`;
}

function armControls(id, game, T) {
  if (id === 'mark-site') return `<div class="pg-readouts pg-readouts-paired">
    ${readout(T('Jarak proksimal','Proximal distance'),game.proximalCm ?? 6,12,`${game.proximalCm ?? 6} cm`,'proximal')}
    ${readout(T('Jarak posterior','Posterior distance'),game.posteriorCm ?? 2,6,`${game.posteriorCm ?? 2} cm`,'posterior')}</div>
    ${keyboard(T,`${ranger('proximalCm',T('Jarak proksimal dari epikondilus','Proximal to epicondyle'),game.proximalCm ?? 6,0,12,.5,' cm')}
    ${ranger('posteriorCm',T('Jarak posterior dari alur','Posterior to sulcus'),game.posteriorCm ?? 2,0,6,.5,' cm')}
    ${control('mark',T('Tandai titik','Mark the site'))}`)}`;
  if (id === 'antisepsis') {
    const coverage = (game.sectors?.length ?? 0)*25;
    if (game.dry) {
      const percent = round((game.progress ?? 0)*100,1);
      return `<div class="pg-readouts pg-readouts-paired">${readout(T('Gerak plunger','Plunger travel'),percent,100,`${percent}%`,'plunger')}
        ${readout(T('Laju tekanan','Plunger speed'),0,1.3,T('Perlahan','Steady'),'speed')}</div>
        ${keyboard(T,ranger('plunger',T('Geser plunger','Slide the plunger'),percent,0,100,5,'%'))}`;
    }
    const sectors = [['top',T('Atas','Top')],['right',T('Kanan','Right')],['bottom',T('Bawah','Bottom')],['left',T('Kiri','Left')]];
    return `${readout(T('Cakupan antisepsis','Antisepsis coverage'),coverage,100,`${coverage}%`,'coverage')}
      ${coverage === 100 ? `<p class="pg-measurement" role="status">${T('Antiseptik sedang mengering…','Antiseptic is drying…')}</p>` : ''}
      ${keyboard(T,sectors.map(([key,name]) => control('swab-'+key,name,game.sectors?.includes(key),game.sectors?.includes(key))).join(''))}`;
  }
  if (id === 'trocar-insert') {
    const percent = round((game.progress ?? 0)*100,1);
    const depth = round((game.depth ?? .25)*100,1);
    return `<div class="pg-readouts pg-readouts-paired">${readout(T('Jarak tempuh aplikator','Applicator advance'),percent,100,`${percent}%`,'progress')}
      ${readout(T('Kedalaman simulasi','Simulated depth'),depth,100,`${depth}%`,'depth')}</div>
      ${keyboard(T,`${ranger('depth',T('Kedalaman pada model','Trainer depth'),depth,0,100,5,'%')}
      ${ranger('progress',T('Geser aplikator','Slide the applicator'),percent,0,100,5,'%')}`)}`;
  }
  const ends = game.ends ?? [];
  return `${readout(T('Ujung teraba','Ends felt'),ends.length,2,`${ends.length}/2`,'ends')}
    ${control('verify',T('Konfirmasi kedua ujung teraba','Confirm both ends are palpable'),ends.length < 2)}
    ${keyboard(T,`${control('palpate-near',T('Raba ujung dekat','Feel the near end'),false,ends.includes('near'))}
      ${control('palpate-far',T('Raba ujung jauh','Feel the far end'),false,ends.includes('far'))}`)}`;
}

function iudControls(id, game, bench, T) {
  if (id === 'sound-uterus') return `
    ${readout(T('Skala sonde pada model','Trainer sound reading'),game.depthCm ?? 0,10.5,`${(game.depthCm ?? 0).toFixed(1)} cm`,'sound')}
    ${keyboard(T,`${ranger('depthCm',T('Geser sonde','Slide the sound'),game.depthCm ?? 0,0,10.5,.1,' cm')}
    ${control('measure',T('Baca kedalaman','Read the depth'))}`)}`;
  if (id === 'set-flange') return `
    <p class="pg-measurement">${T('Kedalaman tercatat','Recorded depth')} <strong>${Number.isFinite(bench.soundedCm) ? bench.soundedCm.toFixed(1)+' cm' : '—'}</strong></p>
    ${readout(T('Penanda biru','Blue flange'),game.flangeCm ?? 6,9,`${(game.flangeCm ?? 6).toFixed(1)} cm`,'flange')}
    ${keyboard(T,`${control('fold',T('Lipat kedua lengan T','Fold both T arms'),false,game.folded ?? false)}
    ${ranger('flangeCm',T('Posisi penanda biru','Blue flange position'),game.flangeCm ?? 6,5.5,9,.1,' cm')}
    ${control('lock',T('Kunci penanda','Lock the flange'),!game.folded)}`)}`;
  if (id === 'insert-iud') {
    const percent = round((game.progress ?? 0)*100,1);
    const blocked = ['requested','stopped'].includes(bench.pause);
    return `${readout(T('Jarak tempuh inserter','Inserter advance'),percent,100,`${percent}%`,'progress')}
      ${blocked || percent === 100 ? '' : keyboard(T,ranger('progress',T('Geser inserter','Slide the inserter'),percent,0,100,5,'%'))}`;
  }
  return `${readout(T('Jarak dari ostium luar','Distance from external os'),game.cutCm ?? 1.5,5,`${(game.cutCm ?? 1.5).toFixed(1)} cm`,'cut')}
    ${keyboard(T,`${ranger('cutCm',T('Jarak potong dari ostium luar','Distance from external os'),game.cutCm ?? 1.5,0,5,.1,' cm')}
    ${control('snip',T('Potong benang','Snip the threads'))}`)}`;
}

function newbornControls(game, T) {
  const areas = game.areas ?? [];
  const breaths = game.breathCount ?? (game.breathing ? 3 : 0);
  const moves = [['head',T('Keringkan kepala','Dry the head')],['body',T('Keringkan badan','Dry the body')],['legs',T('Keringkan tungkai','Dry the legs')]];
  return `<div class="pg-readouts pg-readouts-paired">${readout(T('Area kering','Areas dried'),areas.length,3,`${areas.length}/3`,'areas')}
    ${readout(T('Gerak dada teramati','Chest rises observed'),breaths,3,`${breaths}/3`)}</div>
    ${keyboard(T,`${moves.map(([key,name]) => control('dry-'+key,name,areas.includes(key))).join('')}
    ${control('breath-count',T('Amati satu gerak dada','Observe one chest rise'),game.breathing ?? false)}
    ${control('replace-towel',T('Ganti kain basah','Replace wet towel'),areas.length < 3 || game.freshTowel)}
    ${control('skin-to-skin',T('Dekatkan bayi ke dada ibu','Place baby on the mother’s chest'),!game.freshTowel || !game.breathing)}`)}`;
}

function cueFor(id, game, T) {
  const cues = {
    'mark-site': T('Geser pena untuk mengukur, lalu ketuk untuk menandai lokasi.','Move the pen to measure, then tap to mark the site.'),
    antisepsis: game.dry ? T('Geser plunger perlahan dari kiri ke kanan.','Glide the plunger slowly from left to right.') : T('Usap dari tengah ke luar untuk membasahi keempat area.','Swab from the centre out to cover all four areas.'),
    'trocar-insert': T('Seret aplikator menyusuri jalur di bawah kulit.','Drag the applicator along the subdermal guide.'),
    'verify-placement': T('Gerakkan jari di atas kedua ujung batang implan.','Glide the finger over both ends of the rod.'),
    'sound-uterus': T('Majukan sonde dari ostium luar sampai batas fundus.','Advance the sound from the external os to the fundal stop.'),
    'set-flange': game.folded ? T('Geser penanda biru hingga terkunci di kedalaman tercatat.','Slide the blue flange until it locks at the recorded depth.') : T('Cubit atau sapukan lengan T ke tengah untuk melipatnya.','Pinch or sweep the T-arms towards the centre to fold them.'),
    'insert-iud': T('Majukan inserter perlahan. Berhenti jika Ibu Nisa meminta jeda.','Advance the inserter gently. Stop if Nisa asks for a pause.'),
    'trim-threads': T('Gerakkan gunting sepanjang benang, lalu ketuk atau geser ke garis potong.','Move the scissors along the threads, then tap or swipe to the trim line.'),
    'newborn-warm-dry': game.freshTowel ? T('Setelah menilai napas, letakkan dada bayi di atas dada ibu. Selimuti punggung bayi.','After checking breathing, place the baby chest-to-chest and cover the baby’s back.')
      : game.areas?.length >= 3 ? T('Seret kain kering ke bayi. Ketuk penanda dada untuk mencatat gerak napas.','Drag the dry wrap to the baby. Tap the chest marker to log a chest rise.')
      : T('Sapukan kain. Ketuk penanda dada untuk mencatat gerak napas.','Wipe with the towel. Tap the chest marker to log a chest rise.'),
  };
  return cues[id];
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
  const leading = cueFor(id,game,T);
  const release = id === 'insert-iud' && !blocked && workbench.pause === 'ready' && game.progress === 1;
  return `<section class="pg-game" data-pg-stage="${id}" data-state="${blocked ? 'paused' : 'ready'}" aria-label="${escape(title)}">
    <figure class="pg-stage"><div class="pg-board">
      <svg viewBox="0 0 960 600" class="pg-canvas" ${blocked ? '' : 'data-pg-canvas'} role="img" aria-label="${escape(title)}">
        <image class="pg-stage-art" href="/art/proc-stage-${board[stationId]}.webp" x="0" y="0" width="960" height="600" preserveAspectRatio="none"/>
        ${art}
      </svg>
      ${release ? `<div class="pg-release-trigger">${control('release',T('Lepaskan IUD','Release the IUD'))}</div>` : ''}</div>
      <figcaption>${escape(blocked ? T('Tanggapi permintaan jeda sebelum menyentuh alat.','Respond to the pause request before moving the instrument.') : leading)}</figcaption>
    </figure>
    <div class="pg-controls">${controls}</div>
  </section>`;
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
  let effectTimer;
  const emit = (input,command,keyboard = false) => onInput(id,input,{command,value:id,keyboard,mini:true});
  function animate(effect,input,command,keyboard = false) {
    if (effectTimer) return;
    stage.classList.add(effect);
    effectTimer = setTimeout(() => { effectTimer = null; emit(input,command,keyboard); }, 360);
  }
  binding.signal.addEventListener('abort',() => clearTimeout(effectTimer),{once:true});
  const feedback = {
    fast:stage.ownerDocument.documentElement.lang === 'en' ? 'Too fast' : 'Terlalu cepat',
    steady:stage.ownerDocument.documentElement.lang === 'en' ? 'Steady' : 'Perlahan',
  };
  const hands = bindProcedureCanvas(stage,{signal:binding.signal,emit,workbench,feedback,animate});
  if (id === 'antisepsis' && !game.dry && game.sectors?.length === 4) {
    effectTimer = setTimeout(() => { effectTimer = null; emit({command:'dry'},'dry'); },860);
  }
  stage.addEventListener('click',event => {
    const button = event.target.closest('[data-pg-command]');
    if (!button || button.disabled || effectTimer) return;
    const command = button.dataset.pgCommand;
    const keyboard = event.detail === 0;
    if (command.startsWith('swab-')) emit({command:'wipe',sectors:[command.slice(5)]},command,keyboard);
    else if (command === 'verify') emit({command,ends:[...(hands?.palpation ?? [])]},command,keyboard);
    else if (command === 'release') animate('pg-releasing',{command},command,keyboard);
    else if (command === 'snip' && game.cutCm >= 3 && game.cutCm <= 4) animate('pg-snipping',{command},command,keyboard);
    else emit({command},command,keyboard);
  },opts);
  stage.addEventListener('input',event => {
    const input = event.target.closest('[data-pg-ranger]');
    if (!input) return;
    const output = stage.querySelector(`[data-pg-range-output="${input.dataset.pgRanger}"]`);
    const reading = input.value+input.dataset.pgUnit;
    input.setAttribute('aria-valuetext',reading);
    if (output) output.textContent = reading;
  },opts);
  stage.addEventListener('change',event => {
    const input = event.target.closest('[data-pg-ranger]');
    if (!input || effectTimer) return;
    const key = input.dataset.pgRanger;
    const value = key === 'depth' ? Number(input.value)/100 : Number(input.value);
    const data = key === 'plunger' ? {command:'inject',progress:value/100,speed:.4}
      : key === 'progress' && id === 'trocar-insert' ? {progress:value/100,depth:game.depth ?? .25,steady:.9}
      : key === 'progress' && id === 'insert-iud' ? {progress:value/100,speed:.4}
      : {command:'adjust',key,value};
    emit(data,key,input.matches(':focus-visible'));
  },opts);
}

export function focusMiniGameStage(root, focus) {
  if (!root || (focus && (!focus.mini || !focus.keyboard))) return false;
  const stage = root.querySelector('.pg-game');
  if (!stage) return false;
  const controls = [...stage.querySelectorAll('[data-pg-command]:not(:disabled),[data-pg-ranger]')];
  const exact = controls.find(element => focus && (element.dataset.pgCommand === focus.command || element.dataset.pgRanger === focus.command));
  const target = exact || stage.querySelector('.pg-keyboard summary') || controls[0];
  if (!target) return false;
  const details = exact?.closest('.pg-keyboard');
  if (details) details.open = true;
  target.focus({ preventScroll: true });
  return true;
}
