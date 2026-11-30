import { test } from 'node:test';
import { deepEqual, equal, match } from 'node:assert/strict';
import { extraCases } from '../src/extra-cases.js';
import { assessAttempt, recordConversationActions, RUBRIC_VERSION } from '../src/assessment.js';
import { focusProcedureWorkbench, procedureDialogueChoices, procedurePatientOverride, renderProcedureWorkbench, resolveProcedureDialogue, updateProcedureWorkbench } from '../src/procedures.js';

function rehearsal(caseId, input = {}) {
  const entry = extraCases.find(item => item.id === caseId);
  const attempt = { done: {}, mode: 'practice', ...input };
  return {
    entry,
    attempt,
    act(command, value, item) {
      const result = updateProcedureWorkbench(entry, attempt, command, value, item);
      if (!result) return null;
      attempt.workbench = result.workbench;
      if (result.actionId) attempt.done[result.actionId] = true;
      return result;
    },
  };
}

test('Implant equipment requires the correct kit and all of the tools in their areas', () => {
  const { act, attempt, entry } = rehearsal('implant');
  act('step', 'select-equipment');
  match(renderProcedureWorkbench(entry, attempt, 'en'), /Training implant kit/);
  equal(act('complete', ''), null);
  equal(act('place', 'prep', 'iud').workbench.attention, true);
  equal(act('place', 'prep', 'instructions').workbench.attention, true);
  act('tool', 'implant');
  act('place', 'prep');
  act('place', 'prep', 'gauze');
  act('place', 'docs', 'instructions');
  equal(act('complete', '').actionId, 'select-equipment');
  deepEqual(attempt.workbench.placed['select-equipment'], {
    implant: 'prep', gauze: 'prep', instructions: 'docs',
  });
});

test('IUD has to pause for the patient and get a fresh agreement', () => {
  const { act, attempt, entry } = rehearsal('iud');
  equal(act('step', 'supervised').workbench.attention, true);
  equal(act('choice', 'finish'), null);
  Object.assign(attempt.done, Object.fromEntries(['consent', 'hygiene', 'check-eligibility',
    'plan-pain', 'select-equipment', 'assessment'].map(id => [id, true])));
  act('step', 'supervised');
  match(act('choice', 'request').patientLine[0], /nyeri/);
  equal(act('choice', 'continue').actionId, undefined);
  equal(act('choice', 'finish'), null);
  match(procedurePatientOverride(entry, attempt, ['consent'], 'en'), /hurts/);
  act('choice', 'stop');
  equal(act('choice', 'continue').workbench.attention, true);
  match(procedurePatientOverride(entry, attempt, ['consent'], 'en'), /need a moment/);
  match(act('choice', 'confirm').patientLine[1], /happy to continue/);
  equal(procedurePatientOverride(entry, attempt, ['consent'], 'en'), undefined);
  equal(act('choice', 'finish').actionId, 'supervised');
});

test('APN separates maternal and newborn kits and credits choices only when applicable', () => {
  const { act, attempt } = rehearsal('apn');
  equal(act('step', 'newborn').workbench.attention, true);
  act('step', 'escalation');
  equal(act('choice', 'continue').actionId, undefined);
  equal(act('choice', 'call').actionId, 'escalation');
  Object.assign(attempt.done, { hygiene: true, 'review-status': true });
  act('step', 'readiness');
  equal(act('place', 'birth', 'towel').workbench.attention, true);
  act('place', 'newborn', 'towel');
  act('place', 'birth', 'maternal');
  act('place', 'newborn', 'newborn');
  equal(act('complete', '').actionId, 'readiness');
  equal(act('step', 'newborn').workbench.attention, true);
  Object.assign(attempt.done, { supervised: true });
  act('step', 'newborn');
  equal(act('choice', 'weight').actionId, undefined);
  equal(act('choice', 'breathing').actionId, 'newborn');
});

test('A focused retry works with legacy saved state and does not repeat unrelated prerequisites', () => {
  const { act } = rehearsal('implant', {
    mode: 'drill', target: ['verify-placement'], workbench: { phase: 'setup' },
  });
  act('step', 'verify-placement');
  equal(act('choice', 'visual').actionId, undefined);
  equal(act('choice', 'palpate').actionId, 'verify-placement');
});

