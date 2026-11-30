import { choiceBar, control, done, feedback, finding, graduatedControl, instrument, panel, phrase, prepMessage, recording, sideLabel, tryAction, visualStep } from './base.js';

const eyeActions = ['light-reflex', 'swinging-light', 'anterior-segment', 'red-reflex', 'fundoscopy', 'optic-disc', 'retinal-vessels', 'macula'];
const targets = [
  ['optic-disc', 'Papil saraf optik', 'Optic disc', [74, 47]],
  ['retinal-vessels', 'Pembuluh retina', 'Retinal vessels', [61, 33]],
  ['macula', 'Makula', 'Macula', [22, 50]],
];
const opposite = side => side === 'left' ? 'right' : 'left';

export function pupilResponse(illuminated, previous, affected) {
  const afferentWeak = illuminated && illuminated === affected;
  return {
    diameter: !illuminated ? 17 : afferentWeak ? 13 : 8,
    relativeDilation: Boolean(afferentWeak && previous && previous !== affected),
  };
}

function pupilPicture(context) {
  const { state, simulation } = context;
  const response = pupilResponse(state.lit, state.previous, simulation.rapd);
  const eye = side => {
    const active = side === state.lit;
    return `<div class="exam-eye ${active ? 'exam-light-on' : ''}" data-w-light="${side}">
      <svg viewBox="0 0 120 64" aria-hidden="true" focusable="false">
        <path d="M5 37Q32 2 63 12Q92 15 115 36Q90 58 57 57Q29 55 5 37Z" fill="#fae8d8" stroke="#a8785c" stroke-width="2"/>
        <circle cx="60" cy="35" r="22" fill="#8a674c"/>
        <circle cx="60" cy="35" r="${response.diameter}" class="exam-pupil" fill="#28211b"/>
        <circle cx="53" cy="27" r="3.5" fill="#fff1d0" opacity=".85"/>
        <path class="exam-beam" d="M8 10L61 25Q69 34 59 40L5 18Z"/>
      </svg>
      ${control('light-' + side, phrase(context, 'Sinari mata ', 'Illuminate ') + sideLabel(context, side).toLowerCase() + phrase(context, '', ' eye'), {
        drop: 'light-' + side, accept: 'penlight', selected: active,
      })}
    </div>`;
  };
  return `<div class="exam-eye-pair" data-w-eye-pair data-lit="${state.lit || ''}">${eye('right')}${eye('left')}</div>`;
}

export function scopePan(x,y,dx,dy) {
  const clamp = value => Math.max(9,Math.min(91,value));
  return [clamp(x-dx*110),clamp(y-dy*110)];
}

function fundusView(context) {
  const { state, simulation } = context;
  const dioptres = state.dioptres ?? 10;
  const scale = 1.48;
  const [x, y] = state.pan ?? targets.find(([id]) => id === state.view)?.[3] ?? [50, 50];
  const plate = simulation.fundus === 'papilloedema' ? 'plate-fundus-papilloedema' : 'plate-fundus-normal';
  return `<section class="exam-subpanel">
    <header class="exam-subheading"><h4>${phrase(context, 'Oftalmoskop langsung', 'Direct ophthalmoscope')}</h4>${instrument('ophthalmoscope')}</header>
    <div class="${state.lensWarning ? 'exam-lens-warning' : ''}">${graduatedControl(context, 'dioptres', phrase(context, 'Lensa simulasi', 'Simulated lens'), dioptres, -8, 12, 1, ' D')}</div>
    <div class="exam-fundus-layout"><figure class="exam-fundus">
      <div class="exam-scope" ${done(context, 'fundoscopy') ? 'data-w-pan="scope-pan" data-drag-tool' : ''} data-scope-x="${x}" data-scope-y="${y}" style="--scope-x:${x}%;--scope-y:${y}%;--scope-scale:${scale}">
        ${done(context, 'fundoscopy')
          ? `<img src="/art/${plate}.webp" alt="${phrase(context, 'Ilustrasi fundus retina', 'Illustration of the retinal fundus')}" draggable="false">`
          : `<span class="exam-aperture ${done(context, 'red-reflex') ? 'exam-red-reflex' : ''}" aria-hidden="true"></span>`}
      </div>
    </figure><div class="exam-actions">
      ${['anterior-segment', 'red-reflex', 'fundoscopy'].filter(id => recording(context, id)).map(id => visualStep(context, id)).join('')}
      ${done(context, 'fundoscopy') ? targets.filter(([id]) => recording(context, id)).map(([id, idText, enText]) => control(id,
        phrase(context, idText, enText), { selected: state.view === id, visited: done(context, id) })).join('') : ''}
    </div></div>
    ${done(context, 'fundoscopy') ? `<p class="exam-instruction">${phrase(context, 'Geser pandangan atau pilih struktur. Periksa makula terakhir.', 'Pan the view or select a structure. Examine the macula last.')}</p>` : ''}
  </section>`;
}

