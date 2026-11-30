import { test } from 'node:test';
import { equal, match, ok } from 'node:assert/strict';
import { computeProcedureStars, mentorStateFor, procedureStages, renderMiniGameStage, updateMiniGame } from '../src/procedures-games.js';
import { miniGameGestureInput } from '../src/procedures-game-stage.js';

function game(stationId, stepId, initial = {}) {
  let workbench = initial;
  return {
    input(input) {
      const result = updateMiniGame(stationId, workbench, stepId, input);
      workbench = result.workbench;
      return result;
    },
    set(values) { workbench = { ...workbench, ...values }; },
    reload() { workbench = JSON.parse(JSON.stringify(workbench)); },
    get workbench() { return workbench; },
  };
}

test('arm landmark must be posterior to the sulcus at the correct proximal distance', () => {
  const mark = game('implant', 'mark-site');
  equal(mark.input({ proximalCm: 9, posteriorCm: 0 }).grade, 'retry');
  equal(mark.input({ proximalCm: 8.5, posteriorCm: 4 }).completed, true);
  equal(mark.workbench.games['mark-site'].retries, 1);
});

test('implant subdermal advance overshoot resets locally before a clean repeat', () => {
  const trocar = game('implant', 'trocar-insert', { other: { done: true } });
  equal(trocar.input({ progress: 0.5, depth: 0.25, steady: 0.92 }).completed, false);
  equal(trocar.input({ progress: 1, depth: 0.92, steady: 0.9 }).grade, 'retry');
  equal(trocar.workbench.games['trocar-insert'].progress, 0);
  equal(trocar.input({ progress: 1, depth: 0.25, steady: 0.92 }).completed, true);
  equal(trocar.workbench.other.done, true);
});

test('antisepsis covers the marked site and dries before the slow anaesthetic glide', () => {
  const swab = game('implant', 'antisepsis');
  equal(swab.input({ command: 'inject', progress: 1, speed: 0.35 }).completed, false);
  for (let count = 0; count < 4; count++) swab.input({ command: 'wipe' });
  equal(swab.input({ command: 'inject', progress: 1, speed: 0.35 }).completed, false);
  swab.input({ command: 'dry' });
  equal(swab.input({ command: 'inject', progress: 1, speed: 2 }).grade, 'retry');
  equal(swab.input({ command: 'inject', progress: 1, speed: 0.35 }).completed, true);
});

test('rod confirmation requires both ends after implant insertion', () => {
  const palpate = game('implant', 'verify-placement');
  palpate.input({ command: 'palpate-near' });
  equal(palpate.input({ command: 'verify' }).completed, false);
  match(palpate.input({ command: 'palpate-far' }).feedback[1], /felt both ends/i);
  equal(palpate.input({ command: 'verify' }).completed, true);
});

test('IUD sounding stops at the 7 cm phantom target and recovers after overshooting', () => {
  const sound = game('iud', 'sound-uterus');
  equal(sound.input({ depthCm: 10.5, speed: 0.9 }).grade, 'retry');
  equal(sound.input({ depthCm: 7.5, speed: 0.35 }).grade, 'retry');
  equal(sound.input({ depthCm: 6, speed: 0.35 }).completed, false);
  equal(sound.input({ depthCm: 7, resistance: true }).grade, 'retry');
  equal(sound.input({ depthCm: 7, speed: 0.35 }).completed, true);
  equal(sound.workbench.soundedCm, 7);
});

test('flange requires folded arms and exact measurement from the current chart', () => {
  const flange = game('iud', 'set-flange', { soundedCm: 7 });
  equal(flange.input({ command: 'lock', flangeCm: 7 }).completed, false);
  flange.input({ command: 'fold' });
  equal(flange.input({ command: 'lock', flangeCm: 7.5 }).grade, 'retry');
  equal(flange.input({ command: 'lock', flangeCm: 7 }).completed, true);
});

test('IUD pauses halfway even on a full-span gesture and releases only following renewed consent', () => {
  const insert = game('iud', 'insert-iud');
  const interrupted = insert.input({ progress: 1, speed: 0.25, release: true });
  equal(interrupted.pauseRequested, true);
  equal(interrupted.completed, false);
  equal(interrupted.workbench.games['insert-iud'].progress, 0.5);
  insert.set({ pause: 'requested' });
  insert.reload();
  equal(insert.input({ progress: 1, speed: 0.25, release: true }).completed, false);
  insert.set({ pause: 'stopped' });
  equal(insert.input({ progress: 1, speed: 0.25, release: true }).completed, false);
  insert.set({ pause: 'ready' });
  equal(insert.input({ command: 'release' }).completed, false);
  equal(insert.input({ progress: 1, speed: 0.25 }).completed, false);
  equal(insert.input({ command: 'release' }).completed, true);
});

test('IUD thread trim measures from the external os and follows the selected kit bounds', () => {
  const trim = game('iud', 'trim-threads');
  equal(trim.input({ cutCm: 0.8 }).grade, 'retry');
  equal(trim.input({ cutCm: 2.9 }).grade, 'retry');
  equal(trim.input({ cutCm: 3 }).completed, true);
  equal(trim.workbench.games['trim-threads'].cutCm, 3);
});

