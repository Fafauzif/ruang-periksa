export { bindMiniGameStage, focusMiniGameStage, renderMiniGameStage } from './procedures-game-stage.js';

const scene = (id, actionId, title, cue, commit = true) => ({ id, actionId, title, cue, commit });

const prepare = scene('select-equipment', 'select-equipment', ['Siapkan baki', 'Set out the equipment'],
  ['Pilih kit, kasa steril, dan petunjuk produk. Tempatkan tiap benda sesuai fungsinya.', 'Choose the kit, sterile gauze, and product instructions. Put each item where you will use it.']);

const stages = {
  implant: [
    prepare,
    scene('mark-site', 'supervised', ['Tandai lokasi insersi', 'Mark the insertion site'],
      ['Pada lengan non-dominan, cari titik 8–10 cm proksimal dari epikondilus medial dan 3–5 cm posterior dari alur biseps–triseps.',
        'On the non-dominant arm, find a site 8–10 cm proximal to the medial epicondyle and 3–5 cm posterior to the biceps–triceps sulcus.'], false),
    scene('antisepsis', 'supervised', ['Bersihkan dan siapkan anestesi', 'Clean and prepare anaesthesia'],
      ['Bersihkan area manekin dari tengah ke luar. Biarkan antiseptik mengering, lalu simulasikan pemberian anestesi perlahan.',
        'Clean the trainer from the centre outward. Allow the antiseptic to dry, then rehearse a slow anaesthetic injection.'], false),
    scene('trocar-insert', 'supervised', ['Majukan aplikator secara superfisial', 'Advance the applicator superficially'],
      ['Jaga ujung aplikator pada jalur subdermal model. Gerakkan perlahan sampai penanda akhir.',
        'Keep the applicator tip in the trainer’s subdermal band. Advance slowly to the final marker.']),
    scene('verify-placement', 'verify-placement', ['Raba kedua ujung implan', 'Feel both ends of the implant'],
      ['Raba sepanjang batang implan sampai kedua ujungnya terasa, lalu konfirmasi.',
        'Feel along the implant until you identify both ends, then confirm palpability.']),
  ],
  iud: [
    prepare,
    scene('sound-uterus', 'assessment', ['Ukur kedalaman model uterus', 'Sound the uterine trainer'],
      ['Majukan sonde perlahan. Hentikan saat ujung menyentuh batas fundus model; jangan mendorong saat ada tahanan.',
        'Advance the sound gently. Stop when the tip reaches the trainer’s fundus. Never push against resistance.']),
    scene('set-flange', 'supervised', ['Atur penanda kedalaman', 'Set the depth flange'],
      ['Lipat lengan T ke dalam tabung, lalu atur dan kunci penanda biru sesuai kedalaman yang baru diukur.',
        'Fold the T arms into the tube, then set and lock the blue flange at the depth you measured.'], false),
    scene('insert-iud', 'supervised', ['Majukan dan lepaskan IUD', 'Advance and release the IUD'],
      ['Majukan alat perlahan pada model bersama pembimbing. Hentikan gerakan jika pasien meminta jeda.',
        'Advance the inserter gently on the trainer with supervision. Stop moving if the patient asks to pause.']),
    scene('trim-threads', 'check-comfort', ['Ukur dan potong benang', 'Measure and trim the threads'],
      ['Sejajarkan gunting dengan garis 3 cm dari ostium luar pada model. Ikuti panjang sesuai petunjuk kit pada pemeriksaan klinis.',
        'Align the scissors with the 3 cm mark from the external os on this trainer. Follow the device instructions in clinical practice.'], false),
  ],
  apn: [
    scene('support', 'support', ['Dampingi pilihan ibu', 'Respect the mother’s preferences'],
      ['Jaga privasi dan pastikan pendamping yang dipilih ibu dapat hadir.', 'Protect privacy and welcome the companion the mother has chosen.']),
    scene('readiness', 'readiness', ['Siapkan area ibu dan bayi', 'Set up the maternal and newborn areas'],
      ['Tempatkan tiap alat di sisi yang sesuai. Pastikan kain kering dan hangat siap.', 'Sort the supplies by where they are used. Have a warm, dry towel ready.']),
    scene('escalation', 'escalation', ['Tanggapi temuan pemantauan', 'Respond to monitoring findings'],
      ['Jika temuan mengkhawatirkan, minta bantuan tim dan sampaikan hasil pemantauan.', 'If findings are concerning, call for the team and describe what you observed.']),
    scene('supervised', 'supervised', ['Lanjutkan bersama pembimbing', 'Continue with the supervisor'],
      ['Konfirmasi kondisi dan pilihan posisi dengan ibu sebelum melanjutkan.', 'Check the mother’s condition and position preference before continuing.']),
    scene('newborn-warm-dry', 'newborn', ['Keringkan bayi dan nilai napas', 'Dry the baby and assess breathing'],
      ['Keringkan segera sambil menilai napas. Ganti kain basah, lalu pertahankan kehangatan dan kontak kulit pada bayi yang stabil.',
        'Dry promptly while assessing breathing. Replace wet linen, then keep the stable baby warm and skin-to-skin.']),
  ],
};

