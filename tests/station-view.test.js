import assert from 'node:assert/strict';
import test from 'node:test';
import { assessAttempt, recordStationAction, RUBRIC_VERSION } from '../src/assessment.js';
import { encounterById } from '../src/variants.js';
import { artImage, cranialPlate, patientArtFor, patientRoute, recordedFindings, renderStationProgress, roomArtFor, stationDepartment } from '../src/station-view.js';
import { renderPicker, renderPickerResults, trackForStation } from '../src/surfaces.js';

const english = {L:(_id,en) => en, icon:() => '', escape:String, field:(value,key) => value[`${key}En`] ?? value[key]};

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

test('the room and patient artwork follow the encounter without losing the base pose', () => {
  const encounter = {id:'pregnant-abdomen', kind:'exam', track:'obgyn', room:'Poli Antenatal', roomEn:'Antenatal clinic', background:'room-antenatal', sprite:'maya'};
  assert.equal(roomArtFor(encounter), 'room-antenatal');
  assert.match(artImage(roomArtFor(encounter)), /width="1440" height="810"/);
  assert.equal(patientArtFor(encounter), 'maya-neutral');
  assert.equal(patientArtFor(encounter,{reaction:{pose:'speak'}}), 'maya-speak');
  assert.equal(patientArtFor(encounter,{reaction:{action:'thank'}}), 'maya-reassured');
  assert.equal(stationDepartment(english.L,encounter), 'Antenatal clinic');
  assert.equal(patientArtFor(encounterById.get('motor-foot-drop')), 'dimas');
  assert.equal(patientArtFor(encounterById.get('iud'),{workbench:{pause:'requested'}}), 'nisa-pause');
});

test('the picker keeps an active track and searches localized station titles and clinical content', () => {
  const neuro = encounterById.get('cranial');
  const procedure = encounterById.get('implant');
  const obgyn = {id:'example-obgyn', kind:'exam', track:'obgyn', titleEn:'Antenatal visit', focusEn:'Fetal lie and presentation'};
  assert.equal(trackForStation(neuro), 'neuro');
  assert.equal(trackForStation(procedure), 'procedures');
  const options = {cases:[neuro,procedure,obgyn],attempts:[],recordCase:() => null,track:'obgyn',query:'fetal lie'};
  const picker = renderPicker(english,options);
  for (const track of ['neuro','obgyn','procedures']) assert.match(picker,new RegExp(`data-act="picker-track" data-id="${track}"`));
  assert.match(picker,/data-id="obgyn" aria-pressed="true"/);
  assert.match(picker,/Fetal lie and presentation/);
  assert.match(picker,/data-id="example-obgyn"/);
  assert.doesNotMatch(picker,/data-act="brief" data-id="cranial"/);
  assert.match(renderPickerResults(english,{...options,query:'xxx'}),/No stations match/);
  assert.match(renderPickerResults(english,{...options,track:'procedures',query:'',filter:'procedure'}),/data-act="brief" data-id="implant"/);
  assert.match(renderPickerResults(english,{...options,track:'neuro',query:'',filter:'unpractised',attempts:[{endedAt:1,mode:'practice',done:{}}],recordCase:() => neuro}),/No stations match/);
});

test('the practice progress meter stays out of timed grading and the reply label reflects routing', () => {
  const result = {completed:2,total:5};
  assert.match(renderStationProgress(english,{result,timed:false}), /value="2" max="5"/);
  assert.equal(renderStationProgress(english,{result,timed:true}), '');
  assert.match(patientRoute(english,'ai'), /data-source="ai">AI reply/);
  assert.match(patientRoute(english), /data-source="local">Local reply/);
});