function renderEye(context) {
  const { state } = context;
  const scope = context.actions.has('fundoscopy');
  return panel(context, phrase(context, scope ? 'Pupil dan fundus' : 'Refleks pupil', scope ? 'Pupils and fundus' : 'Pupillary reflexes'),
    phrase(context, 'Minta pasien melihat ke jauh. Pertahankan jarak cahaya dan amati kedua pupil sekitar tiga detik sebelum berpindah.',
      'Ask the patient to look into the distance. Keep the penlight distance constant and observe both pupils for about three seconds before switching.'),
    `${control('penlight', phrase(context, 'Penlight', 'Penlight'), { source: 'penlight', selected: state.tool === 'penlight', className: 'exam-tool' })}
    ${pupilPicture(context)}
    ${scope ? fundusView(context) : ''}`);
}

function flashlight(context, id) {
  const { state, simulation } = context;
  const lit = id.slice(6);
  if (!['left', 'right'].includes(lit)) return null;
  const action = done(context, 'light-reflex') ? 'swinging-light' : 'light-reflex';
  const blocked = prepMessage(context, action);
  if (blocked) return feedback(state, id, blocked);
  const eyes = [...new Set([...(state.eyes ?? []), lit])];
  const alternations = (state.alternations ?? 0) + Number(Boolean(state.lit && lit !== state.lit));
  const next = { ...state, lit, previous: state.lit, eyes, alternations };
  const response = pupilResponse(lit, state.lit, simulation.rapd);
  const notice = response.relativeDilation
    ? phrase(context, 'Kedua pupil melebar relatif saat cahaya berpindah ke mata ini.', 'Both pupils dilate relatively as the light moves to this eye.')
    : response.diameter === 13
      ? phrase(context, 'Konstriksi langsung dan konsensual lebih lemah dari sisi ini.', 'Direct and consensual constriction are weaker from this side.')
      : phrase(context, 'Pupil yang disinari dan pupil sebelahnya berkonstriksi.', 'The illuminated pupil and the opposite pupil both constrict.');
  if (!done(context, 'light-reflex') && eyes.length === 2) return tryAction(context, 'light-reflex', next, id, notice);
  if (done(context, 'light-reflex') && alternations >= 3 && !done(context, 'swinging-light')) {
    return tryAction(context, 'swinging-light', next, id, notice + ' ' + finding(context, 'swinging-light'));
  }
  return feedback(next, id, notice);
}

