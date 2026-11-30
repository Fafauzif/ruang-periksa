import { bindExamDrag } from './exam-gestures.js';
import { playCue } from './effects.js';
import {
  activeProcedureStage, bindMiniGameStage, computeProcedureStars, focusMiniGameStage,
  mentorStateFor, procedureStages, renderMiniGameStage, updateMiniGame,
} from './procedures-games.js';
import { procedureToolArt, renderProcedureGuide, renderProcedureScorecard } from './procedure-frame.js';

const languageText = (language, values) => values[language === 'en' ? 1 : 0];
const field = (entry, key, language) => (language === 'en' ? entry[key + 'En'] : '') || entry[key];
const safe = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const label = (id, en) => [id, en];
const stationKey = entry => entry.stationId || entry.id;

const equipment = {
  implant: { name: label('Kit implan latihan', 'Training implant kit'), icon: 'package' },
  iud: { name: label('Kit IUD latihan', 'Training IUD kit'), icon: 'package' },
  gauze: { name: label('Kasa steril terbungkus', 'Wrapped sterile gauze'), icon: 'bandage' },
  instructions: { name: label('Petunjuk produk', 'Product instructions'), icon: 'file-text' },
  towel: { name: label('Kain kering dan hangat', 'Warm, dry towel'), icon: 'bandage' },
  maternal: { name: label('Alat pemantauan ibu', 'Maternal monitoring kit'), icon: 'heart-pulse' },
  newborn: { name: label('Perlengkapan bayi', 'Newborn care kit'), icon: 'baby' },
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

function taskState(entry,attempt) {
  const saved = attempt.workbench || {};
  const iud = stationKey(entry) === 'iud';
  const priorAssessment = iud && attempt.done?.assessment && !Number.isFinite(saved.soundedCm);
  const priorPause = priorAssessment && !attempt.done.supervised && ['requested','stopped','ready'].includes(saved.pause)
    && !saved.games?.['insert-iud'];
  return {
    phase:'', step:'', selected:'', pause:'', note:null, attention:false,
    ...saved,
    placed:saved.placed && typeof saved.placed === 'object' ? saved.placed : {},
    trace:Array.isArray(saved.trace) ? saved.trace : [],
    // A completed v4.1 assessment used this same fixed 7 cm manikin.
    ...(priorAssessment ? {soundedCm:7} : {}),
    // Older saves enter this pause only after the manikin demonstration has started.
    ...(priorPause ? {
      games:{...saved.games,'set-flange':{folded:true,flangeCm:7,locked:true},'insert-iud':{progress:.5}},
      grades:{...saved.grades,'set-flange':'good'},
    } : {}),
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

function guidedRequirements(entry, attempt, row) {
  const required=unmetRequirements(attempt,row);
  if (stationKey(entry) === 'iud' && row.id === 'assessment' && attempt.mode !== 'drill') {
    const preparations=['check-eligibility','plan-pain','select-equipment'];
    return [...required,...preparations.filter(id => !attempt.done?.[id])];
  }
  return required;
}

function requirementNote(rows, required) {
  const steps = required.map(id => rows.find(row => row.id === id)).filter(Boolean);
  return label(
    'Selesaikan dahulu ' + steps.map(row => field(row, 'label', 'id')).join(' · ') + '.',
    'Complete ' + steps.map(row => field(row, 'label', 'en')).join(' · ') + ' first.',
  );
}

const reply = (state, note, {attention = false, actionId, patientLine, sound} = {}) => ({
  workbench: { ...state, note, attention },
  actionId,
  patientLine,
  ...(sound ? {sound} : {}),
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

function credit(state, row, sound = 'step-ok') {
  return reply({ ...state, step:'', selected:'' }, [row.observation ?? row.response, row.observationEn ?? row.responseEn ?? row.observation ?? row.response], {actionId:row.id,sound});
}

function gradeActivity(state, row) {
  const retried=state.trace.some(event => event.step === row.id && event.kind === 'retry');
  return {...state, grades:{...state.grades,[row.id]:retried ? 'good' : 'perfect'}};
}

function activeStageFor(entry, state, row) {
  return row && activeProcedureStage(stationKey(entry),state,row.id);
}

function passGuidedStage(entry, attempt, row, state, stepId, input) {
  const stage=activeStageFor(entry,state,row);
  if (!stage || stage.id !== stepId || !input || typeof input !== 'object' || guidedRequirements(entry,attempt,row).length) return null;
  if (stationKey(entry) === 'iud' && row.id === 'supervised' && ['requested','stopped'].includes(state.pause)) return null;
  const result=updateMiniGame(stationKey(entry),state,stepId,input);
  if (!result) return null;
  const next=result.workbench;
  if (result.pauseRequested && stepId === 'insert-iud' && !state.pause) {
    return {...transitionPause(trace(next,'pause','request'),'request',row),sound:'gentle-warn'};
  }
  if (result.completed && stage.commit !== false) {
    if (stepId === 'insert-iud' && state.pause !== 'ready') return null;
    return credit(next,row,result.sound || 'step-ok');
  }
  return reply(next,result.feedback?.length ? result.feedback : null,{attention:result.grade === 'retry',sound:result.sound});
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
  const state = taskState(entry,attempt);
  const groups = rehearsalGroups(entry, attempt);
  const rows = groups.flatMap(group => group.actions);
  if (command === 'phase') {
    if (!groups.some(group => group.id === value)) return null;
    return reply({ ...state, phase: value, step: '', selected: '' }, null);
  }
  if (command === 'step' || command === 'guided-step') {
    const row = rows.find(action => action.id === value);
    if (!row || attempt.done?.[row.id]) return null;
    const guided = command === 'guided-step';
    const required = guided ? guidedRequirements(entry,attempt,row) : unmetRequirements(attempt,row);
    if (required.length) return reply(state, requirementNote(rows, required), { attention: true });
    const phase = groups.find(group => group.actions.includes(row)).id;
    const task = stationActivities(entry)[row.id];
    if (task || (guided && activeStageFor(entry,state,row))) return reply({ ...state, phase, step: row.id, selected: '' }, null);
    return credit({ ...state, phase }, row);
  }
  const row = rows.find(action => action.id === state.step);
  const task = stationActivities(entry)[state.step];
  if (!row || attempt.done?.[row.id] || unmetRequirements(attempt,row).length) return null;
  if (command === 'mini-game') return passGuidedStage(entry,attempt,row,state,value,draggedTool);
  if (command === 'guided-finish') {
    if (stationKey(entry) === 'iud' && row.id === 'check-comfort' && ['good','perfect'].includes(state.grades?.['trim-threads'])) return credit(state,row);
    return null;
  }
  if (command === 'back') return reply({ ...state, step: '', selected: '' }, null);
  if (command === 'choice' && task?.kind === 'pause') {
    if (!pauseChoices[state.pause]?.some(choice => choice.id === value)) return null;
    return transitionPause(trace(state, 'pause', value), value, row);
  }
  if (command === 'choice' && task?.kind === 'decision') {
    const choice = task.choices.find(option => option.id === value);
    if (!choice) return null;
    const noted = trace(state, choice.complete ? 'decision' : 'retry', value);
    return choice.complete ? credit(gradeActivity(noted,row),row) : reply(noted, choice.note, { attention: true });
  }
  if (task?.kind !== 'tray') return null;
  const placed = state.placed[row.id] || {};
  if (command === 'tool') {
    if (!task.tools.includes(value) || placed[value]) return null;
    return reply({ ...state, selected: state.selected === value ? '' : value }, null);
  }
  if (command === 'remove') {
    if (!Object.hasOwn(placed, value)) return null;
    const { [value]: previousZone, ...remaining } = placed;
    return reply({
      ...trace(state, 'removed', value, previousZone), selected: value,
      placed: { ...state.placed, [row.id]: remaining },
    }, label('Alat dikembalikan. Pilih tempat untuk memasangnya kembali.', 'Tool returned. Choose a destination to place it again.'));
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
    return credit(gradeActivity(state,row),row);
  }
  return null;
}

function control(command, id, name, attributes = '') {
  return `<button type="button" data-workbench-command="${command}" data-workbench-value="${safe(id)}" ${attributes}>${name}</button>`;
}

function toolName(tool, language) {
  return safe(languageText(language, equipment[tool].name));
}

function renderTray(task, placed, state, entry, language, icon) {
  const zoneIds = [...new Set(Object.values(task.goals))];
  const tools = task.tools.filter(tool => !placed[tool]);
  const complete = trayReady(task.goals, placed);
  return `<p class="wb-cue">${safe(languageText(language, task.cue))}</p>
    <div class="wb-tray-table" data-tray-case="${safe(stationKey(entry))}"><div class="wb-tools" role="group" aria-label="${languageText(language, label('Alat', 'Tools'))}">
      ${tools.map(tool => control('tool', tool, (procedureToolArt(tool,language,stationKey(entry)) || icon(equipment[tool].icon)) + `<span>${toolName(tool, language)}</span>`,
        `class="wb-tool" data-wb-drag aria-pressed="${state.selected === tool}"`)).join('')}
    </div>
    <div class="wb-zones" role="group" aria-label="${languageText(language, label('Tempat alat', 'Equipment areas'))}">
      ${zoneIds.map(zone => {
        const contents = Object.keys(placed).filter(tool => placed[tool] === zone);
        const title = languageText(language, zones[zone]);
        const list = contents.map(tool => {
          const remove = languageText(language, label('Kembalikan', 'Remove')) + ' ' + languageText(language, equipment[tool].name);
          return control('remove', tool, `${procedureToolArt(tool,language,stationKey(entry)) || icon(equipment[tool].icon)}<span>${toolName(tool, language)}</span>${icon('minus')}`,
            `class="wb-placed" aria-label="${safe(remove)}" title="${safe(remove)}"`);
        }).join('');
        return `<div class="wb-zone" data-drop-zone="${zone}">
          ${control('place', zone, `${icon('archive')}<strong>${safe(title)}</strong>`, 'class="wb-zone-target"')}
          ${list}
        </div>`;
      }).join('')}
    </div>
    </div>${control('complete', '', icon('check') + safe(languageText(language,task.complete)), `class="wb-primary" ${complete ? '' : 'disabled'}`)}`;
}

function renderDecisions(choices,language) {
  return `<div class="wb-decisions">${choices.map(choice => control('choice',choice.id,safe(languageText(language,choice.text)),'class="wb-choice"')).join('')}</div>`;
}

function renderActivity(entry, row, state, stage, language, icon) {
  const task = stationActivities(entry)[row.id];
  const paused = stationKey(entry) === 'iud' && row.id === 'supervised' && ['requested','stopped'].includes(state.pause);
  const tabletop = stage && !paused && task?.kind !== 'tray' ? renderMiniGameStage(stationKey(entry),state,stage.id,language) : '';
  let content;
  if (paused) {
    const frozen = {...state,games:{...state.games,'insert-iud':{...state.games?.['insert-iud'],progress:.5}}};
    content = `<section class="wb-live-pause" data-procedure-pause="${safe(state.pause)}">
      <h4>${languageText(language,label('Ibu Nisa meminta jeda','Ibu Nisa requests a pause'))}</h4>
      <blockquote>${safe(languageText(language,pauseLines[state.pause]))}</blockquote>
      ${renderDecisions(pauseChoices[state.pause],language)}
    </section><div class="wb-paused-table" inert aria-hidden="true">${renderMiniGameStage('iud',frozen,'insert-iud',language)}</div>`;
  } else if (tabletop) {
    content = tabletop;
  } else if (task?.kind === 'tray') {
    content = renderTray(task,state.placed[row.id] || {},state,entry,language,icon);
  } else if (task) {
    const choices = task.kind === 'pause' ? pauseChoices[state.pause] || pauseChoices[''] : task.choices;
    content = `<p class="wb-cue">${safe(languageText(language,task.kind === 'pause' && state.pause ? pauseLines[state.pause] : task.cue))}</p>
      ${renderDecisions(choices,language)}`;
  } else {
    content = `<p class="wb-cue">${languageText(language,label('Tanyakan kenyamanan Ibu Nisa setelah simulasi dan catat jawabannya.', 'Check Ibu Nisa’s comfort after the simulation and record her reply.'))}</p>
      ${control('guided-finish',row.id,icon('check') + languageText(language,label('Periksa kenyamanan pasien','Check the patient’s comfort')),'class="wb-primary"')}`;
  }
  return `<div class="wb-activity">
    ${control('back', '', icon('arrow-left') + languageText(language,label('Kembali ke langkah','Back to steps')),'class="wb-back"')}
    ${stage ? '' : `<h3>${safe(field(row,'label',language))}</h3>`}
    ${content}
  </div>`;
}

function renderStep(entry, row, attempt, rows, language, icon) {
  const title = safe(field(row, 'label', language));
  if (attempt.done?.[row.id]) return `<li><span class="wb-step wb-done">${icon('check')}<span>${title}</span><span class="sr-only">${languageText(language, label('Selesai', 'Complete'))}</span></span></li>`;
  const required = guidedRequirements(entry,attempt,row);
  const note = required.length ? languageText(language, requirementNote(rows, required)) : '';
  const locked = note ? ' wb-locked' : '';
  const trigger = control('step', row.id, `${icon(locked ? 'lock-keyhole' : 'chevron-right')}<span>${title}</span>`,
    `class="wb-step${locked}" ${note ? `aria-describedby="wb-required-${safe(row.id)}"` : ''}`);
  return `<li>${trigger}${note ? `<small class="wb-lock-hint" id="wb-required-${safe(row.id)}">${safe(note)}</small>` : ''}</li>`;
}

export function procedureElapsed(startedAt, now = Date.now()) {
  const seconds=Math.max(0,Math.floor((now-Number(new Date(startedAt ?? now)))/1000)) || 0;
  return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}

function guideSteps(entry, attempt, state, row, stages, language, allRows) {
  return stages.filter(stage => allRows.some(item => item.id === stage.actionId)).map(stage => {
    const action=allRows.find(item => item.id === stage.actionId);
    const status=attempt.done?.[action.id] || ['good','perfect'].includes(state.grades?.[stage.id]) ? 'done'
      : activeStageFor(entry,state,row)?.id === stage.id ? 'active'
      : guidedRequirements(entry,attempt,action).length ? 'locked' : 'ready';
    return {id:stage.id,label:languageText(language,stage.title),status};
  });
}

export function renderProcedureWorkbench(entry, attempt, language = 'id', icon = () => '') {
  const groups = rehearsalGroups(entry, attempt);
  if (!groups.length) return '';
  const state = taskState(entry,attempt);
  const group = groups.find(g => g.id === state.phase)
    || groups.find(g => g.actions.some(row => !attempt.done?.[row.id]))
    || groups[groups.length - 1];
  const row = group.actions.find(action => action.id === state.step && !attempt.done?.[action.id]
    && (stationActivities(entry)[action.id] || activeStageFor(entry,state,action) || (stationKey(entry) === 'iud' && action.id === 'check-comfort')));
  const stage=activeStageFor(entry,state,row);
  const next = groups[groups.indexOf(group) + 1];
  const readyToAdvance = next && group.actions.every(action => attempt.done?.[action.id]);
  const allRows = groups.flatMap(phase => phase.actions);
  const nav = groups.map((phase, index) => {
    const completed = phase.actions.filter(action => attempt.done?.[action.id]).length;
    return control('phase', phase.id,
      `<small aria-hidden="true">${index + 1}</small><span>${safe(field(phase, 'title', language))}</span><small>${completed}/${phase.actions.length}</small>`,
      `class="wb-phase" aria-pressed="${group.id === phase.id}"`);
  }).join('');
  const stages=procedureStages(stationKey(entry));
  const steps=guideSteps(entry,attempt,state,row,stages,language,allRows);
  const completed=attempt.mode !== 'drill' && allRows.filter(item => !item.optional).every(item => attempt.done?.[item.id]);
  const score=computeProcedureStars(entry,attempt);
  const mentor=mentorStateFor(stationKey(entry),{...state,activeStage:stage?.id,done:attempt.done},language);
  if (completed) {
    mentor.mood='celebrate';
    mentor.banner=languageText(language,label('Latihan selesai','Practice complete'));
    mentor.bubble=languageText(language,label('Lihat hasil latihan, lalu kembali ke pasien atau tinjau checklist.', 'Review how you did, then return to the patient or check the rubric.'));
  } else {
    if (stage) mentor.banner=languageText(language,stage.title);
    if (row && !stage) mentor.banner=field(row,'label',language);
    if (!row) {
      mentor.banner=field(group,'title',language);
      mentor.bubble=languageText(language,label('Pilih langkah untuk melanjutkan latihan pada maneken.', 'Choose a step to continue the manikin rehearsal.'));
    }
    if (state.note?.length) {
      mentor.bubble=languageText(language,state.note);
      mentor.mood=state.attention ? 'caution' : 'cheer';
    }
  }
  return `<section class="procedure-workbench wb-immersive" data-workbench data-phase="${safe(group.id)}" data-activity="${safe(row?.id || '')}" data-guided-step="${safe(stage?.id || '')}" data-attention="${Boolean(state.attention)}" aria-labelledby="procedure-bench-title">
    ${renderProcedureGuide({language,mentor,steps,score:steps.some(step => step.status === 'done') ? score : undefined,elapsed:procedureElapsed(attempt.startedAt),icon})}
    <nav class="wb-phases" aria-label="${languageText(language,label('Tahap prosedur','Procedure stages'))}">${nav}</nav>
    <div class="wb-body">
      ${completed ? renderProcedureScorecard({language,score,icon}) : row ? renderActivity(entry,row,state,stage,language,icon)
        : `<ol class="wb-steps">${group.actions.map(action => renderStep(entry,action,attempt,allRows,language,icon)).join('')}</ol>
          ${readyToAdvance ? control('phase',next.id,safe(field(next,'title',language)) + icon('arrow-right'),'class="wb-primary wb-next"') : ''}`}
    </div>
  </section>`;
}

const workbenchBindings = new WeakMap();

export function bindProcedureWorkbench(root, entry, attempt, language, onChange) {
  if (!root) return;
  const workbench = root.matches('[data-workbench]') ? root : root.querySelector('[data-workbench]');
  if (!workbench) return;
  const frame = root === workbench ? root.parentElement || root : root;
  workbenchBindings.get(frame)?.abort();
  const binding = new AbortController();
  workbenchBindings.set(frame, binding);
  const options = {signal:binding.signal};
  let announcer = frame.nextElementSibling;
  if (!announcer?.hasAttribute('data-workbench-announcer')) {
    announcer = frame.ownerDocument.createElement('span');
    announcer.className = 'sr-only';
    announcer.setAttribute('data-workbench-announcer', '');
    announcer.setAttribute('role', 'status');
    frame.after(announcer);
  }
  function select(command, value, item = '', keyboard = false, miniFocus) {
    const outcome = updateProcedureWorkbench(entry,attempt,command === 'step' ? 'guided-step' : command,value,item);
    if (!outcome) return;
    const nextPhase = outcome.workbench.phase || workbench.dataset.phase;
    const transitioning = nextPhase !== workbench.dataset.phase || outcome.workbench.step !== workbench.dataset.activity;
    const scroll = transitioning ? 0 : workbench.querySelector('.wb-body')?.scrollTop || 0;
    onChange({
      ...outcome,
      patientLine: outcome.patientLine ? languageText(language, outcome.patientLine) : undefined,
      focus: {command,value,keyboard,scroll,miniFocus},
    });
    announcer.textContent = outcome.workbench.note?.length ? languageText(language,outcome.workbench.note) : '';
    const next = frame.querySelector('[data-workbench]') || workbench;
    if (next.querySelector('.wb-scorecard') && !workbench.querySelector('.wb-scorecard')) void playCue('star-win');
    else if (outcome.sound) void playCue(outcome.sound);
    else if (outcome.workbench.attention) void playCue('gentle-warn');
    if (next.dataset.phase !== workbench.dataset.phase || next.dataset.activity !== workbench.dataset.activity) {
      next.querySelector('.wb-body')?.classList.add('wb-entered');
    }
  }
  workbench.addEventListener('click', event => {
    const button = event.target.closest('[data-workbench-command]');
    if (button) {
      select(button.dataset.workbenchCommand, button.dataset.workbenchValue, '', event.detail === 0);
      return;
    }
    const zone = event.target.closest('[data-drop-zone]');
    if (zone) select('place', zone.dataset.dropZone);
  }, options);
  bindMiniGameStage(workbench,{signal:binding.signal,workbench:taskState(entry,attempt),onInput(stepId,input,focus) {
    select('mini-game',stepId,input,Boolean(focus?.keyboard),focus);
  }});
  bindExamDrag(frame,{
    signal:binding.signal,
    sourceSelector:'[data-wb-drag]',
    highlightClass:'wb-drop-ready',
    targetAt(node) {
      const zone=node?.closest('[data-drop-zone]');
      if (zone && workbench.contains(zone)) return zone;
    },
    drop(tool,zone) {
      if (zone) select('place',zone.dataset.dropZone,tool.dataset.workbenchValue);
    },
  });
}

export function focusProcedureWorkbench(root, target) {
  if (!root || !target) return;
  const body = root.querySelector('.wb-body');
  if (body) body.scrollTop = target.scroll ?? 0;
  const pauseButton=root.querySelector('[data-procedure-pause] .wb-choice');
  if (pauseButton && ['mini-game','choice','step'].includes(target.command)) {pauseButton.focus(); return;}
  if (target.miniFocus && focusMiniGameStage(root,target.miniFocus)) return;
  if (['step','choice','mini-game'].includes(target.command) && !root.querySelector(`[data-workbench-command="${target.command}"][data-workbench-value="${target.value}"]`)) {
    if (focusMiniGameStage(root)) return;
  }
  const controls = [...root.querySelectorAll('[data-workbench-command]:not(:disabled)')];
  const matching = controls.find(control => control.dataset.workbenchCommand === target.command
    && control.dataset.workbenchValue === target.value);
  const nextByTask = target.command === 'remove'
    ? controls.find(control => control.dataset.workbenchCommand === 'tool' && control.dataset.workbenchValue === target.value)
    : target.keyboard && target.command === 'tool' && matching?.getAttribute('aria-pressed') === 'true'
    ? controls.find(control => control.dataset.workbenchCommand === 'place')
    : target.command === 'place' && !root.querySelector('[data-attention=true]')
      ? controls.find(control => control.dataset.workbenchCommand === 'complete')
        || controls.find(control => control.dataset.workbenchCommand === 'tool')
      : undefined;
  const useful = controls.find(control => ['tool','complete','choice','guided-finish','step','back'].includes(control.dataset.workbenchCommand));
  const openedActivity = target.command === 'step' && !matching
    && controls.find(control => ['tool', 'choice'].includes(control.dataset.workbenchCommand));
  (nextByTask || matching || openedActivity || useful || controls[0])?.focus({ preventScroll: !target.keyboard });
}
