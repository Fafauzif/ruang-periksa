import { choiceBar, control, done, esc, feedback, field, finding, graduatedControl, instrument, panel, phrase, prepMessage, recording, sideControls, sideLabel, tryAction, visualStep } from './base.js';

const grips = [
  ['leopold-fundal', 'Fundus', 'Fundal grip', [50, 24]],
  ['leopold-lateral', 'Sisi rahim', 'Lateral grip', [27, 48]],
  ['leopold-pawlik', 'Pawlik', 'Pawlik grip', [48, 70]],
  ['leopold-pelvic', 'Panggul', 'Pelvic grip', [70, 73]],
];
const abdominalActions = ['sfh', ...grips.map(([id]) => id), 'fetal-heart'];
const fetalPlacement = [
  ['upper-left', 'Kiri atas', 'Upper left', [67, 38]],
  ['upper-right', 'Kanan atas', 'Upper right', [32, 38]],
  ['lower-left', 'Kiri bawah', 'Lower left', [67, 62]],
  ['lower-right', 'Kanan bawah', 'Lower right', [32, 62]],
];
const fetalSite = simulation => (simulation.presentation === 'breech' ? 'upper' : 'lower') + '-' + (simulation.fetalBack ?? 'left');

export function dopplerReading(simulation, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) return 0;
  const [bestX, bestY] = fetalPlacement.find(([key]) => key === fetalSite(simulation))?.[3] ?? [67, 62];
  const distanceSquared = (x - bestX) ** 2 + (y - bestY) ** 2;
  return Math.round(100 * Math.exp(-distanceSquared / 480));
}

export function nearestAuscultationSite(x, y) {
  const distance = ([,,, [px,py]]) => (x - px) ** 2 + (y - py) ** 2;
  return fetalPlacement.reduce((nearest, item) => distance(item) < distance(nearest) ? item : nearest)[0];
}

function abdominalIllustration(context) {
  const { state, simulation } = context;
  const soundMode = state.tool === 'doppler' || state.tool === 'pinard';
  const measureMode = state.tool === 'tape' || state.tapeStart;
  const completed = done(context, 'sfh');
  return `<figure class="exam-map exam-abdomen" data-w-abdomen>
    <svg class="exam-diagram" viewBox="0 0 260 240" aria-hidden="true" focusable="false">
      <path d="M77 9Q83 35 62 60Q40 86 41 119Q40 154 65 177L84 192Q94 207 90 226H170Q171 207 180 192L198 177Q221 152 219 119Q221 85 199 60Q176 35 183 9Z"/>
      <ellipse cx="130" cy="117" rx="70" ry="79" fill="#e7b894" stroke="#ac7855" stroke-width="1.4"/>
      <path class="exam-diagram-line" d="M78 69Q130 36 182 69M126 112q7 7 3 14m-10 65q13 5 26 0"/>
      ${completed ? '<path class="exam-tape-visual" d="M130 190Q151 126 130 52"/>' : ''}
      <path class="exam-tape-visual exam-tape-live" data-w-tape-live d="M130 190L130 190" hidden/>
    </svg>
    ${measureMode ? `
      ${control('pubis', phrase(context, 'Simfisis', 'Symphysis'), { className: 'exam-map-button', position: [50, 80], source: 'tape', selected: state.tapeStart })}
      ${control('fundus', phrase(context, 'Fundus', 'Fundus'), { className: 'exam-map-button', position: [50, 21], drop: 'fundus', accept: 'tape', visited: completed })}
    ` : soundMode ? fetalPlacement.map(([id, idText, enText, position]) => {
      const command = 'fhr-' + id;
      return control(command, phrase(context, idText, enText), { className: 'exam-map-button', position,
        drop: command, accept: 'doppler pinard', selected: state.heartSite === id });
    }).join('') : grips.map(([id, idText, enText, position]) => recording(context, id)
      ? control(id, phrase(context, idText, enText), { className: 'exam-map-button', position, drop: id, accept: 'palpation', visited: done(context, id) })
      : '').join('')}
    <figcaption>${phrase(context, 'Dilihat dari depan pasien', 'Front view of the patient')}${completed && simulation.sfh ? ' · ' + simulation.sfh + ' cm' : ''}</figcaption>
  </figure>`;
}

