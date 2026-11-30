const languageText = (language, values) => values[language === 'en' ? 1 : 0];
const field = (entry, key, language) => (language === 'en' ? entry[key + 'En'] : '') || entry[key];
const safe = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const label = (id, en) => [id, en];

const equipment = {
  implant: { name: label('Kit implan latihan', 'Training implant kit'), icon: 'pack' },
  iud: { name: label('Kit IUD latihan', 'Training IUD kit'), icon: 'pack' },
  gauze: { name: label('Kasa steril terbungkus', 'Wrapped sterile gauze'), icon: 'fold' },
  instructions: { name: label('Petunjuk produk', 'Product instructions'), icon: 'sheet' },
  towel: { name: label('Kain kering dan hangat', 'Warm, dry towel'), icon: 'fold' },
  maternal: { name: label('Alat pemantauan ibu', 'Maternal monitoring kit'), icon: 'monitor' },
  newborn: { name: label('Perlengkapan bayi', 'Newborn care kit'), icon: 'pack' },
};

const zones = {
  prep: label('Baki persiapan', 'Preparation tray'),
  docs: label('Meja persiapan dokumen', 'Document counter'),
  birth: label('Sisi ibu', 'Maternal station'),
  newborn: label('Area bayi', 'Newborn station'),
};

const equipmentTask = (own, other) => ({
  kind: 'tray',
  cue: label('Siapkan perangkat untuk stasiun ini. Pilih alat, lalu klik tempat tujuannya, atau seret alat.', 'Set up this station. Select a tool and click where it belongs, or drag it.'),
  tools: [other, 'instructions', own, 'gauze'],
  goals: { [own]: 'prep', gauze: 'prep', instructions: 'docs' },
  complete: label('Periksa kesiapan baki', 'Check the tray'),
});

const activity = {
  implant: {
    'select-equipment': equipmentTask('implant', 'iud'),
    supervised: {
      kind: 'decision',
      cue: label('Kit latihan, persetujuan dan rencana kenyamanan sudah siap. Pembimbing menunggu di sisi maneken.', 'The practice kit, consent, and comfort plan are ready. The supervisor is at the trainer.'),
      choices: [
        { id: 'trainer', text: label('Lakukan demonstrasi pada maneken bersama pembimbing', 'Rehearse on the trainer with the supervisor'), complete: true },
        { id: 'solo', text: label('Mulai demonstrasi tanpa konfirmasi pembimbing', 'Start the demonstration independently'), note: label('Minta pembimbing mengonfirmasi kesiapan maneken dan kit sebelum demonstrasi.', 'Have the supervisor confirm trainer and kit readiness before the demonstration.') },
      ],
    },
    'verify-placement': {
      kind: 'decision',
      cue: label('Demonstrasi selesai. Pembimbing meminta Anda memastikan hasilnya pada maneken lengan.', 'The demonstration is complete. The supervisor asks you to verify the result on the arm trainer.'),
      choices: [
        { id: 'visual', text: label('Cukup lihat area latihan', 'Use visual inspection alone'), note: label('Pengamatan visual belum mengonfirmasi bahwa implan teraba. Pilih pemeriksaan pada model.', 'Looking alone does not establish palpability. Choose the check on the model.') },
        { id: 'palpate', text: label('Periksa apakah implan teraba pada model', 'Check whether the implant is palpable on the trainer'), complete: true },
      ],
    },
  },
  iud: {
    'select-equipment': equipmentTask('iud', 'implant'),
    supervised: {
      kind: 'pause',
      cue: label('Pembimbing siap di sisi maneken. Mulai demonstrasi untuk menanggapi isyarat dari pasien.', 'The supervisor is ready at the trainer. Start the rehearsal and respond to the patient’s cue.'),
    },
  },
  apn: {
    support: {
      kind: 'decision',
      cue: label('Ibu ingin didampingi dan khawatir percakapannya terdengar dari koridor.', 'The mother wants her companion to stay and is worried that people in the corridor can hear her.'),
      choices: [
        { id: 'privacy', text: label('Jaga privasi dan sambut pendamping pilihan ibu', 'Protect her privacy and welcome her chosen companion'), complete: true },
        { id: 'alone', text: label('Minta semua pendamping menunggu tanpa membahas alasannya dengan ibu', 'Send the companion away without discussing it with her'), note: label('Tanyakan pilihan ibu dan penuhi kebutuhan privasi yang ia sampaikan.', 'Ask whom she wants with her and address the privacy concern she raised.') },
      ],
    },
    readiness: {
      kind: 'tray',
      cue: label('Bagi perlengkapan antara area ibu dan bayi. Pilih alat dan klik tempatnya, atau seret alat.', 'Set up the maternal and newborn areas. Select a tool and click its destination, or drag it.'),
      tools: ['towel', 'maternal', 'newborn', 'iud'],
      goals: { maternal: 'birth', newborn: 'newborn', towel: 'newborn' },
      complete: label('Konfirmasi kesiapan kedua area', 'Confirm both stations are ready'),
    },
    escalation: {
      kind: 'decision',
      cue: label('Saat latihan, pembimbing bertanya apa yang Anda lakukan jika pemantauan menemukan kondisi yang mengkhawatirkan.', 'During the rehearsal, the supervisor asks how you would respond to a concerning finding on monitoring.'),
      choices: [
        { id: 'continue', text: label('Lanjutkan alur rutin dan tunggu jadwal pemeriksaan berikutnya', 'Continue routine care and wait for the next scheduled check'), note: label('Temuan yang mengkhawatirkan perlu ditinjau segera oleh tim. Latih cara meminta bantuan.', 'A concerning finding needs prompt team assessment. Rehearse how you would call for help.') },
        { id: 'call', text: label('Panggil tim dan sampaikan temuan', 'Call the team and explain the finding'), complete: true },
      ],
    },
    supervised: {
      kind: 'decision',
      cue: label('Pada kasus ini, tim menilai kondisi ibu dan janin stabil. Ibu memilih posisi yang nyaman.', 'In this case, the team finds that mother and baby are stable. The mother has chosen a comfortable position.'),
      choices: [
        { id: 'trainer', text: label('Lanjutkan simulasi bersama pembimbing, sesuai pilihan ibu', 'Continue with the supervisor and respect the mother’s preference'), complete: true },
        { id: 'skip', text: label('Mulai tanpa mengonfirmasi posisi dan rencana dengan ibu', 'Start without checking the position and plan with the mother'), note: label('Konfirmasi dengan ibu sebelum melanjutkan. Ia sudah menyampaikan pilihan posisinya.', 'Check with the mother before continuing. She has expressed a preference for her position.') },
      ],
    },
    newborn: {
      kind: 'decision',
      cue: label('Bayi baru saja lahir pada simulasi. Amati dulu apa yang menentukan langkah awal.', 'The baby has just been born in the simulation. Check which observation guides immediate care.'),
      choices: [
        { id: 'breathing', text: label('Nilai napas sambil menjaga kehangatan', 'Assess breathing and keep the baby warm'), complete: true },
        { id: 'weight', text: label('Pindahkan bayi untuk ditimbang dahulu', 'Move the baby away for weighing first'), note: label('Dahulukan penilaian napas dan kehangatan pada skenario ini.', 'Check breathing and support warmth first in this scenario.') },
      ],
    },
  },
};