test('Returning a placed tool clears tray readiness until it is placed again', () => {
  const { act, attempt, entry } = rehearsal('implant');
  act('step', 'select-equipment');
  act('place', 'prep', 'implant');
  act('place', 'prep', 'gauze');
  act('place', 'docs', 'instructions');
  match(renderProcedureWorkbench(entry, attempt, 'en'), /aria-label="Remove Training implant kit"/);
  equal(act('remove', 'constructor'), null);
  equal(act('remove', 'implant').actionId, undefined);
  equal(act('complete', ''), null);
  deepEqual(attempt.workbench.placed['select-equipment'], { gauze: 'prep', instructions: 'docs' });
  act('place', 'prep');
  equal(act('complete', '').actionId, 'select-equipment');
});

test('Locked actions expose their prerequisites before activation, while phase completion stays on its page', () => {
  const { act, attempt, entry } = rehearsal('iud');
  act('phase', 'closing');
  const locked = renderProcedureWorkbench(entry, attempt, 'en', name => `<svg data-icon="${name}"></svg>`);
  match(locked, /aria-describedby="wb-required-aftercare"/);
  match(locked, /data-icon="lock-keyhole"/);
  match(locked, /Complete Check comfort after the demonstration first./);

  const initial = rehearsal('implant');
  for (const row of initial.entry.groups[0].actions) initial.act('step', row.id);
  equal(initial.attempt.workbench.phase, 'setup');
  const completed = renderProcedureWorkbench(initial.entry, initial.attempt, 'en');
  match(completed, /data-phase="setup"/);
  match(completed, /wb-primary wb-next/);
  match(completed, /Continue to Preparation and simulation/);
});

test('guided IUD scores the original rubric only after measurement, fresh consent and final release', () => {
  const {act, attempt} = rehearsal('iud', {done:{hygiene:true, consent:true, 'plan-pain':true, 'check-eligibility':true}});
  equal(act('guided-step','assessment').workbench.attention,true);
  attempt.done['select-equipment']=true;
  equal(act('guided-step','assessment').actionId, undefined);
  equal(act('mini-game','sound-uterus',{depthCm:10.5,speed:.9}).workbench.attention,true);
  equal(act('mini-game','sound-uterus',{depthCm:7,speed:.35}).actionId,'assessment');
  act('guided-step','supervised');
  act('mini-game','set-flange',{command:'fold'});
  equal(act('mini-game','set-flange',{command:'lock',flangeCm:7}).actionId,undefined);
  const halfway = act('mini-game','insert-iud',{progress:.55,speed:.3});
  equal(halfway.workbench.pause,'requested');
  equal(halfway.workbench.games['insert-iud'].progress,.5);
  match(halfway.patientLine[0],/berhenti sebentar/);
  equal(act('mini-game','insert-iud',{progress:1,speed:.3}),null);
  act('choice','stop');
  equal(act('mini-game','insert-iud',{progress:1,speed:.3}),null);
  act('choice','confirm');
  act('mini-game','insert-iud',{progress:1,speed:.3});
  equal(act('mini-game','insert-iud',{command:'release'}).actionId,'supervised');
  act('guided-step','check-comfort');
  equal(act('guided-finish','check-comfort'),null);
  equal(act('mini-game','trim-threads',{cutCm:3}).actionId,undefined);
  equal(act('guided-finish','check-comfort').actionId,'check-comfort');
});

test('a saved IUD interruption resumes at halfway without repeating preparation or rubric assessment', () => {
  const {act, attempt, entry} = rehearsal('iud',{
    done:{hygiene:true, consent:true, 'plan-pain':true, 'check-eligibility':true, 'select-equipment':true, assessment:true},
    workbench:{phase:'procedure',step:'supervised',pause:'requested'},
  });
  const original = JSON.stringify(attempt);
  match(renderProcedureWorkbench(entry,attempt,'en'),/data-procedure-pause="requested"/);
  equal(JSON.stringify(attempt),original);
  equal(act('mini-game','insert-iud',{progress:1}),null);
  act('choice','stop');
  const resumed=act('choice','confirm');
  equal(resumed.workbench.soundedCm,7);
  equal(resumed.workbench.games['insert-iud'].progress,.5);
  equal(resumed.workbench.grades['set-flange'],'good');
  equal(resumed.actionId,undefined);
  equal(act('mini-game','insert-iud',{command:'release'}).actionId,undefined);
  act('mini-game','insert-iud',{progress:1,speed:.3});
  equal(act('mini-game','insert-iud',{command:'release'}).actionId,'supervised');
});