function sequence(context, phases, current = '') {
  return `<ol class="exam-sequence">${phases.map(([id, idLabel, enLabel, complete]) => `<li data-state="${complete ? 'done' : id === current ? 'current' : 'pending'}" ${id === current ? 'aria-current="step"' : ''}>
    <span class="exam-sequence-number" aria-hidden="true">${complete ? '✓' : ''}</span>
    <span>${esc(phrase(context,idLabel,enLabel))}${complete ? `<span class="sr-only"> ${phrase(context,'selesai','complete')}</span>` : ''}</span></li>`).join('')}</ol>`;
}

function renderAbdomen(context) {
  const { state, simulation } = context;
  const phases = [
    ['measure','Ukur TFU','Measure fundal height',done(context,'sfh')],
    ['grips','Leopold 1–4','Leopold 1–4',grips.every(([id]) => done(context,id))],
    ['listen','Auskultasi DJJ','Listen to fetal heart',done(context,'fetal-heart')],
  ];
  const tools = [
    ['tape', 'Pita ukur', 'Tape measure', 'tape'],
    ['palpation', 'Palpasi', 'Palpation', null],
    ['doppler', 'Doppler', 'Doppler', 'doppler'],
    ['pinard', 'Pinard', 'Pinard', 'pinard'],
  ];
  const listen = ['doppler', 'pinard'].includes(state.tool);
  const verified = done(context, 'fetal-heart') && state.heartSite === fetalSite(simulation);
  return panel(context, phrase(context, 'Pemeriksaan abdomen obstetri', 'Obstetric abdominal examination'),
    phrase(context, 'Pilih alat. Ukur dari batas atas simfisis pubis ke fundus, nilai presentasi, lalu cari titik dengar di punggung janin.',
      'Choose an instrument. Measure from the top of the pubic symphysis to the fundus, assess presentation, then listen over the fetal back.'),
    `${sequence(context,phases,phases.find(phase => !phase[3])?.[0])}
    ${simulation.gestation ? `<p class="exam-instruction">${phrase(context, 'Usia gestasi', 'Gestational age')}: ${esc(simulation.gestation)} ${phrase(context, 'minggu', 'weeks')}</p>` : ''}
    ${choiceBar(context, phrase(context, 'Peralatan', 'Equipment'), tools.map(([id, idText, enText, asset]) =>
      equipment(context, id, idText, enText, asset, state.tool === id, id)))}
    ${abdominalIllustration(context)}
    <div class="exam-doppler-readout" data-w-doppler data-signal="${verified ? 'strong' : 'weak'}" ${listen ? '' : 'hidden'}>
      <label>${phrase(context, 'Kejelasan sinyal pada model', 'Trainer signal clarity')}
      <meter min="0" max="100" low="34" high="78" optimum="100" value="${verified ? 100 : 0}"></meter></label>
      <output data-w-doppler-out>${verified ? '100%' : '0%'}</output>
    </div>`);
}