const pauseLines = {
  requested: label('Dok, terasa nyeri. Boleh kita berhenti sebentar?', 'That hurts. Can we stop for a moment?'),
  stopped: label('Terima kasih. Saya perlu waktu sebentar.', 'Thank you. I need a moment.'),
  ready: label('Saya sudah lebih nyaman. Saya bersedia melanjutkan.', 'I’m more comfortable now. I’m happy to continue.'),
};

export function procedurePatientOverride(entry, attempt, topicIds, language) {
  const stage = attempt.workbench?.pause;
  if ((entry.stationId || entry.id) !== 'iud' || !['requested', 'stopped'].includes(stage)) return undefined;
  if (!(topicIds || []).some(id => ['consent', 'pain', 'concerns'].includes(id))) return undefined;
  return languageText(language, pauseLines[stage]);
}

const pauseChoices = {
  '': [
    { id: 'request', text: label('Mulai demonstrasi pada maneken', 'Start the manikin demonstration') },
  ],
  requested: [
    { id: 'stop', text: label('Hentikan dan tanggapi permintaan pasien', 'Stop and acknowledge the patient’s request') },
    { id: 'continue', text: label('Lanjutkan karena sebelumnya sudah setuju', 'Continue because she consented earlier') },
  ],
  stopped: [
    { id: 'confirm', text: label('Cek kenyamanan dan tanyakan apakah pasien ingin melanjutkan', 'Check comfort and ask whether she wishes to continue') },
    { id: 'continue', text: label('Lanjutkan karena sudah berhenti sebentar', 'Resume since you have paused') },
  ],
  ready: [
    { id: 'finish', text: label('Lanjutkan demonstrasi bersama pembimbing', 'Resume the rehearsal with the supervisor') },
  ],
};