function applyEye(context, command) {
  const { state } = context;
  const { id, value, x, y } = command;
  if (id === 'penlight') return feedback({ ...state, tool: id }, id);
  if (id.startsWith('light-')) return flashlight(context, id);
  if (id === 'dioptres' && Number.isInteger(value) && value >= -8 && value <= 12) {
    const lensWarning = state.lensWarning === 'anterior' && value < 6 ? 'anterior' : state.lensWarning === 'retina' && Math.abs(value) > 2 ? 'retina' : '';
    return feedback({ ...state, dioptres: value, lensWarning }, id);
  }
  if (id === 'scope-pan' && done(context, 'fundoscopy')) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const [fromX,fromY]=state.pan ?? targets.find(([key]) => key === state.view)?.[3] ?? [50,50];
    return feedback({ ...state, view:'', pan:scopePan(fromX,fromY,x,y) }, null);
  }
  if (!eyeActions.includes(id) || !recording(context, id)) return null;
  const dioptres = state.dioptres ?? 10;
  if (id === 'anterior-segment' && dioptres < 6) return feedback({ ...state, lensWarning:'anterior' }, 'dioptres',
    phrase(context, 'Naikkan kekuatan lensa positif untuk memfokuskan segmen anterior pada model ini.', 'Use a stronger positive lens to focus the anterior segment in this model.'));
  if ((id === 'red-reflex' || id === 'fundoscopy') && Math.abs(dioptres) > 2) return feedback({ ...state, lensWarning:'retina' }, 'dioptres',
    phrase(context, 'Mulai dengan lensa mendekati 0 D pada mata model ini, lalu tentukan fokus.', 'Start near 0 D in this model eye, then bring the view into focus.'));
  const landmark=targets.find(([target]) => target === id);
  return tryAction(context, id, { ...state, lensWarning:'', ...(landmark ? {view:id,pan:landmark[3]} : {}) }, id);
}

export const fundoscopy = {
  id: 'pupils',
  name: ['Pupil', 'Pupils'],
  render: renderEye,
  apply: applyEye,
  actionIds: () => eyeActions,
};

export function hearingPattern(profile) {
  if (profile === 'conductive-left') return { left: 'BC > AC', right: 'AC > BC', weber: 'left', diagnosis: 'conductive-left' };
  if (profile === 'sensorineural-right') return { left: 'AC > BC', right: 'AC > BC', weber: 'left', diagnosis: 'sensorineural-right' };
  return { left: 'AC > BC', right: 'AC > BC', weber: 'midline', diagnosis: 'normal' };
}

const interpretations = [
  ['normal', 'Pola normal', 'Normal pattern'],
  ['conductive-left', 'Gangguan konduktif kiri', 'Left conductive loss'],
  ['sensorineural-right', 'Gangguan sensorineural kanan', 'Right sensorineural loss'],
];

function renderHearing(context) {
  const { state } = context;
  const equipment = control('strike', phrase(context, 'Getarkan garpu tala 512 Hz', 'Strike the 512 Hz tuning fork'),
    { selected: state.struck, className: 'exam-tool', source: 'fork' });
  const label = {
    'mastoid-left': ['Mastoid kiri', 'Left mastoid'],
    'air-left': ['Depan telinga kiri', 'In front of left ear'],
    'mastoid-right': ['Mastoid kanan', 'Right mastoid'],
    'air-right': ['Depan telinga kanan', 'In front of right ear'],
    forehead: ['Tengah dahi', 'Midline forehead'],
  };
  const placement = (key, position, marker) => control(key, marker ?? phrase(context, ...label[key]), {
    selected: state.lastSite === key, visited: state.sites?.includes(key), drop: key, accept: 'fork',
    ...(position ? { position, className: 'exam-map-pin', ariaLabel: marker + ' · ' + phrase(context, ...label[key]) } : {}),
  });
  return panel(context, phrase(context, 'Rinne dan Weber', 'Rinne and Weber'),
    phrase(context, 'Getarkan garpu tala. Pada tiap telinga, bandingkan mastoid dan posisi di depan liang telinga. Uji Weber di garis tengah.',
      'Strike the fork. Compare the mastoid and the position in front of the canal on each side. Test Weber at the midline.'),
    `<div class="exam-map-layout"><figure class="exam-map exam-ear">
      <svg class="exam-diagram" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
        <path d="M73 105Q55 47 81 34Q119 10 155 34Q185 51 168 107Q188 103 182 130Q179 151 166 147Q148 200 119 203Q82 195 72 146Q57 147 55 124Q55 105 73 105Z"/>
        <path class="exam-diagram-line" d="M78 91Q91 83 105 90M137 90Q149 83 163 91M121 94L114 128L125 129M98 153Q119 165 140 153M63 117Q71 115 70 134M175 117Q166 114 168 134"/>
      </svg>
      ${placement('forehead', [50, 29], 'W')}
      ${placement('mastoid-right', [24, 68], '1')}
      ${placement('air-right', [15, 46], '2')}
      ${placement('mastoid-left', [76, 68], '3')}
      ${placement('air-left', [85, 46], '4')}
    </figure><div class="exam-actions"><div class="${state.struck && !state.lastSite ? 'exam-fork-hum' : ''}">${instrument('tuning-fork')}</div>${equipment}${Object.keys(label).map(key => placement(key)).join('')}</div></div>
    ${done(context, 'rinne') && done(context, 'weber') ? choiceBar(context, phrase(context, 'Interpretasi', 'Interpretation'),
      interpretations.map(([id, idText, enText]) => control('hearing-' + id, phrase(context, idText, enText), {selected: state.interpretation === id}))) : ''}`);
}