test('APN guided decisions remain visible and feed the procedure grade', () => {
  const {act, attempt, entry} = rehearsal('apn');
  act('guided-step','support');
  match(renderProcedureWorkbench(entry,attempt,'en'),/data-workbench-value="privacy"/);
  equal(act('choice','privacy').workbench.grades.support,'perfect');
  act('guided-step','escalation');
  act('choice','continue');
  equal(act('choice','call').workbench.grades.escalation,'good');
});

test('authored counselling dialogue credits existing actions in order without repeating or skipping prerequisites', () => {
  const blank = {mode:'practice', done:{}, ledger:[], rubricVersion:RUBRIC_VERSION};
  for (const key of ['implant','iud','apn']) {
    const {entry} = rehearsal(key);
    equal(recordConversationActions(entry,blank,['consent']),blank);
    const recorded = recordConversationActions(entry,blank,['history','consent','explanation']);
    const expected = key === 'apn' ? ['explain','consent'] : ['preferences','explain','consent'];
    deepEqual(recorded.order,expected);
    equal(recordConversationActions(entry,recorded,['symptoms','history','consent','explanation']),recorded);
    equal(assessAttempt(entry,recorded).completed,expected.length);
    equal(recorded.done['check-eligibility'],undefined);
    match(renderProcedureWorkbench(entry,recorded,'en'),/wb-done/);
  }
});

test('IUD dialogue can stop and renew consent but cannot finish the insertion', () => {
  const {act, attempt, entry} = rehearsal('iud',{
    done:{hygiene:true, consent:true, 'plan-pain':true, 'check-eligibility':true, 'select-equipment':true, assessment:true},
    workbench:{phase:'procedure',step:'supervised',pause:'requested'},
  });
  deepEqual(procedureDialogueChoices(entry,attempt).map(item => item.intent),['pause_stop']);
  equal(resolveProcedureDialogue(entry,attempt,{text:'We should continue.',language:'en'}),undefined);
  const stopped = resolveProcedureDialogue(entry,attempt,{text:'Kita berhenti dulu, Bu.',language:'id'});
  equal(stopped.workbench.pause,'stopped');
  equal(stopped.workbench.games['insert-iud'].progress,.5);
  attempt.workbench = stopped.workbench;
  deepEqual(procedureDialogueChoices(entry,attempt).map(item => item.intent),['pause_confirm']);
  const ready = resolveProcedureDialogue(entry,attempt,{intent:'pause_confirm',language:'en'});
  equal(ready.workbench.pause,'ready');
  equal(attempt.done.supervised,undefined);
  attempt.workbench = ready.workbench;
  equal(act('mini-game','insert-iud',{command:'release'}).actionId,undefined);
  act('mini-game','insert-iud',{progress:1,speed:.3});
  equal(act('mini-game','insert-iud',{command:'release'}).actionId,'supervised');
});

test('back selects the step just exited and a completed phase can focus its continue button', () => {
  const focusHistory = [];
  const advance = {focus: () => focusHistory.push('continue')};
  const body = {};
  const step = id => ({dataset:{workbenchValue:id},focus:() => focusHistory.push(id)});
  const root = {
    querySelector: selector => ({'.wb-body':body,'.wb-next':advance})[selector] ?? null,
    querySelectorAll: () => [step('select-equipment'),step('supervised')],
  };
  focusProcedureWorkbench(root,{command:'back',returnTo:'supervised',scroll:12});
  focusProcedureWorkbench(root,{command:'complete',completed:'consent'});
  deepEqual(focusHistory,['supervised','continue']);
});