test('vigorous newborn care requires drying, replacing the wet towel and breathing assessment', () => {
  const newborn = game('apn', 'newborn-warm-dry');
  equal(newborn.input({ command: 'suction' }).grade, 'retry');
  equal(newborn.input({ command: 'skin-to-skin' }).completed, false);
  newborn.input({ command: 'breathing' });
  for (const command of ['dry-head', 'dry-body', 'dry-legs']) newborn.input({ command });
  equal(newborn.input({ command: 'skin-to-skin' }).completed, false);
  newborn.input({ command: 'replace-towel' });
  equal(newborn.input({ command: 'skin-to-skin' }).completed, true);
});

test('mentor and stars handle perfect, retried, empty and legacy workbench states', () => {
  const done = { 'select-equipment': true, supervised: true, 'verify-placement': true };
  const grades = Object.fromEntries(procedureStages('implant').map(stage => [stage.id, 'perfect']));
  equal(computeProcedureStars({ id: 'implant' }, { done, workbench: { grades } }).stars, 3);
  equal(computeProcedureStars({ id: 'implant' }, { done }).stars, 1);
  equal(computeProcedureStars({ id: 'implant' }, { done, workbench: { grades: {
    ...grades, antisepsis: 'good', 'trocar-insert': 'good',
  } } }).stars, 2);
  equal(computeProcedureStars({ id: 'implant' }, {}).stars, 1);
  const cautious = mentorStateFor('iud', { step: 'supervised', pause: 'requested' }, 'en');
  equal(cautious.mood, 'caution');
  match(cautious.bubble, /stop/i);
  ok(procedureStages('apn').some(stage => stage.id === 'newborn-warm-dry' && stage.actionId === 'newborn'));
});

test('canvas traces convert to scaled measurements and catch momentary depth departures', () => {
  const mark = miniGameGestureInput('mark-site', [{ x: 500, y: 389 }]);
  equal(mark.proximalCm, 9);
  equal(mark.posteriorCm, 4);
  const tooDeep = miniGameGestureInput('trocar-insert', [
    { x: 500, y: 389 }, { x: 549, y: 452 }, { x: 630, y: 373 },
  ], {}, 1100);
  equal(tooDeep.progress, 1);
  equal(updateMiniGame('implant', {}, 'trocar-insert', tooDeep).grade, 'retry');
  equal(miniGameGestureInput('sound-uterus', [{ x: 470, y: 460 }, { x: 512, y: 155 }], {}, 700).depthCm, 7);
});

test('stage markup includes illustrated canvas, bilingual controls and accessible precision input', () => {
  const html = renderMiniGameStage('iud', {}, 'sound-uterus', 'en');
  match(html, /proc-stage-iud\.webp/);
  match(html, /data-pg-canvas/);
  match(html, /<label for="pg-ranger-depthCm">Slide the sound<\/label>/);
  match(html, /id="pg-ranger-depthCm" type="range"/);
  match(html, /aria-valuetext="0 cm"/);
  match(html, /data-pg-command="measure"/);
  match(renderMiniGameStage('implant', {}, 'mark-site', 'id'), /epikondilus/iu);
});

test('a sounding stroke cannot use the fundal reading outside the trainer canal', () => {
  const offCanal = miniGameGestureInput('sound-uterus', [
    {x:470,y:460}, {x:741,y:328}, {x:512,y:155},
  ], {}, 900);
  equal(offCanal.resistance,true);
  equal(updateMiniGame('iud',{},'sound-uterus',offCanal).grade,'retry');
});

test('tactile stages preserve keyboard access without one-click advancement or injection', () => {
  const trocar = renderMiniGameStage('implant',{},'trocar-insert','en');
  match(trocar,/data-pg-tent/);
  match(trocar,/pg-ranger-progress/);
  ok(!trocar.includes('data-pg-command="advance"'));
  const syringing = renderMiniGameStage('implant',{games:{antisepsis:{dry:true}}},'antisepsis','en');
  match(syringing,/data-pg-wheal/);
  match(syringing,/pg-ranger-plunger/);
  ok(!syringing.includes('data-pg-command="inject"'));
  const insertion = renderMiniGameStage('iud',{pause:'ready',games:{'insert-iud':{progress:1}}},'insert-iud','en');
  match(insertion,/pg-release-trigger.*data-pg-command="release"/);
});

test('newborn breathing check is graded after three observed chest rises', () => {
  const care = game('apn','newborn-warm-dry',{games:{'newborn-warm-dry':{freshTowel:true,areas:['head','body','legs']}}});
  care.input({command:'breath-count'});
  care.input({command:'breath-count'});
  equal(care.input({command:'skin-to-skin'}).completed,false);
  care.input({command:'breath-count'});
  equal(care.input({command:'skin-to-skin'}).completed,true);
});
