import { choiceBar, control, done, esc, feedback, finding, instrument, panel, phrase, prepMessage, recording, rowLabel, sideControls, sideLabel, tryAction } from './base.js';

const arms = {
  reflex: [
    ['biceps', 'Biseps · C5–C6', 'Biceps · C5–C6', [57, 42]],
    ['triceps', 'Triseps · C7', 'Triceps · C7', [70, 31]],
    ['brachioradialis', 'Brakioradialis · C5–C6', 'Brachioradialis · C5–C6', [38, 62]],
  ],
  sensory: [
    ['C5', 'Lengan atas lateral', 'Lateral upper arm', [69, 23]],
    ['C6', 'Ibu jari', 'Thumb', [15, 79]],
    ['C7', 'Jari tengah', 'Middle finger', [44, 87]],
    ['C8', 'Jari kelingking', 'Little finger', [73, 82]],
    ['T1', 'Sisi medial lipat siku', 'Medial elbow crease', [59, 43]],
  ],
  power: [
    ['shoulder-abduction', 'C5–C6', [68, 19]],
    ['elbow-flexion', 'C5–C6', [76, 43]],
    ['elbow-extension', 'C7', [48, 32]],
    ['wrist-extension', 'C6–C7', [25, 56]],
    ['wrist-flexion', 'C7–C8', [52, 58]],
    ['finger-extension', 'C7–C8', [38, 76]],
    ['finger-abduction', 'T1', [75, 80]],
    ['thumb-abduction', 'T1', [16, 82]],
    ['grip', 'C8–T1', [55, 90]],
  ],
};

const legs = {
  reflex: [
    ['patellar', 'Patela · L3–L4', 'Patellar · L3–L4', [42, 46]],
    ['achilles', 'Achilles · S1–S2', 'Achilles · S1–S2', [48, 73]],
    ['plantar', 'Respons plantar', 'Plantar response', [65, 90]],
  ],
  sensory: [
    ['L2', 'Paha anterior', 'Anterior thigh', [53, 25]],
    ['L3', 'Lutut medial', 'Medial knee', [40, 46]],
    ['L4', 'Pergelangan medial', 'Medial ankle', [41, 72]],
    ['L5', 'Punggung ibu jari kaki', 'Dorsal great toe', [63, 91]],
    ['S1', 'Tepi kaki dan jari kelima', 'Lateral foot and fifth toe', [80, 82]],
  ],
  power: [
    ['hip-flexion', 'L2–L3', [40, 19]],
    ['hip-extension', 'L5–S1', [65, 25]],
    ['knee-flexion', 'L5–S1', [63, 45]],
    ['knee-extension', 'L3–L4', [37, 46]],
    ['ankle-dorsiflexion', 'L4–L5', [39, 68]],
    ['ankle-plantarflexion', 'S1–S2', [64, 71]],
    ['great-toe-extension', 'L5', [62, 91]],
    ['ankle-inversion', 'L4–L5', [37, 88]],
    ['ankle-eversion', 'L5–S1', [82, 84]],
  ],
};

const modalities = [
  ['light-touch', 'Sentuhan ringan', 'Light touch'],
  ['pinprick', 'Tusuk halus', 'Pinprick'],
  ['vibration', 'Vibrasi 128 Hz', '128 Hz vibration'],
  ['joint-position', 'Posisi sendi', 'Joint position'],
];

const grades = [
  ['Tidak ada kontraksi', 'No contraction'],
  ['Kontraksi tanpa gerak sendi', 'Contraction without joint movement'],
  ['Gerak penuh dengan gravitasi dieliminasi', 'Full movement with gravity eliminated'],
  ['Gerak penuh melawan gravitasi', 'Full movement against gravity'],
  ['Gerak melawan gravitasi dan sebagian tahanan', 'Movement against gravity and some resistance'],
  ['Kekuatan normal melawan tahanan penuh', 'Normal power against full resistance'],
];
const movements = [
  ['Tidak tampak atau teraba kontraksi saat pasien berusaha.', 'No muscle activity is visible or palpable despite effort.'],
  ['Otot berkedut sedikit. Sendi tetap di tempat.', 'The muscle flickers briefly, but the joint stays still.'],
  ['Dengan lengan atau tungkai disangga, pasien mencapai seluruh rentang gerak. Ketika diminta mengangkatnya, bagian tubuh tetap di alas.', 'With the limb supported, the patient reaches the full range of motion. Asked to lift it, the limb stays on the surface.'],
  ['Pasien mengangkat anggota gerak melalui seluruh rentang. Tekanan ringan membuatnya turun.', 'The patient lifts through the full range. Light downward pressure makes the limb drop.'],
  ['Pasien dapat mempertahankan posisi melawan tahanan ringan, tetapi anggota gerak mengalah saat tahanan ditambah.', 'The patient holds the position against light resistance, but the limb gives when resistance is increased.'],
  ['Pasien mempertahankan posisi saat diberi tahanan penuh dari pemeriksa.', 'The patient holds position against the examiner’s full resistance.'],
];