export const procedureStages = stationId => Object.hasOwn(stages, stationId) ? stages[stationId] : [];
const aliases = { 'antisepsis-anaesthesia': 'antisepsis', 'palpate-rod': 'verify-placement', newborn: 'newborn-warm-dry' };
const resolveId = id => Object.hasOwn(aliases, id) ? aliases[id] : id;
const text = (id, en) => [id, en];
const localize = (language, value) => value?.[language === 'en' ? 1 : 0] ?? '';
const neutral = text('Lanjutkan perlahan.', 'Continue gently.');
const success = text('Langkah selesai.', 'Step complete.');
const blockedPause = text('Berhenti dulu. Dengarkan Ibu Nisa dan pastikan ia ingin melanjutkan.',
  'Stop here. Listen to Nisa and check that she wants to continue.');
const doneStage = (workbench, id) => ['good', 'perfect'].includes(workbench.grades?.[id]);

export function activeProcedureStage(stationId, workbench = {}, actionId) {
  const matches = procedureStages(stationId).filter(stage => stage.actionId === actionId);
  return matches.find(stage => !doneStage(workbench, stage.id)) ?? null;
}

export function mentorStateFor(stationId, workbench = {}, language = 'id') {
  const all = procedureStages(stationId);
  const active = all.find(stage => stage.id === workbench.activeGame && !doneStage(workbench, stage.id))
    ?? activeProcedureStage(stationId, workbench, workbench.step)
    ?? all.find(stage => !doneStage(workbench, stage.id));
  const completed = all.length > 0 && all.every(stage => doneStage(workbench, stage.id));
  const paused = stationId === 'iud' && ['requested', 'stopped'].includes(workbench.pause);
  const moment = paused || workbench.attention ? 'caution' : completed ? 'celebrate'
    : workbench.gameMood === 'cheer' ? 'cheer' : workbench.gameMood === 'caution' ? 'caution' : 'guide';
  const note = Array.isArray(workbench.note) ? workbench.note : null;
  const bubble = paused ? blockedPause : completed ? text('Baki sudah rapi. Mari tinjau hasilnya.', 'The bench is ready. Let’s review how it went.')
    : note ?? active?.cue ?? neutral;
  return {
    mood: moment,
    banner: localize(language, active?.title ?? text('Demonstrasi selesai', 'Rehearsal complete')),
    bubble: localize(language, bubble),
    stepIndex: active ? all.indexOf(active) : Math.max(0, all.length - 1),
    totalSteps: all.length,
  };
}