function applyHearing(context, { id, source }) {
  const { state } = context;
  const profile = context.simulation.hearing ?? (context.station.id === 'cranial-hearing' ? 'conductive-left' : 'normal');
  const pattern = hearingPattern(profile);
  if (id === 'strike') return {
    ...feedback({ ...state, struck: true, lastSite:null }, id, phrase(context, 'Garpu tala bergetar. Pindahkan ke titik uji.', 'The fork is vibrating. Move it to the test site.')),
    sound: { cue: 'tuning-fork' },
  };
  if (id.startsWith('hearing-') && done(context, 'rinne') && done(context, 'weber')) {
    const interpretation = id.slice(8);
    const correct = interpretation === pattern.diagnosis;
    const next = { ...state, interpretation };
    if (correct) return tryAction(context, 'hearing-interpret', next, id, phrase(context,
      'Interpretasi sesuai dengan pola Rinne dan Weber pada pasien ini.', 'That interpretation matches this patient’s Rinne and Weber pattern.'));
    return feedback(next, id, phrase(context,
      'Bandingkan hasil pada kedua telinga dan arah lateralisasi Weber.', 'Compare the results in each ear and the direction of Weber lateralization.'));
  }
  if (id !== 'forehead' && !/^(mastoid|air)-(left|right)$/u.test(id)) return null;
  if (!state.struck && source !== 'fork') return feedback(state, id, phrase(context, 'Getarkan garpu tala terlebih dahulu.', 'Strike the tuning fork first.'));
  const action = id === 'forehead' ? 'weber' : 'rinne';
  const blocked = prepMessage(context, action);
  if (blocked) return feedback(state, id, blocked);
  const sites = [...new Set([...(state.sites ?? []), id])];
  const next = { ...state, sites, lastSite: id, struck: true };
  if (id === 'forehead') {
    const notice = pattern.weber === 'midline' ? phrase(context, 'Pasien mendengar bunyi di tengah.', 'The patient hears the sound in the middle.')
      : phrase(context, 'Bunyi lebih keras di telinga ', 'The sound is louder in the ') + sideLabel(context, pattern.weber).toLowerCase() + phrase(context, '.', ' ear.');
    return tryAction(context, 'weber', next, id, notice);
  }
  const [place, side] = id.split('-');
  const paired = sites.includes('mastoid-' + side) && sites.includes('air-' + side);
  const allFour = ['mastoid-left', 'mastoid-right', 'air-left', 'air-right'].every(site => sites.includes(site));
  const note = paired ? sideLabel(context, side) + ': ' + pattern[side] + '.'
    : place === 'mastoid' ? phrase(context, 'Hantaran tulang dinilai di mastoid.', 'Bone conduction is assessed at the mastoid.')
      : phrase(context, 'Hantaran udara dinilai di depan liang telinga.', 'Air conduction is assessed beside the ear canal.');
  return allFour ? tryAction(context, 'rinne', next, id, note + ' ' + finding(context, 'rinne')) : feedback(next, id, note);
}

export const hearing = { id: 'hearing', name: ['Pendengaran', 'Hearing'], render: renderHearing, apply: applyHearing,
  actionIds: () => ['rinne', 'weber', 'hearing-interpret'] };