function limbKind(station, state) {
  if ((station.stationId || station.id) === 'lower-limb-neuro') return 'lower';
  return state.limb === 'lower' ? 'lower' : 'upper';
}
const limbData = (station, state) => limbKind(station, state) === 'lower' ? legs : arms;
const siteAction = (site, side) => site + '-' + side;

function limbIllustration(lower) {
  return lower
    ? `<svg class="exam-diagram" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
      <path d="M95 17C81 25 77 55 88 81L98 109C91 126 92 146 102 164L102 186Q97 203 111 218Q130 229 175 224Q189 221 180 215L140 199Q123 192 128 176L145 137Q154 115 145 99L154 59Q161 24 143 19Z" />
      <path class="exam-diagram-line" d="M106 108Q121 95 137 109M112 115Q125 120 134 112M118 132Q113 154 115 173M113 200Q123 204 133 202M155 216l8 5" />
      </svg>`
    : `<svg class="exam-diagram" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
      <path d="M179 18Q206 23 202 51Q197 74 171 86L148 112Q134 136 129 156L129 170L155 188Q162 194 157 200Q151 204 142 199L134 194L147 215Q152 224 146 225Q141 226 136 221L125 207L128 227Q128 233 123 233Q117 231 117 226L111 205L109 227Q107 233 103 231Q98 228 100 219L101 201L89 217Q85 222 80 218Q77 213 81 208L91 185L80 194Q70 199 67 193Q64 189 72 184L92 169Q100 160 100 151Q101 124 114 100L141 50Q151 13 179 18Z"/>
      <path class="exam-diagram-line" d="M149 64Q160 71 174 68M126 99Q138 102 149 107M109 152Q116 156 125 155M106 173Q110 180 128 183" />
      </svg>`;
}

function numberInFinding(context, id, kind) {
  const row = context.actions.get(id);
  const value = row?.[kind];
  if (kind === 'grade') {
    return value ?? Number(finding(context, id).match(/([0-5])\s*\/\s*5/u)?.[1] || 5);
  }
  return value ?? Number(finding(context, id).match(/([0-4])\+/u)?.[1] || 2);
}

function sensorySite(context, modality, side, root) {
  const sensory = context.simulation.sensory;
  if (sensory?.side === side && sensory.dermatome === root && sensory.modalities.includes(modality)) {
    return phrase(context, 'Pasien merasakan rangsangan, tetapi lebih samar pada titik ini.', 'The patient detects the stimulus but reports it feels less sharp here.');
  }
  return phrase(context, 'Pasien merasakan rangsangan dengan jelas pada titik ini.', 'The patient detects the stimulus clearly here.');
}