function applyAbdomen(context, { id, source, origin }) {
  const { state, simulation } = context;
  if (id.startsWith('tool-')) {
    const tool = id.slice(5);
    if (!['tape', 'palpation', 'doppler', 'pinard'].includes(tool)) return null;
    return feedback({ ...state, tool, tapeStart: false }, id, tool === 'tape'
      ? phrase(context, 'Letakkan nol pita di batas atas simfisis pubis.', 'Place the tape’s zero mark at the top of the pubic symphysis.') : '');
  }
  if (id === 'pubis') {
    const blocked = prepMessage(context, 'sfh');
    if (blocked) return feedback(state, id, blocked);
    return feedback({ ...state, tapeStart: true, tool: 'tape' }, id,
      phrase(context, 'Nol berada di simfisis. Rentangkan pita mengikuti lengkung abdomen menuju fundus.', 'Zero is at the symphysis. Follow the abdominal curve up to the fundus.'));
  }
  if (id === 'fundus') {
    if (!state.tapeStart && !(source === 'tape' && origin === 'pubis')) return feedback(state, 'pubis',
      phrase(context, 'Mulai di batas atas simfisis pubis.', 'Start at the top of the pubic symphysis.'));
    const measure = simulation.sfh;
    const compare = measure && simulation.gestation
      ? phrase(context, 'Tinggi fundus ', 'Fundal height is ') + measure + ' cm. ' +
        phrase(context, 'Plot hasil pada grafik pertumbuhan yang digunakan oleh layanan antenatal.', 'Plot the measurement on the growth chart used by the antenatal service.')
      : '';
    return tryAction(context, 'sfh', { ...state, tapeStart: true, tool: 'tape' }, id, compare || finding(context, 'sfh'));
  }
  if (grips.some(([grip]) => grip === id)) return tryAction(context, id, { ...state, tool: 'palpation' }, id);
  if (id !== 'fhr-weak' && !/^fhr-(upper|lower)-(left|right)$/u.test(id)) return null;
  const blocked = prepMessage(context, 'fetal-heart');
  if (blocked) return feedback(state, id, blocked);
  const site = id.slice(4);
  const intended = fetalSite(simulation);
  const next = { ...state, heartSite: site, tool: source || state.tool };
  if (site !== intended) return feedback(next, id,
    phrase(context, 'Bunyi belum jelas di titik ini. Gunakan hasil palpasi untuk menemukan punggung janin.', 'The sound is unclear here. Use your palpation findings to locate the fetal back.'));
  return tryAction(context, 'fetal-heart', next, id, finding(context, 'fetal-heart'), { bpm: simulation.fhr || 140 });
}

export const abdomen = {
  id: 'abdomen', name: ['Abdomen', 'Abdomen'], render: renderAbdomen, apply: applyAbdomen, actionIds: () => abdominalActions,
};

const speculumActions = ['prepare-speculum', 'insert-speculum', 'rotate-speculum', 'open-speculum', 'inspect-cervix', 'remove-speculum'];
const smearActions = ['collect-smear', 'fix-sample', 'label-sample'];
const swabActions = ['lower-vaginal-swab', 'high-vaginal-swab', 'endocervical-swab', 'label-samples'];
const equipmentFor = {
  'speculum-exam': [['speculum', 'Spekulum Cusco', 'Cusco speculum', 'speculum']],
  'cervical-smear': [['speculum', 'Spekulum Cusco', 'Cusco speculum', 'speculum'],
    ['smear', 'Sikat serviks berbentuk sapu', 'Cervical sampling broom', 'cytobrush'],
    ['vial', 'Vial sampel', 'Sample vial']],
  'vaginal-swabs': [['speculum', 'Spekulum Cusco', 'Cusco speculum', 'speculum'],
    ['lvs', 'Swab vagina bawah', 'Low vaginal swab', 'hvs-swab'],
    ['hvs', 'Swab vagina tinggi', 'High vaginal swab', 'hvs-swab'],
    ['ecs', 'Swab endoserviks', 'Endocervical swab', 'ecs-swab']],
};