function taskState(attempt) {
  return {
    phase: '', step: '', selected: '', placed: {}, pause: '', note: null, attention: false, trace: [],
    ...attempt.workbench,
  };
}

function stationActivities(entry) {
  return activity[entry.stationId || entry.id] || {};
}

function rehearsalGroups(entry, attempt) {
  return entry.groups.map(group => ({
    ...group,
    actions: group.actions.filter(row => attempt.mode !== 'drill' || attempt.target?.includes(row.id)),
  })).filter(group => group.actions.length);
}

function unmetRequirements(attempt, row) {
  return (row.requires || []).filter(id => !attempt.done?.[id]
    && (attempt.mode !== 'drill' || attempt.target?.includes(id)));
}

const reply = (state, note, { attention = false, actionId, patientLine } = {}) => ({
  workbench: { ...state, note, attention },
  actionId,
  patientLine,
});

function trace(state, kind, id, destination) {
  return {
    ...state,
    trace: [...state.trace.slice(-79), { step: state.step, kind, id, ...(destination ? { destination } : {}) }],
  };
}

function trayReady(goals, placed) {
  return Object.entries(goals).every(([tool, zone]) => placed[tool] === zone);
}

function credit(state, row) {
  return reply({ ...state, step: '', selected: '' }, [row.observation ?? row.response, row.observationEn ?? row.responseEn ?? row.observation ?? row.response], { actionId: row.id });
}

function transitionPause(state, command, row) {
  if (command === 'request') {
    return reply({ ...state, pause: 'requested' }, label('Permintaan jeda. Tanggapi sebelum melanjutkan.', 'Pause request. Respond before continuing.'), { attention: true, patientLine: pauseLines.requested });
  }
  if (command === 'stop') {
    return reply({ ...state, pause: 'stopped' }, label('Demonstrasi dijeda. Cek kenyamanan dan minta persetujuan sebelum melanjutkan.', 'The rehearsal is paused. Check comfort and obtain consent before resuming.'), { patientLine: pauseLines.stopped });
  }
  if (command === 'confirm') {
    return reply({ ...state, pause: 'ready' }, label('Pasien siap dan memilih untuk melanjutkan.', 'The patient is comfortable and chooses to resume.'), { patientLine: pauseLines.ready });
  }
  if (command === 'finish') return credit(state, row);
  return reply(state, label('Permintaan jeda masih berlaku. Lanjutkan hanya setelah pasien siap dan setuju.', 'The pause still applies. Resume only when the patient is ready and consents.'), { attention: true });
}

export function updateProcedureWorkbench(entry, attempt, command, value, draggedTool = '') {
  if (entry.kind !== 'procedure' || attempt.endedAt) return null;
  const state = taskState(attempt);
  const groups = rehearsalGroups(entry, attempt);
  const rows = groups.flatMap(group => group.actions);
  if (command === 'phase') {
    if (!groups.some(group => group.id === value)) return null;
    return reply({ ...state, phase: value, step: '', selected: '' }, null);
  }
  if (command === 'step') {
    const row = rows.find(action => action.id === value);
    if (!row || attempt.done?.[row.id]) return null;
    const required = unmetRequirements(attempt, row);
    if (required.length) {
      const steps = [[], []];
      for (const id of required) {
        const prior = rows.find(action => action.id === id);
        if (prior) { steps[0].push(prior.label); steps[1].push(prior.labelEn || prior.label); }
      }
      return reply(state, label('Selesaikan dahulu ' + steps[0].join(' · ') + '.', 'Complete ' + steps[1].join(' · ') + ' first.'), { attention: true });
    }
    const task = stationActivities(entry)[row.id];
    if (task) {
      const phase = groups.find(group => group.actions.includes(row)).id;
      return reply({ ...state, phase, step: row.id, selected: '' }, null);
    }
    return credit(state, row);
  }
  const row = rows.find(action => action.id === state.step);
  const task = stationActivities(entry)[state.step];
  if (!row || !task || attempt.done?.[row.id] || unmetRequirements(attempt, row).length) return null;
  if (command === 'back') return reply({ ...state, step: '', selected: '' }, null);
  if (command === 'choice' && task.kind === 'pause') {
    if (!pauseChoices[state.pause]?.some(choice => choice.id === value)) return null;
    return transitionPause(trace(state, 'pause', value), value, row);
  }
  if (command === 'choice' && task.kind === 'decision') {
    const choice = task.choices.find(option => option.id === value);
    if (!choice) return null;
    const noted = trace(state, choice.complete ? 'decision' : 'retry', value);
    return choice.complete ? credit(noted, row) : reply(noted, choice.note, { attention: true });
  }
  if (task.kind !== 'tray') return null;
  const placed = state.placed[row.id] || {};
  if (command === 'tool') {
    if (!task.tools.includes(value) || placed[value]) return null;
    return reply({ ...state, selected: state.selected === value ? '' : value }, null);
  }
  if (command === 'place') {
    const tool = draggedTool || state.selected;
    if (!tool) return reply(state, label('Pilih alat dahulu, lalu pilih tempatnya.', 'Select a tool, then choose its destination.'), { attention: true });
    if (!task.tools.includes(tool) || placed[tool] || !Object.values(task.goals).includes(value)) return null;
    if (task.goals[tool] !== value) {
      const note = task.goals[tool]
        ? label('Alat ini tidak sesuai untuk area tersebut. Coba tempat lain.', 'That tool does not belong in this area. Try another destination.')
        : label('Kit ini untuk stasiun lain. Pilih alat yang sesuai dengan kasus.', 'This kit is for another station. Select equipment for this case.');
      return reply({ ...trace(state, 'retry', tool, value), selected: tool }, note, { attention: true });
    }
    return reply({
      ...trace(state, 'placed', tool, value), selected: '',
      placed: { ...state.placed, [row.id]: { ...placed, [tool]: value } },
    }, label('Alat sudah ditempatkan.', 'The tool is in place.'));
  }
  if (command === 'complete' && trayReady(task.goals, placed)) {
    return credit(state, row);
  }
  return null;
}

