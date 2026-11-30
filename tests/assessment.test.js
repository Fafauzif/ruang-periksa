import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, caseById } from '../src/cases.js';
import { RUBRIC_VERSION, actionRequirements, assessAttempt, recordStationAction, retryTarget, stationDuration } from '../src/assessment.js';

const motor = caseById.get('motor-reflex');
const cranial = caseById.get('cranial');
const blank = (mode = 'exam') => ({mode, done: {}, order: [], log: [], ledger: [], rubricVersion: RUBRIC_VERSION});
const criterion = (report, id) => report.groups.flatMap(group => group.rows).find(row => row.id === id);

function perform(caseData, attempt, actions) {
  const rows = caseData.groups.flatMap(group => group.actions);
  return actions.reduce((result, id, index) => {
    const row = rows.find(entry => entry.id === id);
    assert.ok(row, `Unknown test action ${id}`);
    return {...result, ...recordStationAction(result, row, {at: index})};
  }, attempt);
}

test('manual comparison earns partial credit when only one side is recorded', () => {
  const attempt = perform(motor, blank(), ['hygiene', 'explain', 'consent', 'biceps-right']);
  const result = assessAttempt(motor, {...attempt, checklistSeen: true, hints: ['biceps-right']});
  const row = criterion(result, 'biceps');
  assert.equal(row.status, 'partial');
  assert.deepEqual(row.credited, ['biceps-right']);
  assert.deepEqual(row.violations, ['awaiting-comparison']);
  assert.equal(row.evidence[0].actionId, 'biceps-right');
  assert.equal(row.usedHint, true);
  assert.equal(result.points, 3.5);
  assert.equal(assessAttempt(motor, {
    ...attempt, checklistSeen: false, model: 'other-model', done: {'biceps-left': true},
  }).points, result.points);
  assert.deepEqual(new Set(retryTarget(result, 'biceps')), new Set(['biceps-left', 'biceps-right', 'hygiene', 'consent', 'explain']));
});

test('required prep can be corrected by repeating the action after it', () => {
  const attempt = perform(cranial, blank(), ['hygiene', 'consent', 'face-touch', 'explain']);
  const before = assessAttempt(cranial, attempt);
  const row = criterion(before, 'face-touch');
  assert.equal(row.status, 'partial');
  assert.deepEqual(row.missing, ['consent']);
  assert.deepEqual(row.violations, ['before-required']);

  const after = assessAttempt(cranial, perform(cranial, attempt, ['consent', 'face-touch']));
  const corrected = criterion(after, 'face-touch');
  assert.equal(corrected.status, 'done');
  assert.equal(corrected.evidence.length, 2);
  assert.equal(corrected.recovered, true);
  assert.deepEqual(corrected.violations, []);
});

test('procedural readiness checks apply to the authored dependencies and scope retries', () => {
  const iud = caseById.get('iud');
  const result = assessAttempt(iud, perform(iud, blank('practice'), ['supervised']));
  const row = criterion(result, 'supervised');
  assert.equal(row.status, 'partial');
  assert.ok(row.missing.includes('assessment'));
  assert.ok(row.missing.includes('select-equipment'));
  const target = retryTarget(result, 'supervised');
  assert.ok(target.includes('explain'));
  assert.ok(!target.includes('document'));
  const drill = assessAttempt(iud, {...blank('drill'), target});
  assert.equal(drill.total, target.length);
});

test('archived attempts retain their per-action marks and can use targeted retries', () => {
  const attempt = {mode: 'exam', done: {'biceps-right': true}, order: ['biceps-right'], log: []};
  const report = assessAttempt(motor, attempt);
  assert.equal(report.rubricVersion, 'legacy');
  assert.equal(report.points, 1);
  assert.equal(criterion(report, 'biceps-right').status, 'done');
  assert.equal(criterion(report, 'biceps-left').status, 'missed');
  assert.ok(retryTarget(report, 'biceps-left').includes('consent'));
});

test('only competition records a findings report, separate from action grading', () => {
  assert.equal(stationDuration('exam'), 420_000);
  assert.equal(stationDuration('competition'), 840_000);
  assert.equal(stationDuration('practice'), null);
  assert.equal(assessAttempt(motor, {...blank(), report: 'Text'}).report, null);
  const competition = assessAttempt(motor, {...blank('competition'), report: ' Patient-side comparison. '});
  assert.deepEqual(competition.report, {text: 'Patient-side comparison.', status: 'recorded'});
  assert.equal(competition.points, 0);
  assert.equal(assessAttempt(motor, blank('competition')).report.status, 'missing');
});

test('all authored stations allow a full score on a valid action sequence', () => {
  for (const station of cases) {
    let attempt = blank('practice');
    const pending = station.groups.flatMap(group => group.actions).filter(row => !row.optional);
    while (pending.length) {
      const index = pending.findIndex(row => actionRequirements(station, row).every(id => attempt.done[id]));
      assert.ok(index >= 0, `Unreachable prerequisites in ${station.id}`);
      const [row] = pending.splice(index, 1);
      attempt = {...attempt, ...recordStationAction(attempt, row)};
    }
    const result = assessAttempt(station, attempt);
    assert.equal(result.points, result.total, station.id);
    assert.deepEqual(retryTarget(result), []);
  }
});
