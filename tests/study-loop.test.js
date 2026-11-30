import test from 'node:test';
import assert from 'node:assert/strict';
import { answerSchedule, readiness } from '../src/study-loop.js';

const chart = {id:'example',track:'obgyn'};
const day = 86_400_000;
test('flash-drill reviews expand their interval and an incorrect answer resets the due date', () => {
  const missed = answerSchedule(null,false,1);
  assert.deepEqual(missed,{level:0,lastAt:1,dueAt:1,missed:true});
  const corrected = answerSchedule(missed,true,2);
  assert.equal(corrected.dueAt,2+day);
  assert.equal(answerSchedule(corrected,true,3).dueAt,3+3*day);
  assert.equal(answerSchedule(corrected,false,4).dueAt,4);
});

test('readiness uses full attempts for mastery and keeps successful targeted retries on the review schedule', () => {
  const assess = (_,attempt) => ({points:attempt.grade,total:2,groups:[{rows:[{id:'check',label:'Check',labelEn:'Check',status:attempt.grade === 2 ? 'done' : 'missed'}]}]});
  const attempts = [{id:'full',endedAt:100,mode:'exam',grade:1},{id:'retry',endedAt:200,mode:'drill',grade:2}];
  const stats = readiness({stations:[chart],attempts,recordCase:() => chart,assess});
  assert.equal(stats.mastery,50);
  assert.equal(stats.tracks.obgyn.practiced,1);
  assert.equal(stats.queue[0].dueAt,200+day);
  assert.equal(stats.queue[0].attemptId,'retry');
});
