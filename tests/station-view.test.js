import assert from 'node:assert/strict';
import test from 'node:test';
import { assessAttempt, recordStationAction, RUBRIC_VERSION } from '../src/assessment.js';
import { encounterById } from '../src/variants.js';
import { artImage, cranialPlate, recordedFindings } from '../src/station-view.js';

test('a blocked attempt stays out of findings and a successful retake updates the bilateral record', () => {
  const chart = encounterById.get('motor-foot-drop');
  const actions = chart.groups.flatMap(group => group.actions);
  let attempt = {mode:'exam',rubricVersion:RUBRIC_VERSION,done:{},ledger:[],log:[]};
  const perform = (id, text) => {
    const action = actions.find(row => row.id === id);
    attempt = {...attempt,...recordStationAction(attempt,action,{text})};
  };
  const read = () => recordedFindings(chart,attempt,assessAttempt(chart,attempt),(value,key) => value[key]);
  perform('ankle-dorsiflexion-left','Tindakan belum berhasil.');
  assert.deepEqual(read(),[]);
  for (const action of ['hygiene','explain','consent','ankle-dorsiflexion-left','ankle-dorsiflexion-right']) {
    perform(action);
  }
  assert.match(attempt.log[0].text,/belum berhasil/);
  const paired = read().find(row => row.sides);
  assert.match(paired.sides.left,/3\/5/);
  assert.match(paired.sides.right,/5\/5/);
});

test('cranial plates depend on the performed manoeuvre, independent of patient artwork', () => {
  for (const id of ['cranial','cranial-hearing','cranial-face']) {
    const chart = encounterById.get(id);
    assert.equal(cranialPlate(chart.stationId,{action:'hearing-screen',pose:'hearing'}),'hearing');
    assert.equal(cranialPlate(chart.stationId,{action:'tongue-strength'}),'tongue');
  }
  assert.equal(cranialPlate('motor-reflex',{action:'tongue-look'}),'');
  assert.equal(cranialPlate('cranial',{pose:'hearing'}),'');
  assert.match(artImage('bayu'),/width="361" height="492"/);
});