export function computeProcedureStars(entry, attempt = {}) {
  const stationId = entry?.stationId || entry?.id;
  const included = procedureStages(stationId).filter(stage => attempt.mode !== 'drill' || attempt.target?.includes(stage.actionId));
  const workbench = attempt.workbench ?? {};
  const perfectCount = included.filter(stage => workbench.grades?.[stage.id] === 'perfect').length;
  const completedCount = included.filter(stage => doneStage(workbench, stage.id) || attempt.done?.[stage.actionId]).length;
  const complete = Boolean(included.length && completedCount === included.length);
  const stars = complete && perfectCount === included.length ? 3
    : complete && perfectCount * 2 >= included.length ? 2 : 1;
  const stamp = stars === 3 ? text('Semua tahap tepat', 'All stages precise') : complete
    ? text('Demonstrasi selesai', 'Rehearsal complete') : text('Latihan masih berjalan', 'Practice in progress');
  return { stars, stamp, perfectCount, totalStages: included.length, completedCount, complete };
}

const outcome = (game, feedback = neutral, details = {}) => ({ game, feedback, ...details });
const reject = (game, feedback, reset = {}) =>
  outcome({ ...game, ...reset, retries: (game.retries ?? 0) + 1 }, feedback, { grade: 'retry', sound: 'gentle-warn' });
const complete = (game, precise, feedback = success, sound = 'step-ok') =>
  outcome(game, feedback, { completed: true, grade: !game.retries && precise ? 'perfect' : 'good', sound });

const finiteIn = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const approx = (value, target, tolerance) => Math.abs(value - target) <= tolerance + Number.EPSILON * 10;
const bounded = (value, min, max) => Math.max(min, Math.min(max, value));
const numbers = new Set(['proximalCm', 'posteriorCm', 'depth', 'depthCm', 'flangeCm', 'cutCm']);
const adjustable = {
  'mark-site': { proximalCm: [0, 12], posteriorCm: [0, 6] },
  'trocar-insert': { depth: [0, 1] },
  'sound-uterus': { depthCm: [0, 10.5] },
  'set-flange': { flangeCm: [5.5, 9] },
  'trim-threads': { cutCm: [0, 5] },
};

function mark(game, input) {
  const proximalCm = input.proximalCm ?? game.proximalCm ?? 6;
  const posteriorCm = input.posteriorCm ?? game.posteriorCm ?? 2;
  const updated = { ...game, proximalCm, posteriorCm };
  if (!finiteIn(proximalCm, 8, 10) || !finiteIn(posteriorCm, 3, 5)) {
    return reject(updated, text('Cari titik di atas triseps, 8–10 cm proksimal dan 3–5 cm di belakang alur.',
      'Find the point over triceps, 8–10 cm proximal and 3–5 cm posterior to the sulcus.'));
  }
  return complete(updated, approx(proximalCm, 9, .55) && approx(posteriorCm, 4, .55),
    text('Titik berada pada area yang benar di model.', 'The point is in the correct region of the trainer.'));
}

function antisepsis(game, input) {
  const sectors = game.sectors ?? [];
  if (input.command === 'wipe') {
    const valid = ['top', 'right', 'bottom', 'left'];
    const added = input.sectors?.filter(sector => valid.includes(sector)) ?? [valid.find(sector => !sectors.includes(sector))].filter(Boolean);
    const covered = [...new Set([...sectors, ...added])];
    return outcome({ ...game, sectors: covered }, covered.length >= 4
      ? text('Area sudah dibersihkan. Tunggu sampai antiseptik kering.', 'The area is clean. Wait for the antiseptic to dry.')
      : text('Lanjutkan sapuan melingkar ke luar.', 'Continue the circular swab outward.'));
  }
  if (input.command === 'dry' && sectors.length >= 4) {
    return outcome({ ...game, dry: true }, text('Area sudah kering pada model. Simulasikan anestesi perlahan.', 'The trainer is dry. Rehearse giving the anaesthetic slowly.'));
  }
  if (input.command !== 'inject' || !game.dry) {
    return outcome(game, text('Bersihkan semua area dan tunggu sampai antiseptik kering.', 'Cover all regions and wait for the antiseptic to dry.'));
  }
  if ((input.speed ?? 0) > 1.1) return reject(game, text('Gerakkan plunger lebih perlahan.', 'Move the plunger more slowly.'), { progress: 0 });
  const progress = input.progress ?? 1;
  if (!finiteIn(progress, 0, 1)) return outcome(game);
  return progress === 1 ? complete({ ...game, progress }, (input.speed ?? 0) <= .6,
    text('Anestesi simulasi selesai. Konfirmasi area baal sebelum insersi.', 'Simulated anaesthesia is complete. Confirm the area is numb before insertion.'))
    : outcome({ ...game, progress });
}

