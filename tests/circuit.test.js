import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, caseById } from '../src/cases.js';
import { createCircuit, normalizeCircuit, pauseCircuitReading, resumeCircuitReading, enterCircuitStation, circuitRemaining, completeCircuitStation, nextCircuitStation, abandonCircuit, circuitReport, readingDuration } from '../src/circuit.js';

const startAt = 4_000_000;
function create(track, count) {
  let id = 0;
  return createCircuit({track,count,now:startAt,chartFor:key => caseById.get(key),uuid:() => `id-${++id}`});
}

test('starts a stable circuit with unique attempt IDs for every supported track and length', () => {
  for (const track of ['neuro','obgyn','mixed']) {
    for (const count of [3,5]) {
      const circuit = create(track,count);
      assert.equal(circuit.steps.length,count);
      assert.equal(new Set(circuit.steps.map(step => step.attemptId)).size,count);
      assert.deepEqual(normalizeCircuit(JSON.parse(JSON.stringify(circuit))),circuit);
      assert.equal(normalizeCircuit({...circuit,index:count}),null);
    }
  }
  assert.equal(create('mixed',7),null);
  assert.ok(cases.length >= 16);
});

test('resume deducts time spent away at the door and keeps completed attempt IDs when entering the next brief', () => {
  let circuit = create('mixed',3);
  assert.equal(circuitRemaining(circuit,startAt + 20_000),40_000);
  circuit = enterCircuitStation(JSON.parse(JSON.stringify(circuit)),startAt + 90_000);
  assert.equal(circuit.since,startAt + readingDuration);
  assert.equal(circuitRemaining(circuit,startAt + 120_000),360_000);
  const step = circuit.steps[0];
  assert.equal(completeCircuitStation(circuit,{id:step.attemptId,endedAt:null}),circuit);
  assert.equal(completeCircuitStation(circuit,{id:'unrelated',endedAt:startAt}),circuit);
  const graded = completeCircuitStation(circuit,{id:step.attemptId,endedAt:startAt+170_000},startAt+170_000);
  assert.equal(graded.phase,'between');
  const next = nextCircuitStation(graded,startAt+190_000);
  assert.equal(next.phase,'reading');
  assert.equal(next.index,1);
  assert.equal(next.steps[0].attemptId,step.attemptId);
  assert.equal(circuitRemaining(next,startAt+190_000),readingDuration);
});

test('circuit report aggregates only the completed linked stations and allocates scored criteria to domains', () => {
  let circuit = create('mixed',3);
  const attempts = [];
  for (const step of circuit.steps) {
    circuit = enterCircuitStation(circuit,startAt+1000);
    const chart = caseById.get(step.caseId);
    const first = chart.groups[0].actions[0];
    const attempt = {id:step.attemptId,caseId:step.caseId,mode:'exam',endedAt:startAt+1200,order:[first.id],done:{[first.id]:true}};
    attempts.push(attempt);
    circuit = completeCircuitStation(circuit,attempt,startAt+1200);
    circuit = nextCircuitStation(circuit,startAt+1200);
  }
  assert.equal(circuit.phase,'finished');
  const report = circuitReport(circuit,[...attempts,{id:'unrelated',endedAt:1}],id => caseById.get(id));
  assert.equal(report.stations.length,3);
  assert.ok(report.percent > 0 && report.percent < 100);
  assert.ok(report.weak.length > 0);
  assert.equal(Object.values(report.domains).reduce((sum, domain) => sum + domain.points,0),3);
  assert.equal(completeCircuitStation(circuit,attempts.at(-1)),circuit);
});

test('a circuit can be abandoned during reading, during an exam, or between stations', () => {
  const reading = create('mixed',3);
  assert.deepEqual(abandonCircuit(reading,[],reading.id),{active:null});
  assert.equal(abandonCircuit(reading,[],'another-run'),null);
  const exam = enterCircuitStation(reading,startAt+5_000);
  const active = {id:exam.steps[0].attemptId,circuitId:exam.id,endedAt:null};
  assert.deepEqual(abandonCircuit(exam,[active],exam.id),{active});
  const submitted = {...active,endedAt:startAt+7_000};
  const interval = completeCircuitStation(exam,submitted,startAt+7_000);
  assert.deepEqual(abandonCircuit(interval,[submitted],exam.id),{active:null});
  assert.equal(abandonCircuit({...interval,phase:'finished'},[],exam.id),null);
});

test('closing a door brief freezes its reading time across reload until the learner returns', () => {
  const circuit = create('mixed',3);
  const closed = pauseCircuitReading(circuit,startAt + 17_000);
  assert.equal(circuitRemaining(closed,startAt + 97_000),43_000);
  assert.equal(enterCircuitStation(closed,startAt+97_000),closed);
  const restored = normalizeCircuit(JSON.parse(JSON.stringify(closed)));
  assert.deepEqual(restored,closed);
  assert.equal(normalizeCircuit({...closed,readingPausedAt:startAt-1}),null);
  const reopened = resumeCircuitReading(restored,startAt+130_000);
  assert.equal(reopened.readingPausedAt,undefined);
  assert.equal(circuitRemaining(reopened,startAt+130_000),43_000);
  const entered = enterCircuitStation(reopened,startAt+131_000);
  assert.equal(entered.since,startAt+131_000);
  assert.equal(circuitRemaining(entered,startAt+131_000),420_000);

  const overdue = pauseCircuitReading(circuit,startAt+66_000);
  const resumed = resumeCircuitReading(overdue,startAt+800_000);
  assert.equal(enterCircuitStation(resumed,startAt+800_000).since,startAt+800_000);
});