function render(context) {
  const { station, state } = context;
  const lower = limbKind(station, state) === 'lower';
  const legacy = (station.stationId || station.id) === 'motor-reflex';
  const data = limbData(station, state);
  const side = state.side ?? 'right';
  const mode = state.mode ?? 'reflex';
  const supportedModes = [
    ['reflex', 'Refleks', 'Reflexes'],
    ['power', 'Miotom & kekuatan', 'Myotomes & power'],
    ...(!legacy ? [['sensory', 'Dermatom & sensasi', 'Dermatomes & sensation']] : []),
  ];
  const modality = state.modality ?? 'light-touch';
  const focussed = ['vibration', 'joint-position'].includes(modality);
  const modalityLabel = modes => modes
    .filter(([id]) => recording(context, siteAction(id, side)))
    .map(([id, idText, enText]) => control('modality-' + id, phrase(context, idText, enText), { selected: modality === id }));
  const source = mode === 'reflex'
    ? ['hammer', 'Tangan dan palu refleks', 'Hand and tendon hammer']
    : mode === 'sensory'
      ? modalities.find(([id]) => id === modality)
      : ['resistance', 'Uji gerak', 'Test movement'];
  const available = mode === 'sensory'
    ? focussed
      ? [[lower ? 'toe' : 'thumb', lower ? 'Ibu jari kaki' : 'Ibu jari tangan', lower ? 'Great toe' : 'Thumb', lower ? [61, 85] : [26, 80]]]
      : data.sensory
    : data[mode].filter(([id]) => recording(context, siteAction(id, side)));
  const limbTabs = legacy ? choiceBar(context, phrase(context, 'Anggota gerak', 'Limb'), [
    control('limb-upper', phrase(context, 'Lengan', 'Upper limb'), { selected: !lower }),
    control('limb-lower', phrase(context, 'Tungkai', 'Lower limb'), { selected: lower }),
  ]) : '';
  const modeTabs = choiceBar(context, phrase(context, 'Jenis pemeriksaan', 'Examination type'), supportedModes.map(
    ([id, idText, enText]) => control('mode-' + id, phrase(context, idText, enText), { selected: mode === id }),
  ));
  const activePower = state.power;
  const lastReflex = mode === 'reflex' && data.reflex.find(([id]) => id === state.lastPoint);
  const reflexPosition = lastReflex?.[3];
  const kick = [0, .45, 1, 1.55, 1.75][state.reflexStrength] ?? .65;
  const markers = [];
  const legend = [];
  for (const [index, entry] of available.entries()) {
    const [id, name, nameEn, coord] = entry;
    const action = siteAction(mode === 'sensory' ? modality : id, side);
    const command = 'point-' + id;
    const [x, y] = coord ?? nameEn;
    const used = mode === 'sensory' && !focussed ? state.sites?.[action]?.includes(id) || done(context, action) : done(context, action);
    const title = mode === 'power'
      ? rowLabel(context, action).split(' · ')[0] + ' (' + name + ')'
      : (mode === 'sensory' && !focussed ? id + ' · ' : '') + phrase(context, name, nameEn);
    const options = {
      visited: used,
      drop: command,
      accept: source[0],
      selected: state.lastPoint === id || activePower === action,
    };
    markers.push(control(command, index + 1, {
      ...options, className: 'exam-map-pin', position: [side === 'left' ? 100 - x : x, y],
      ariaLabel: (index + 1) + ' · ' + title,
    }));
    legend.push(control(command, (index + 1) + ' · ' + title, options));
  }
  return panel(context, phrase(context, 'Peta pemeriksaan saraf', 'Neurological examination map'),
    phrase(context, 'Pilih sisi pasien. Gunakan peta untuk menemukan titik pemeriksaan, lalu pilih titik atau seret alat ke sasaran.', 'Choose the patient’s side. Use the map to locate landmarks, then select a site or drag the instrument to its target.'),
    `${limbTabs}${sideControls(context, side)}${modeTabs}
    ${mode === 'sensory' ? choiceBar(context, phrase(context, 'Modalitas sensorik', 'Sensory modality'), modalityLabel(modalities)) : ''}
    <div class="exam-map-layout"><figure class="exam-map exam-limb ${side === 'left' ? 'exam-patient-left' : ''} ${reflexPosition && kick ? 'exam-reflex-kick' : ''}" style="--reflex-kick:${(lower ? 9 : 6) * kick * (side === 'left' ? -1 : 1)}deg">
    ${limbIllustration(lower)}${markers.join('')}
    ${reflexPosition && state.lastPoint !== 'plantar' ? `<img class="exam-hammer-swing" src="/art/equipment-tendon-hammer.webp" alt=""
      style="--point-x:${side === 'left' ? 100 - reflexPosition[0] : reflexPosition[0]}%;--point-y:${reflexPosition[1]}%">` : ''}
    <figcaption>${sideLabel(context, side)}</figcaption>
    </figure><div class="exam-actions">
    ${activePower ? `<div class="exam-grader"><h4>${esc(rowLabel(context, activePower))}</h4>
      <p>${phrase(context, 'Pilih nilai MRC berdasarkan usaha pasien.', 'Grade the observed movement using the MRC scale.')}</p>
      ${choiceBar(context, 'MRC 0–5', grades.map(([idText, enText], grade) => control('grade-' + grade,
        grade + ' · ' + phrase(context, idText, enText), { selected: state.grade === grade })))}</div>` : ''}
      ${mode === 'reflex' ? instrument('tendon-hammer') : ''}
      ${control('use-tool', phrase(context, source[1], source[2]), { source: source[0], selected: state.activeTool === source[0], className: 'exam-tool' })}
      ${legend.length ? legend.join('') : `<p>${phrase(context, 'Tidak ada titik dalam latihan ulang ini.', 'This retry has no assigned sites here.')}</p>`}
    </div></div>
`);
}