function trocar(game, input) {
  const progress = input.progress ?? Math.min(1, (game.progress ?? 0) + .25);
  const depth = input.depth ?? game.depth ?? .25;
  const steady = input.steady ?? .95;
  if (!finiteIn(progress, 0, 1) || !finiteIn(depth, 0, 1)) return outcome(game);
  if (depth > .4 || depth < .15 || steady < .45) return reject(game,
    depth > .4 ? text('Terlalu dalam. Tarik kembali di manekin dan ikuti jalur dekat permukaan kulit.',
      'Too deep. Withdraw on the trainer and follow the channel just under the skin.')
      : depth < .15 ? text('Ujung keluar dari jalur. Mulai kembali pada lapisan subdermal model.',
        'The tip left the channel. Restart in the subdermal layer of the trainer.')
        : text('Sangga tangan dan majukan aplikator lebih perlahan.', 'Support your hand and advance the applicator more steadily.'),
    { progress: 0, depth: .25 });
  const next = { ...game, progress, depth, steady };
  return progress < 1 ? outcome(next)
    : complete(next, steady >= .85 && finiteIn(depth, .20, .33),
      text('Aplikator mencapai penanda akhir pada jalur subdermal.', 'The applicator reached the final marker in the subdermal channel.'));
}

function palpate(game, input) {
  const ends = [...new Set([...(game.ends ?? []), ...(input.ends ?? []).filter(end => ['near', 'far'].includes(end))])];
  if (input.command === 'verify') {
    return ['near', 'far'].every(end => ends.includes(end)) ? complete({...game,ends}, true,
      text('Kedua ujung batang implan teraba pada manekin.', 'Both ends of the implant are palpable on the trainer.'))
      : outcome(game, text('Raba kedua ujung sebelum mencatat hasil.', 'Feel both ends before recording the result.'));
  }
  const marked = input.ends ?? [input.command?.slice(8)];
  const next = [...new Set([...ends,...marked.filter(end => ['near','far'].includes(end))])];
  const feedback = next.length === 2
    ? text('Kedua ujung sudah teraba. Konfirmasi temuan Anda.', 'You have felt both ends. Confirm your finding.')
    : text('Teruskan palpasi ke ujung batang yang lain.', 'Continue palpating to the other end of the rod.');
  return outcome({...game,ends:next},feedback);
}

function soundUterus(game, input) {
  const depthCm = input.depthCm ?? game.depthCm ?? 0;
  const speed = input.speed ?? 0;
  if (!finiteIn(depthCm, 0, 15)) return outcome(game);
  if (input.resistance || depthCm > 7.22 || speed > 1.15) return reject(game,
    input.resistance ? text('Ada tahanan. Berhenti dan minta pembimbing menilai kembali jalur model.',
      'You feel resistance. Stop and ask the supervisor to reassess the trainer’s path.')
      : depthCm > 7.22 ? text('Anda melewati batas model. Tarik kembali; berhenti tepat saat menyentuh fundus.',
        'You passed the trainer’s stop. Withdraw and stop when the tip reaches the fundus.')
        : text('Majukan sonde lebih perlahan sampai terasa batas model.', 'Advance the sound more gently to feel the trainer’s stop.'),
    { depthCm: 0 });
  if (!approx(depthCm, 7, .21)) return outcome({ ...game, depthCm },
    text('Sonde belum mencapai fundus model.', 'The sound has not reached the trainer’s fundus.'));
  const result = complete({ ...game, depthCm: 7 }, speed <= .65,
    text('Kedalaman uterus model ini 7,0 cm. Pakai ukuran itu untuk mengatur penanda.', 'This uterine trainer measures 7.0 cm. Use that measurement to set the flange.'));
  return { ...result, patch: { soundedCm: 7 } };
}