function equipment(context, id, idText, enText, asset, selected, source) {
  // Equipment drawings provide visual orientation. The visible label names the simulated tool.
  return `<div class="exam-equipment">
    ${asset ? instrument(asset) : ''}
    ${control('tool-' + id, phrase(context, idText, enText), { source, selected, className: 'exam-tool' })}
  </div>`;
}
const sampleTools = {
  'lower-vaginal-swab': 'lvs', 'high-vaginal-swab': 'hvs', 'endocervical-swab': 'ecs', 'collect-smear': 'smear', 'fix-sample': 'vial',
};
function availableSpeculumSteps(context) {
  const stage = speculumActions.find(id => recording(context, id) && id !== 'remove-speculum' && !done(context, id));
  const lowSwab = recording(context, 'lower-vaginal-swab') && !done(context, 'lower-vaginal-swab');
  if (lowSwab) return ['lower-vaginal-swab'];
  if (stage) return [stage];
  const sample = [...smearActions.slice(0, 2), ...swabActions.slice(1, 3)]
    .find(id => recording(context, id) && !done(context, id));
  if (sample) return [sample];
  if (recording(context, 'remove-speculum') && !done(context, 'remove-speculum')) return ['remove-speculum'];
  return [...smearActions.slice(2), ...swabActions.slice(3)].filter(id => recording(context, id) && !done(context, id));
}