const dixSteps = [
  ['dix-lower', 'Baringkan pasien. Sangga kepala dengan ekstensi leher sekitar 20°.', 'Lower the patient. Support the head with about 20° neck extension.'],
  ['dix-observe', 'Amati gerakan kedua mata dan tanya apakah pasien merasa berputar.', 'Watch both eyes and ask whether the patient feels spinning.'],
  ['dix-sit', 'Sangga pasien untuk kembali duduk.', 'Support the patient back to sitting.'],
];
const epleySteps = [
  ['epley-start', 'Mulai dari posisi provokasi di sisi yang terkena.', 'Start in the provoking position on the affected side.'],
  ['epley-turn', 'Putar kepala 90° ke sisi seberang sambil mempertahankan ekstensi.', 'Turn the head 90° to the opposite side while maintaining extension.'],
  ['epley-roll', 'Bantu pasien berguling ke sisi seberang hingga hidung menghadap lantai.', 'Help the patient roll onto the opposite side until their nose points toward the floor.'],
  ['epley-sit', 'Bantu pasien kembali duduk dengan aman.', 'Support the patient safely back to sitting.'],
];

function vestibularPose(context) {
  const { state } = context;
  const sitting = !state.position || ['dix-head-turn', 'dix-sit', 'epley-sit'].includes(state.position);
  const rolled = state.position === 'epley-roll';
  const affected = context.simulation.bppv ?? 'right';
  const oriented = ['epley-turn', 'epley-roll'].includes(state.position)
    ? opposite(affected) : state.side;
  const x = sitting ? 136 : 77;
  const y = sitting ? 83 : 139;
  const headTilt = oriented === 'left' ? -23 : oriented === 'right' ? 23 : 0;
  const nystagmus = state.position === 'dix-observe' && state.side === affected;
  return `<figure class="exam-pose"><svg class="exam-diagram" viewBox="0 0 260 180" aria-hidden="true" focusable="false">
    <path class="exam-couch" d="M96 132H226Q235 134 235 143V151H96Z M109 151v21m111-21v21" />
    ${sitting ? '<path d="M120 112Q127 98 146 105Q156 114 154 135L195 139L198 151L133 151Q120 147 121 137Z"/>'
      : `<path d="${rolled ? 'M98 128Q133 114 165 126L218 133L220 145L148 146L103 147Z' : 'M96 128Q121 117 149 126L217 136L218 147L100 147Z'}"/>`}
    <g transform="translate(${x} ${y}) rotate(${headTilt})"><ellipse rx="18" ry="22"/>
      <path class="exam-diagram-line" d="M-11 -3q4-3 8 0m6 0q4-3 8 0"/>
      ${nystagmus ? '<g class="exam-nystagmus"><circle cx="-6" cy="-2" r="2.7"/><circle cx="7" cy="-2" r="2.7"/></g>' : ''}
    </g></svg></figure>`;
}

function renderVestibular(context) {
  const { state } = context;
  const sideLabels = ['right', 'left'].map(side => control('dix-side-' + side,
    phrase(context, 'Putar 45° ke ', 'Turn 45° to the ') + sideLabel(context, side).toLowerCase(), {
      selected: state.side === side, drop: 'dix-side-' + side, accept: 'head',
    }));
  const step = state.dixIndex ?? -1;
  const epleyIndex = state.epleyIndex ?? 0;
  const epley = epleySteps[epleyIndex];
  const followDix = dixSteps[step];
  const choices = ['right', 'left'].map(side => control('interpret-' + side,
    phrase(context, 'BPPV kanal posterior ', 'Posterior canal BPPV, ') + sideLabel(context, side).toLowerCase(),
    { selected: state.interpretation === side }));
  return panel(context, 'Dix–Hallpike & Epley',
    phrase(context, 'Periksa keamanan gerak leher sebelum memulai. Sangga kepala sepanjang manuver.', 'Check that neck positioning is safe before you start. Support the head throughout.'),
    `<div class="exam-map-layout">${vestibularPose(context)}<div class="exam-actions">
      ${control('head-tool', phrase(context, 'Sangga kepala', 'Support the head'), { source: 'head', className: 'exam-tool', selected: state.support })}
      ${step < 0 && (epleyIndex === 0 || !epley) ? sideLabels.join('') : ''}
      ${followDix ? control(followDix[0], phrase(context, followDix[1], followDix[2]), {
        drop: followDix[0], accept: 'head',
      }) : ''}
      ${step < 0 && done(context, 'dix-observe') && done(context, 'dix-sit') && !done(context, 'interpret') ? choices.join('') : ''}
      ${step < 0 && done(context, 'interpret') && !state.epleyConsent && epley ? control('epley-consent',
        phrase(context, 'Jelaskan Epley dan minta persetujuan kembali', 'Explain Epley and renew consent')) : ''}
      ${step < 0 && done(context, 'interpret') && state.epleyConsent && epley ? control(epley[0], phrase(context, epley[1], epley[2]),
        { drop: epley[0], accept: 'head' }) : ''}
    </div></div>`);
}