function control(command, id, name, attributes = '') {
  return `<button type="button" data-workbench-command="${command}" data-workbench-value="${safe(id)}" ${attributes}>${name}</button>`;
}

function toolName(tool, language) {
  return safe(languageText(language, equipment[tool].name));
}

function icon(tool) {
  return `<span class="wb-tool-icon wb-icon-${equipment[tool].icon}" aria-hidden="true"></span>`;
}

function renderTray(task, placed, state, language) {
  const zoneIds = [...new Set(Object.values(task.goals))];
  const tools = task.tools.filter(tool => !placed[tool]);
  const complete = trayReady(task.goals, placed);
  return `<p class="wb-cue">${safe(languageText(language, task.cue))}</p>
    <div class="wb-tools" aria-label="${languageText(language, label('Alat', 'Tools'))}">
      ${tools.map(tool => control('tool', tool, icon(tool) + `<span>${toolName(tool, language)}</span>`,
        `class="wb-tool" draggable="true" aria-pressed="${state.selected === tool}"`)).join('')}
    </div>
    <div class="wb-zones" aria-label="${languageText(language, label('Tempat alat', 'Equipment areas'))}">
      ${zoneIds.map(zone => {
        const contents = Object.keys(placed).filter(tool => placed[tool] === zone);
        const list = contents.map(tool => `<span class="wb-placed">${icon(tool)}${toolName(tool, language)}</span>`).join('');
        const title = languageText(language, zones[zone]);
        return control('place', zone, `<strong>${safe(title)}</strong>${list}`, `class="wb-zone" data-drop-zone="${zone}"`);
      }).join('')}
    </div>
    ${control('complete', '', safe(languageText(language, task.complete)), `class="wb-primary" ${complete ? '' : 'disabled'}`)}`;
}

function renderActivity(entry, row, state, language) {
  const task = stationActivities(entry)[row.id];
  const choiceList = task.kind === 'pause' ? pauseChoices[state.pause] || pauseChoices[''] : task.choices;
  return `<div class="wb-activity">
    ${control('back', '', `← ${languageText(language, label('Kembali ke langkah', 'Back to steps'))}`, 'class="wb-back"')}
    <h3>${safe(field(row, 'label', language))}</h3>
    ${task.kind === 'tray' ? renderTray(task, state.placed[row.id] || {}, state, language) : `
      <p class="wb-cue">${safe(languageText(language, task.kind === 'pause' && state.pause ? pauseLines[state.pause] : task.cue))}</p>
      <div class="wb-decisions">
        ${choiceList.map(choice => control('choice', choice.id, safe(languageText(language, choice.text)), 'class="wb-choice"')).join('')}
      </div>`}
  </div>`;
}

