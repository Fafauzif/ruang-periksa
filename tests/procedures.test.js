import { test } from 'node:test';
import { deepEqual, equal, match } from 'node:assert/strict';
import { extraCases } from '../src/extra-cases.js';
import { procedurePatientOverride, renderProcedureWorkbench, updateProcedureWorkbench } from '../src/procedures.js';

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