function setFlange(workbench, game, input) {
  if (input.command === 'fold') return outcome({ ...game, folded: true },
    text('Kedua lengan T masuk ke tabung. Sesuaikan kedalaman penanda.', 'The T arms are in the tube. Match the flange to the measured depth.'));
  if (!game.folded) return outcome(game, text('Lipat kedua lengan T sebelum mengunci penanda.', 'Fold both T arms before locking the flange.'));
  const target = workbench.soundedCm;
  if (!Number.isFinite(target)) return outcome(game, text('Ukur kedalaman model terlebih dahulu.', 'Sound the trainer first.'));
  const flangeCm = input.flangeCm ?? game.flangeCm ?? 6;
  if (!finiteIn(flangeCm, 5.5, 9)) return outcome(game);
  if (!approx(flangeCm, target, .06)) return reject({ ...game, flangeCm },
    text('Penanda belum sejajar dengan ukuran sonde. Geser dan coba lagi.', 'The flange does not match the sounding depth. Adjust it and try again.'));
  return complete({ ...game, flangeCm: target, locked: true }, true,
    text('Penanda terkunci pada kedalaman model yang diukur.', 'The flange is locked at the measured trainer depth.'));
}

function insertIud(workbench, game, input) {
  const pause = workbench.pause;
  if (['requested', 'stopped'].includes(pause)) return outcome(game, blockedPause);
  const previous = game.progress ?? (pause === 'ready' ? .5 : 0);
  const progress = input.progress ?? Math.min(1, previous + .25);
  const release = input.release || input.command === 'release';
  if (!finiteIn(progress, 0, 1)) return outcome(game);
  if (pause !== 'ready' && progress >= .5) {
    return outcome({ ...game, progress: .5 }, blockedPause, { pauseRequested: true, sound: 'gentle-warn' });
  }
  if (input.resistance || (input.speed ?? 0) > 1.1 || input.offPath) return reject(game,
    text('Berhenti bila ada tahanan atau alat keluar dari jalur. Lanjutkan perlahan pada model.',
      'Stop if you meet resistance or move off course. Resume gently on the trainer.'), { progress: pause === 'ready' ? .5 : 0 });
  if (release) {
    if (pause !== 'ready' || previous < 1) return outcome(game,
      text('Tunggu persetujuan baru, lalu capai penanda akhir sebelum melepaskan alat.',
        'Wait for renewed consent, then reach the final stop before releasing the device.'));
    return complete({ ...game, progress: 1, released: true }, true,
      text('IUD terlepas pada posisi akhir simulasi.', 'The IUD was released at the trainer’s final position.'));
  }
  const safeProgress = pause === 'ready' ? Math.max(.5, progress) : progress;
  return outcome({ ...game, progress: safeProgress }, safeProgress >= 1
    ? text('Penanda akhir tercapai. Tahan posisi dan lepaskan IUD.', 'The final stop is reached. Hold position and release the IUD.')
    : neutral);
}

function trim(game, input) {
  const cutCm = input.cutCm ?? game.cutCm ?? 1.5;
  if (!finiteIn(cutCm, 0, 5)) return outcome(game);
  if (!finiteIn(cutCm, 3, 4)) return reject({ ...game, cutCm },
    text('Posisikan ulang gunting. Petunjuk perangkat latihan ini menargetkan 3–4 cm dari ostium luar.',
      'Reposition the scissors. This practice device specifies 3–4 cm beyond the external os.'));
  return complete({ ...game, cutCm, cut: true }, approx(cutCm, 3, .12),
    text('Benang model terpotong. Selanjutnya periksa kenyamanan pasien.', 'The practice threads are trimmed. Check the patient’s comfort next.'), 'snip');
}