function speculumPlate(context) {
  const profile = context.simulation.cervix;
  const overlay = {
    polyp: '<path d="M49 50q2 2 3 0q4 3 1 7q-3 3-5 0q-2-3 1-7Z" fill="#bd634f" stroke="#863f34" stroke-width=".5"/>',
    ectropion: '<path d="M42 49q5-6 11-4q6 0 7 5q-3 7-10 7q-5-1-8-8Z" fill="#b96656" fill-opacity=".78"/>',
    cervicitis: '<path d="M41 49q4-7 10-5q8 0 10 5q-1 9-10 10q-7-1-10-10Z" fill="#ab5546" fill-opacity=".72"/><path d="M47 53q5 0 9-3q-1 7-5 7q-4 0-4-4Z" fill="#e3c37a"/>',
  };
  return `<div class="exam-speculum-plate"><img src="/art/plate-speculum-view.webp" alt="" width="900" height="630" draggable="false">
    ${overlay[profile] ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${overlay[profile]}</svg>` : ''}</div>`;
}

const benchSequence = [
  ['lower-vaginal-swab','Swab vagina bawah','Low vaginal swab'],
  ['prepare-speculum','Siapkan spekulum','Prepare speculum'],
  ['insert-speculum','Masukkan spekulum','Insert speculum'],
  ['rotate-speculum','Atur orientasi','Align the blades'],
  ['open-speculum','Buka dan kunci','Open and lock'],
  ['inspect-cervix','Lihat serviks','Inspect cervix'],
  ['collect-smear','Ambil sampel serviks','Collect cervical sample'],
  ['fix-sample','Pindahkan ke vial','Transfer to vial'],
  ['high-vaginal-swab','Swab vagina tinggi','High vaginal swab'],
  ['endocervical-swab','Swab endoserviks','Endocervical swab'],
  ['remove-speculum','Lepas spekulum','Remove speculum'],
  ['label-sample','Beri label sampel','Label specimen'],
  ['label-samples','Beri label sampel','Label specimens'],
];

function renderSpeculum(context) {
  const { state, station } = context;
  const stationId = station.stationId || station.id;
  const steps = availableSpeculumSteps(context);
  const instruments = equipmentFor[stationId];
  const speculumOpened = done(context, 'open-speculum') && !done(context, 'remove-speculum');
  const sequenceRows=benchSequence.filter(([id]) => recording(context,id)).map(row => [...row,done(context,row[0])]);
  const sample = steps[0] === 'collect-smear';
  const instruction = !['exam', 'competition'].includes(context.attempt.mode)
    ? field(context, context.actions.get(steps[0]), 'practice') : '';
  return panel(context, phrase(context, 'Meja periksa ginekologi', 'Gynaecology examination bench'),
    phrase(context, 'Selesaikan persetujuan, pendampingan, dan posisi pasien. Pilih alat atau seret ke langkah yang sesuai.',
      'Complete consent, chaperoning and positioning. Select an instrument or drag it to the corresponding step.'),
    `${sequence(context,sequenceRows,steps[0])}
    ${choiceBar(context, phrase(context, 'Peralatan', 'Equipment'), instruments.map(([id, idText, enText, asset]) =>
      equipment(context, id, idText, enText, asset, state.tool === id, id)))}
    <div class="exam-map-layout"><figure class="exam-speculum-view">
      ${speculumOpened
        ? speculumPlate(context)
        : '<img src="/art/equipment-speculum.webp" alt="" loading="lazy" draggable="false">'}
      <figcaption>${speculumOpened ? phrase(context, 'Pandangan melalui spekulum', 'Speculum view') : phrase(context, 'Spekulum Cusco', 'Cusco speculum')}</figcaption>
    </figure><div class="exam-actions">
      ${steps.some(id => ['insert-speculum', 'rotate-speculum'].includes(id))
        ? graduatedControl(context, 'blade-angle', phrase(context, 'Orientasi bilah', 'Blade orientation'), state.angle ?? 45, 0, 90, 5, '°') : ''}
      ${steps.map(id => {
        const tool = sampleTools[id] ?? (speculumActions.includes(id) ? 'speculum' : null);
        const options = { drop: tool ? id : null, accept: tool };
        return id === 'collect-smear' ? '' : visualStep(context, id, options);
      }).join('')}
      ${sample ? broomWheel(context) : ''}
      ${instruction ? `<p class="exam-instruction">${esc(instruction)}</p>` : ''}
      ${!steps.length ? `<p class="exam-instruction">${phrase(context, 'Langkah di meja alat selesai. Lanjutkan penutupan di panel pemeriksaan.', 'The bench sequence is complete. Continue with closure in the examination tray.')}</p>` : ''}
    </div></div>`);
}

function broomWheel(context) {
  const turns = Math.min(context.state.turns ?? 0,5);
  const label = phrase(context, 'Putar satu kali searah jarum jam', 'Turn clockwise once');
  return `<div class="exam-rotary exam-scrub-rotation" data-w-rotary data-turns="${turns}" style="--rotation:${turns * 360}deg">
    <button class="exam-control exam-rotary-wheel" data-w-wheel data-w-drop="collect-smear" data-w-accept="smear"
      type="button" data-w-cmd="collect-smear" aria-label="${esc(label)}">
      <span class="exam-rotary-dial" aria-hidden="true"><img src="/art/equipment-cytobrush.webp" alt="" draggable="false"></span>
    </button>
    <p>${phrase(context, 'Seret melingkar hingga lima putaran penuh. Ketuk atau tekan Spasi untuk satu putaran.', 'Trace five full clockwise turns. Tap or press Space for one turn.')}</p>
    <progress value="${turns}" max="5" aria-label="${phrase(context, 'Putaran sikat','Broom rotations')}"></progress>
    <span data-w-turn-count>${Math.floor(turns + .002)}/5</span>
  </div>`;
}

function applySpeculum(context, { id, source, value, turns, gesture }) {
  const { state, station } = context;
  const instruments = equipmentFor[station.stationId || station.id];
  if (id.startsWith('tool-')) {
    const tool = id.slice(5);
    if (!instruments.some(([key]) => key === tool)) return null;
    return feedback({ ...state, tool }, id, phrase(context, 'Alat sudah dipilih.', 'Instrument selected.'));
  }
  if (id === 'blade-angle' && Number.isInteger(value) && value >= 0 && value <= 90) {
    return feedback({ ...state, angle: value }, id);
  }
  if (!availableSpeculumSteps(context).includes(id)) return null;
  const blocked = prepMessage(context, id);
  if (blocked) return feedback(state, id, blocked);
  const needed = sampleTools[id] ?? (id === 'prepare-speculum' ? 'speculum' : null);
  const tool = source || state.tool;
  if (needed && tool !== needed) {
    const [, idText, enText] = instruments.find(([key]) => key === needed);
    return feedback(state, id, phrase(context, 'Pilih alat yang sesuai: ', 'Select the appropriate instrument: ') + phrase(context, idText, enText) + '.');
  }
  const next = { ...state, tool };
  const angle = state.angle ?? 45;
  if (id === 'insert-speculum' && (angle < 30 || angle > 60)) return feedback(state, 'blade-angle',
    phrase(context, 'Pada model ini, mulai dengan bilah tertutup dalam orientasi miring sekitar 45°.',
      'In this model, start with the closed blades at an oblique angle of about 45°.'));
  if (id === 'rotate-speculum' && angle !== 0) return feedback(state, 'blade-angle',
    phrase(context, 'Pada model ini, arahkan bilah ke posisi horizontal sebelum membuka.', 'In this model, rotate the blades to horizontal before opening.'));

  if (id === 'collect-smear') {
    if (source === 'smear') return feedback(next, id,
      phrase(context, 'Sikat sudah pada tempatnya. Mulai putaran searah jarum jam.', 'The broom is in place. Start turning clockwise.'));
    const previous = Math.min(5, Math.max(0, Number(state.turns) || 0));
    const rotation = gesture && Number.isFinite(turns) ? turns : previous + 1;
    const total = Math.min(5, Math.max(0, rotation));
    if (total >= 4.99) return tryAction(context, id, { ...next, turns:5 }, 'fix-sample');
    return feedback({ ...next, turns:total }, id, phrase(context,
      'Pertahankan posisi sikat dan lanjutkan searah jarum jam.', 'Keep the broom positioned and continue clockwise.'));
  }
  const later = [...speculumActions, ...swabActions, ...smearActions].find(
    key => key !== id && context.assessment.prerequisites[key]?.includes(id) && !done(context, key),
  );
  return tryAction(context, id, next, later || id);
}

export const speculum = { id: 'speculum', name: ['Meja alat', 'Examination bench'],
  render: renderSpeculum, apply: applySpeculum, actionIds: () => [...speculumActions, ...smearActions, ...swabActions] };

const quadrants = [
  ['upper-outer', 'Atas luar', 'Upper outer', [18, 38]],
  ['upper-inner', 'Atas dalam', 'Upper inner', [73, 38]],
  ['lower-outer', 'Bawah luar', 'Lower outer', [18, 75]],
  ['lower-inner', 'Bawah dalam', 'Lower inner', [73, 75]],
  ['nipple', 'Areola', 'Areola', [46, 58]],
  ['axilla', 'Aksila', 'Axilla', [16, 12]],
];
const lymphNodes = [
  ['anterior', 'Anterior', 'Anterior'], ['posterior', 'Posterior', 'Posterior'],
  ['lateral', 'Lateral', 'Lateral'], ['central', 'Sentral', 'Central'], ['apical', 'Apikal', 'Apical'],
];
const breastInspections = ['inspect-seated', 'inspect-position', 'position-supine'];

function renderBreast(context) {
  const { state } = context;
  const side = state.side ?? 'right';
  const palped = quadrants.filter(([id]) => done(context, 'palpate-' + id + '-' + side)).length;
  const axilla = 'palpate-axilla-' + side;
  return panel(context, phrase(context, 'Peta palpasi payudara', 'Breast palpation map'),
    phrase(context, 'Ikuti pola tetap di tiap sisi. Periksa empat kuadran, kompleks puting–areola, dan kelenjar aksila.',
      'Follow a consistent pattern on each side. Examine all four quadrants, the nipple–areola complex and the axillary nodes.'),
    `${choiceBar(context, phrase(context, 'Posisi pasien', 'Patient positioning'),
      breastInspections.filter(id => recording(context, id)).map(id => visualStep(context, id)))}
    ${sideControls(context, side)}
    <div class="exam-map-layout"><figure class="exam-map exam-breast ${side === 'left' ? 'exam-patient-left' : ''}">
      <svg class="exam-diagram" viewBox="0 0 260 240" aria-hidden="true" focusable="false"><path d="M14 30Q51 59 75 58Q95 56 111 49Q143 42 176 64Q226 83 231 142Q234 180 198 203Q163 227 108 209Q59 207 32 176Q15 150 20 101Z"/>
        <path class="exam-diagram-line" d="M120 54V209M24 137H226M27 52Q40 104 65 120"/>
        <circle cx="120" cy="139" r="10" fill="#d7a281" /></svg>
      ${quadrants.map(([zone, idText, enText, position]) => {
        const action = 'palpate-' + zone + '-' + side;
        const command = 'zone-' + zone;
        const spot = [side === 'left' ? 100 - position[0] : position[0], position[1]];
        return recording(context, action) ? control(command, phrase(context, idText, enText), {
          position: spot, className: 'exam-map-button', visited: done(context, action), drop: command, accept: 'palpation',
        }) : '';
      }).join('')}
      <figcaption>${sideLabel(context, side)} · ${palped}/${quadrants.length}</figcaption>
    </figure><div class="exam-actions">
      ${control('tool-palpation', phrase(context, 'Tangan pemeriksa', 'Examining hand'), { source: 'palpation', className: 'exam-tool', selected: state.tool === 'palpation' })}
      ${state.axilla && recording(context, axilla) ? `<h4>${phrase(context, 'Kelompok kelenjar aksila', 'Axillary node groups')}</h4>${
        lymphNodes.map(([id, idText, enText]) => control('node-' + id, phrase(context, idText, enText), {
          visited: state.nodes?.[side]?.includes(id) || done(context, axilla), drop: 'node-' + id, accept: 'palpation',
        })).join('')
      }` : ''}
    </div></div>`);
}

function applyBreast(context, { id }) {
  const { state } = context;
  const side = state.side ?? 'right';
  if (/^side-(left|right)$/u.test(id)) return feedback({ ...state, side: id.slice(5), axilla: false }, id);
  if (breastInspections.includes(id)) return tryAction(context, id, state, id);
  if (id === 'tool-palpation') return feedback({ ...state, tool: 'palpation' }, id);
  if (id === 'zone-axilla') {
    const message = prepMessage(context, 'palpate-axilla-' + side);
    return message ? feedback(state, id, message) : feedback({ ...state, axilla: true }, 'node-anterior',
      phrase(context, 'Sangga lengan agar pasien rileks, lalu raba tiap kelompok kelenjar.', 'Support the relaxed arm, then palpate each node group.'));
  }
  if (id.startsWith('node-') && state.axilla) {
    const node = id.slice(5);
    if (!lymphNodes.some(([key]) => key === node)) return null;
    const current = [...new Set([...(state.nodes?.[side] || []), node])];
    const next = { ...state, nodes: { ...state.nodes, [side]: current } };
    return current.length === lymphNodes.length
      ? tryAction(context, 'palpate-axilla-' + side, next, id)
      : feedback(next, id, phrase(context, 'Kelompok yang telah diraba: ', 'Node groups examined: ') + current.length + '/5.');
  }
  if (!id.startsWith('zone-')) return null;
  const zone = id.slice(5);
  if (!quadrants.some(([key]) => key === zone)) return null;
  const action = 'palpate-' + zone + '-' + side;
  return tryAction(context, action, { ...state, axilla: false }, id);
}

export const breast = { id: 'breast', name: ['Palpasi payudara', 'Breast palpation'],
  render: renderBreast, apply: applyBreast, actionIds: () => [
    ...breastInspections, ...quadrants.flatMap(([id]) => ['left', 'right'].map(side => 'palpate-' + id + '-' + side)),
  ] };