function apply(context, { id, source }) {
  const { state, station } = context;
  const data = limbData(station, state);
  const side = state.side ?? 'right';
  const mode = state.mode ?? 'reflex';
  const modality = state.modality ?? 'light-touch';
  const isFocussed = ['vibration', 'joint-position'].includes(modality);

  for (const key of ['side', 'limb', 'mode', 'modality']) {
    if (id.startsWith(key + '-')) return feedback({ ...state, [key]: id.slice(key.length + 1), lastPoint: null, power: null, activeTool: null }, id);
  }
  if (id === 'use-tool') {
    const activeTool = mode === 'reflex' ? 'hammer' : mode === 'sensory' ? modality : 'resistance';
    return feedback({ ...state, activeTool }, id, phrase(context, 'Alat siap. Pilih titik pemeriksaan.', 'The instrument is ready. Choose a site.'));
  }
  if (id.startsWith('grade-') && state.power) {
    const grade = Number(id.slice(6));
    if (!grades[grade]) return null;
    if (grade !== numberInFinding(context, state.power, 'grade')) return feedback({ ...state, grade }, id,
      phrase(context, 'Nilai itu belum sesuai dengan kemampuan gerak yang terlihat. Perhatikan gravitasi dan tahanan.', 'The grade does not match the movement. Compare what happened against gravity and resistance.'));
    return tryAction(context, state.power, { ...state, grade }, id);
  }
  if (!id.startsWith('point-')) return null;
  const point = id.slice(6);
  const action = siteAction(mode === 'sensory' ? modality : point, side);
  if (!recording(context, action)) return null;
  const blocked = prepMessage(context, action);
  if (blocked) return feedback(state, id, blocked);
  const next = { ...state, lastPoint: point };

  if (mode === 'power') {
    const grade = numberInFinding(context, action, 'grade');
    return feedback({ ...next, grade: null, power: action }, id, phrase(context, ...movements[grade]));
  }
  if (mode === 'reflex') {
    if (!data.reflex.some(([key]) => key === point)) return null;
    const reflex = numberInFinding(context, action, 'reflex');
    const observation = finding(context, action);
    const message = typeof reflex === 'number' && point !== 'plantar' && !observation.includes(reflex + '+')
      ? phrase(context, 'Respons refleks: ', 'Reflex response: ') + reflex + '+.'
      : observation;
    return tryAction(context, action, { ...next, reflexStrength: typeof reflex === 'number' ? reflex : 1 }, id, message);
  }
  if (isFocussed) return tryAction(context, action, next, id);
  if (source && source !== modality || !data.sensory.some(([site]) => point === site)) return null;
  const sites = [...new Set([...(state.sites?.[action] ?? []), point])];
  const sampled = { ...next, sites: { ...state.sites, [action]: sites } };
  const observation = sensorySite(context, modality, side, point);
  return sites.length === data.sensory.length
    ? tryAction(context, action, sampled, id, observation + ' ' + finding(context, action))
    : feedback(sampled, id, observation);
}

export const neuroMap = {
  id: 'neuro',
  name: ['Peta saraf', 'Neurological map'],
  render,
  apply,
  actionIds(station) {
    const id = station.stationId || station.id;
    const limbs = id === 'motor-reflex' ? [arms, legs] : id === 'lower-limb-neuro' ? [legs] : [arms];
    return limbs.flatMap(data => [...data.reflex, ...data.power, ...modalities]
      .flatMap(([key]) => ['left', 'right'].map(side => siteAction(key, side))));
  },
};