const newbornZones = ['head', 'body', 'legs'];
function newborn(game, input) {
  const areas = game.areas ?? [];
  if (input.command?.startsWith('dry-') || input.areas) {
    const selected = (input.areas ?? [input.command.slice(4)]).filter(area => newbornZones.includes(area));
    const dried = [...new Set([...areas, ...selected])];
    return outcome({ ...game, areas: dried }, dried.length === newbornZones.length
      ? text('Bayi sudah kering. Ganti kain basah dengan kain hangat dan kering.',
        'The baby is dry. Replace the wet linen with a warm, dry towel.')
      : text('Lanjutkan mengeringkan bagian yang masih basah sambil memperhatikan napas.',
        'Dry the remaining areas while watching the baby’s breathing.'));
  }
  if (input.command === 'replace-towel') return areas.length === newbornZones.length
    ? outcome({ ...game, freshTowel: true }, text('Kain basah sudah diganti.', 'The wet towel has been replaced.'))
    : outcome(game, text('Keringkan seluruh area model terlebih dahulu.', 'Dry all areas of the trainer first.'));
  if (input.command === 'breath-count' && !game.breathing) {
    const breathCount = Math.min(3, (game.breathCount ?? 0) + 1);
    if (breathCount < 3) return outcome({...game,breathCount}, text('Amati satu gerak dada lagi.', 'Watch for another chest rise.'));
    return newborn({...game,breathCount}, {command:'breathing'});
  }
  if (input.command === 'breathing') return outcome({ ...game, breathing: true },
    text('Bayi pada skenario ini menangis dan bernapas spontan. Bila apnea atau megap-megap, segera minta bantuan dan ikuti alur resusitasi neonatal.',
      'This baby cries and breathes spontaneously. For apnoea or gasping, call for help immediately and follow the neonatal resuscitation pathway.'));
  if (input.command === 'suction') return reject(game,
    text('Bayi ini bernapas spontan. Pengisapan rutin tidak diperlukan.',
      'This baby is breathing spontaneously. Routine suction is unnecessary.'));
  if (input.command === 'skin-to-skin') return game.freshTowel && game.breathing
    ? complete({ ...game, warmed: true }, true, text('Bayi tetap hangat dalam kontak kulit, dengan napas terus dipantau.',
      'The baby remains warm and skin-to-skin, with breathing monitored.'))
    : outcome(game, text('Keringkan bayi, ganti kain basah, dan nilai napas terlebih dahulu.',
      'Dry the baby, replace wet linen, and assess breathing before completing this step.'));
  return outcome(game);
}

export function updateMiniGame(stationId, workbench = {}, requestedStepId, input = {}) {
  const stepId = resolveId(requestedStepId);
  if (!procedureStages(stationId).some(stage => stage.id === stepId)) return { workbench, completed: false, feedback: neutral };
  const game = workbench.games?.[stepId] ?? {};
  if (doneStage(workbench, stepId)) return { workbench, completed: true, grade: workbench.grades[stepId], feedback: success };
  let result;
  if (input.command === 'adjust') {
    const bounds = numbers.has(input.key) ? adjustable[stepId]?.[input.key] : null;
    result = bounds && Number.isFinite(input.value)
      ? outcome({ ...game, [input.key]: bounded(input.value, ...bounds) }, []) : outcome(game);
  } else {
    switch (stepId) {
      case 'mark-site': result = mark(game, input); break;
      case 'antisepsis': result = antisepsis(game, input); break;
      case 'trocar-insert': result = trocar(game, input); break;
      case 'verify-placement': result = palpate(game, input); break;
      case 'sound-uterus': result = soundUterus(game, input); break;
      case 'set-flange': result = setFlange(workbench, game, input); break;
      case 'insert-iud': result = insertIud(workbench, game, input); break;
      case 'trim-threads': result = trim(game, input); break;
      case 'newborn-warm-dry': result = newborn(game, input); break;
      default: result = outcome(game);
    }
  }
  const { game: updated, patch, completed = false, feedback, grade, pauseRequested, sound } = result;
  return {
    workbench: {
      ...workbench, ...patch, activeGame: stepId,
      games: { ...workbench.games, [stepId]: updated },
      grades: { ...workbench.grades, ...(completed ? { [stepId]: grade } : {}) },
      gameMood: grade === 'retry' || pauseRequested ? 'caution' : completed ? 'cheer' : 'guide',
    },
    completed, grade, feedback, pauseRequested, sound,
  };
}
