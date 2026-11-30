const artDimensions = {
  'nurses-station':[1672,941], 'exam-room':[1672,941], 'skills-lab':[1672,941], room:[1536,1024],
  'room-neuro-clinic':[1440,810], 'room-antenatal':[1440,810], 'room-eye-ent':[1440,810], 'room-consultation':[1440,810],
  'kit-implant':[641,614], 'kit-iud':[641,614], 'kit-apn':[641,613],
  bayu:[361,492], dewi:[364,475], dimas:[374,491], sari:[360,498], nisa:[366,494], lila:[363,492],
  'nisa-pause':[459,630], 'nisa-reassured':[459,630],
};

const plates = {
  'acuity':'acuity',
  'visual-acuity-left':'acuity', 'visual-acuity-right':'acuity',
  'light-reflex':'eyes', 'swinging-light':'eyes',
  'close-eyes':'closed', 'puff-cheeks':'cheeks', 'face-touch':'closed',
  'tongue-look':'tongue', 'tongue-out':'tongue', 'tongue-strength':'tongue',
  'hearing-screen':'hearing', rinne:'hearing', weber:'hearing',
};
const knownPlates = new Set(['acuity','brows','cheeks','closed','eyes','hearing','smile','tongue']);
const cast = new Set(['hendra','maya','nadia','tari','bima','clara']);
const base = import.meta.env?.BASE_URL || '/';
const path = name => name ? `${base}art/${name}.webp` : '';
const dimensions = name => artDimensions[name] ?? [768,512];
const stationKey = encounter => encounter.stationId || encounter.id;

export function roomArtFor(encounter) {
  if (encounter.background) return encounter.background;
  if (encounter.kind === 'procedure') return 'skills-lab';
  return stationKey(encounter) === 'cranial' && !encounter.sprite ? 'room' : 'exam-room';
}

export function stationDepartment(L, encounter) {
  if (encounter.roomEn) return L(encounter.room, encounter.roomEn);
  if (encounter.kind === 'procedure') return L('Lab Keterampilan','Skills lab');
  if (encounter.track === 'obgyn') return L('Poli Obstetri dan Ginekologi','Obstetrics and gynaecology clinic');
  return L('Poli Saraf','Neurology clinic');
}

export function patientArtFor(encounter, attempt) {
  const {sprite} = encounter;
  const pose = attempt?.reaction?.pose;
  const pause = attempt?.workbench?.pause;
  if (sprite === 'nisa') {
    if (pause === 'requested') return 'nisa-pause';
    if (pause === 'stopped' || pause === 'ready') return 'nisa-reassured';
  }
  if (encounter.id === 'motor-reflex' || sprite === 'mira') {
    const variant = {effort:'effort',hand:'effort',reflex:'turn',stand:'turn',speak:'speak'};
    return `mira-${variant[pose] || 'neutral'}`;
  }
  if (!cast.has(sprite)) return sprite || '';
  const closing = ['thank','finish-explain','closure'].includes(attempt?.reaction?.action);
  const expression = {speak:'speak',cue:'cue',uncomfortable:'cue',reassured:'reassured'};
  return `${sprite}-${closing ? 'reassured' : expression[pose] || 'neutral'}`;
}

export function renderStationProgress({L}, {result,timed}) {
  if (timed || !result.total) return '';
  return `<div id="station-progress" class="station-progress">
    <label for="station-progress-meter">${L('Progres checklist','Checklist progress')}</label>
    <progress id="station-progress-meter" value="${result.completed}" max="${result.total}"></progress>
    <span class="numerals" aria-hidden="true">${result.completed}/${result.total}</span>
  </div>`;
}

export function patientRoute({L,icon}, source = 'local') {
  const live = source === 'ai';
  const label = live ? L('Jawaban AI','AI reply') : L('Jawaban lokal','Local reply');
  return `<span id="patient-route" class="patient-route" data-source="${live ? 'ai' : 'local'}">${icon(live ? 'cloud' : 'book-open')}${label}</span>`;
}

export function cranialPlate(stationId, reaction) {
  if (stationId !== 'cranial' || !reaction?.action) return '';
  const key = Object.hasOwn(plates,reaction.action) ? plates[reaction.action] : reaction.pose;
  return knownPlates.has(key) ? key : '';
}

export function artImage(name, attributes = '', fallback = '') {
  const [width,height] = dimensions(name);
  return `<img ${attributes} alt="" width="${width}" height="${height}" data-art="${name}" data-fallback="${path(fallback)}"${name ? ' src="'+path(name)+'"' : ''}>`;
}

export function updateArt(element, name, fallback = '') {
  if (element.dataset.art === name) return false;
  element.dataset.art = name;
  element.dataset.fallback = path(fallback);
  delete element.dataset.failed;
  element.hidden = !name;
  if (name) {
    [element.width,element.height] = dimensions(name);
    element.src = path(name);
  } else {
    element.removeAttribute('src');
  }
  return true;
}

export function recordedFindings(station, attempt, result, field) {
  const actions = station.groups.flatMap(group => group.actions);
  const knownActions = new Map(actions.map(row => [row.id,row]));
  const credited = new Set(result.groups.flatMap(group => group.rows.flatMap(row => row.credited)));
  const latest = new Map(result.groups.flatMap(group => group.rows.flatMap(row => row.evidence.filter(event => !event.violations.length)
    .map(event => [event.actionId,event]))));
  const order = new Map(result.timeline.map((event,index) => [event.id,index]));
  const readings = new Map();
  for (const [index,record] of (attempt.log || []).entries()) {
    const actionId = record.actionId || record.key;
    const row = knownActions.get(actionId);
    if (row && !credited.has(actionId)) continue;
    // The primary log keeps a first attempt; the ledger distinguishes a later credited retake.
    const verified = latest.get(actionId);
    const write = verified || record;
    const text = (row && field(row,'observation')) || write.text;
    if (!text) continue;
    const position = order.get(verified?.id) ?? index;
    if (row?.side) {
      const key = actionId.slice(0,-(row.side.length+1));
      const title = field(row,'label').split(' · ')[0];
      const comparison = readings.get(key) || {title,sides:{},position};
      comparison.sides[row.side] = text;
      comparison.position = Math.max(comparison.position,position);
      readings.set(key,comparison);
    } else {
      readings.set(actionId ?? 'log-'+index,{title:(row && field(row,'label')) || write.title || '',text,position});
    }
  }
  return [...readings.values()].sort((a,b) => a.position-b.position);
}