function applyVestibular(context, { id }) {
  const { state } = context;
  const affected = context.simulation.bppv ?? 'right';
  if (id === 'head-tool') return feedback({ ...state, support: true }, id);
  if (/^dix-side-(left|right)$/u.test(id) && (state.dixIndex ?? -1) < 0) {
    const side = id.slice(9);
    const next = { ...state, side, dixIndex: 0, position: 'dix-head-turn' };
    const note = phrase(context, 'Kepala diputar 45° dengan pasien masih duduk.', 'The patient remains seated with the head turned 45°.');
    if (side === affected) return tryAction(context, 'dix-head-turn', next, 'dix-lower', note);
    const blocked = prepMessage(context, 'dix-head-turn');
    return blocked ? feedback(state, id, blocked) : feedback(next, 'dix-lower', note);
  }
  if (dixSteps[state.dixIndex]?.[0] === id) {
    const nextId = dixSteps[state.dixIndex + 1]?.[0];
    const next = { ...state, position: id, dixIndex: nextId ? state.dixIndex + 1 : -1 };
    const focus = nextId || 'dix-side-' + state.side;
    if (state.side !== affected && id === 'dix-lower') return feedback(next, focus,
      phrase(context, 'Pasien berbaring dengan kepala disangga dan menoleh ke sisi yang diuji.', 'The patient lies back with the head supported and turned toward the test side.'));
    if (state.side !== affected && id === 'dix-observe') return feedback(next, focus,
      phrase(context, 'Tidak muncul vertigo atau nistagmus pada sisi ini. Setelah pasien duduk kembali, uji sisi seberang.', 'No vertigo or nystagmus on this side. After returning to sitting, test the opposite side.'));
    if (state.side !== affected && id === 'dix-sit') return feedback(next, focus,
      phrase(context, 'Pasien kembali duduk. Uji sisi seberang.', 'The patient is seated again. Test the opposite side.'));
    return tryAction(context, id, next, focus);
  }
  if (id.startsWith('interpret-') && done(context, 'dix-observe') && done(context, 'dix-sit')) {
    const side = id.slice(10);
    const next = { ...state, interpretation: side };
    return side === affected ? tryAction(context, 'interpret', next, 'epley-consent') : feedback(next, id,
      phrase(context, 'Periksa lagi sisi yang memicu vertigo dan nistagmus torsional ke atas.', 'Recheck which side provoked vertigo and torsional upbeating nystagmus.'));
  }
  if (id === 'epley-consent' && (state.dixIndex ?? -1) < 0 && done(context, 'interpret')) return feedback({ ...state, epleyConsent: true }, 'epley-start',
    phrase(context, 'Pasien setuju. Pada setiap posisi, tunggu sekurangnya 30 detik setelah gejala reda.',
      'The patient agrees. In each position, wait at least 30 seconds after the symptoms settle.'));
  const epleyIndex = state.epleyIndex ?? 0;
  if (epleySteps[epleyIndex]?.[0] === id && (state.dixIndex ?? -1) < 0 && done(context, 'interpret') && state.epleyConsent) {
    const next = { ...state, position: id, epleyIndex: epleyIndex + 1 };
    return tryAction(context, id, next, epleySteps[epleyIndex + 1]?.[0] || 'dix-side-' + affected);
  }
  return null;
}

export const vestibular = {
  id: 'vestibular', name: ['Posisi kepala', 'Head positioning'], render: renderVestibular, apply: applyVestibular,
  actionIds: () => ['dix-head-turn', ...dixSteps.map(step => step[0]), 'interpret', ...epleySteps.map(step => step[0])],
};