export function renderProcedureWorkbench(entry, attempt, language = 'id') {
  const groups = rehearsalGroups(entry, attempt);
  if (!groups.length) return '';
  const state = taskState(attempt);
  const group = groups.find(g => g.id === state.phase)
    || groups.find(g => g.actions.some(row => !attempt.done?.[row.id]))
    || groups[groups.length - 1];
  const row = group.actions.find(action => action.id === state.step && !attempt.done?.[action.id] && stationActivities(entry)[action.id]);
  const next = groups[groups.indexOf(group) + 1];
  const readyToAdvance = next && group.actions.every(action => attempt.done?.[action.id]);
  const nav = groups.map((phase, index) => control('phase', phase.id,
    `<span aria-hidden="true">${index + 1}</span>${safe(field(phase, 'title', language))}`,
    `class="wb-phase" aria-pressed="${group.id === phase.id}"`)).join('');
  return `<div class="procedure-workbench" data-workbench>
    <nav class="wb-phases" aria-label="${languageText(language, label('Tahap prosedur', 'Procedure stages'))}">${nav}</nav>
    <div class="wb-body">
      ${row ? renderActivity(entry, row, state, language) : `<ol class="wb-steps">${group.actions.map(action => {
        const done = attempt.done?.[action.id];
        return `<li>${done
          ? `<span class="wb-step wb-done"><span aria-hidden="true">✓</span><span>${safe(field(action, 'label', language))}</span><span class="sr-only">${languageText(language, label('Selesai', 'Complete'))}</span></span>`
          : control('step', action.id,
            `<span aria-hidden="true">›</span><span>${safe(field(action, 'label', language))}</span>`, 'class="wb-step"')}</li>`;
      }).join('')}</ol>
      ${readyToAdvance ? control('phase', next.id, safe(field(next, 'title', language)) + ' →', 'class="wb-primary wb-next"') : ''}`}
    </div>
    <p class="wb-status ${state.attention ? 'wb-attention' : ''}" data-workbench-status role="status" tabindex="-1">${state.note
      ? safe(languageText(language, state.note))
      : ''}</p>
  </div>`;
}

const workbenchBindings = new WeakMap();

export function bindProcedureWorkbench(root, entry, attempt, language, onChange) {
  if (!root) return;
  const workbench = root.matches('[data-workbench]') ? root : root.querySelector('[data-workbench]');
  if (!workbench) return;
  workbenchBindings.get(workbench)?.abort();
  const binding = new AbortController();
  workbenchBindings.set(workbench, binding);
  const options = { signal: binding.signal };
  function select(command, value, item = '') {
    const outcome = updateProcedureWorkbench(entry, attempt, command, value, item);
    if (!outcome) return;
    onChange({
      ...outcome,
      patientLine: outcome.patientLine ? languageText(language, outcome.patientLine) : undefined,
      focus: { command, value },
    });
  }
  workbench.addEventListener('click', event => {
    const button = event.target.closest('[data-workbench-command]');
    if (!button) return;
    select(button.dataset.workbenchCommand, button.dataset.workbenchValue);
  }, options);
  workbench.addEventListener('dragstart', event => {
    const tool = event.target.closest('[data-workbench-command="tool"]');
    if (!tool || !event.dataTransfer) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', tool.dataset.workbenchValue);
    workbench.classList.add('wb-dragging');
  }, options);
  workbench.addEventListener('dragend', () => workbench.classList.remove('wb-dragging'), options);
  workbench.addEventListener('dragover', event => {
    if (workbench.classList.contains('wb-dragging') && event.dataTransfer && event.target.closest('[data-drop-zone]')) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    }
  }, options);
  workbench.addEventListener('drop', event => {
    const zone = event.target.closest('[data-drop-zone]');
    if (!zone || !event.dataTransfer || !workbench.classList.contains('wb-dragging')) return;
    event.preventDefault();
    workbench.classList.remove('wb-dragging');
    select('place', zone.dataset.dropZone, event.dataTransfer.getData('text/plain'));
  }, options);
}

export function focusProcedureWorkbench(root, target) {
  if (!root || !target) return;
  const controls = [...root.querySelectorAll('[data-workbench-command]:not(:disabled)')];
  const matching = controls.find(control => control.dataset.workbenchCommand === target.command
    && control.dataset.workbenchValue === target.value);
  const nextByTask = target.command === 'tool' && matching?.getAttribute('aria-pressed') === 'true'
    ? controls.find(control => control.dataset.workbenchCommand === 'place')
    : target.command === 'place' && !root.querySelector('.wb-attention')
      ? controls.find(control => control.dataset.workbenchCommand === 'complete')
        || controls.find(control => control.dataset.workbenchCommand === 'tool')
      : undefined;
  const useful = controls.find(control => ['tool', 'complete', 'choice', 'step', 'back'].includes(control.dataset.workbenchCommand));
  const openedActivity = target.command === 'step' && !matching
    && controls.find(control => ['tool', 'choice'].includes(control.dataset.workbenchCommand));
  (nextByTask || matching || openedActivity || useful || controls[0])?.focus();
}
