import test from 'node:test';
import assert from 'node:assert/strict';
import { actionRequirements, assessAttempt, recordStationAction, RUBRIC_VERSION } from '../src/assessment.js';
import { encounterById } from '../src/variants.js';
import { applyWidgetCommand, examWidgetActionIds, renderExamWidget } from '../src/widgets/index.js';
import { hearingPattern, pupilResponse } from '../src/widgets/eye-ent.js';
import { dopplerReading, nearestAuscultationSite } from '../src/widgets/obgyn-exam.js';
import { broomRotation } from '../src/widgets/tactile.js';

function harness(id, definitions, simulation = {}) {
  const rows = definitions.map(definition => {
    const [action, requires = [], fields = {}] = typeof definition === 'string' ? [definition] : definition;
    return { id: action, label: action, labelEn: action, observation: 'Temuan ' + action,
      observationEn: 'Finding ' + action, requires, ...fields };
  });
  return stationHarness({ id, simulation, groups: [{ id: 'test', actions: rows }] });
}

function stationHarness(station) {
  const rows = station.groups.flatMap(group => group.actions);
  const lookup = new Map(rows.map(row => [row.id, row]));
  let attempt = { ledger: [], rubricVersion: RUBRIC_VERSION, mode: 'practice' };
  function record(action) {
    const row = lookup.get(action);
    assert.ok(row, action);
    attempt = { ...attempt, ...recordStationAction(attempt, row) };
  }
  return {
    station, record,
    prepare(action) {
      for (const required of actionRequirements(station, lookup.get(action))) {
        this.prepare(required);
        if (!this.credited().has(required)) record(required);
      }
    },
    command(id, parameters = {}) {
      const result = applyWidgetCommand(station, attempt, 'en', { id, ...parameters });
      if (result) {
        attempt = { ...attempt, widget: result.widget };
        if (result.actionId) record(result.actionId);
      }
      return result;
    },
    restore() { attempt = JSON.parse(JSON.stringify(attempt)); },
    html(language = 'en') { return renderExamWidget(station, attempt, language); },
    credited() { return new Set(assessAttempt(station, attempt).groups.flatMap(group => group.rows.flatMap(row => row.credited))); },
  };
}

test('limb targets offer direct markers and grade MRC after a strength observation', () => {
  const game = harness('upper-limb-neuro',
    ['consent', ['biceps-right', ['consent'], { reflex: 3 }],
      ['shoulder-abduction-right', ['consent'], { grade: 4 }]]);
  assert.ok(examWidgetActionIds(game.station).includes('biceps-right'));
  assert.match(game.html('id'), /Peta pemeriksaan saraf/u);
  assert.match(game.html(), /exam-map-pin[^>]+data-w-cmd="point-biceps"/u);
  assert.equal(game.command('point-biceps', { source: 'hammer' }).actionId, undefined);
  game.record('consent');
  assert.equal(game.command('point-biceps', { source: 'hammer' }).actionId, 'biceps-right');
  assert.match(game.html(), /3\+/u);
  assert.match(game.html(), /exam-hammer-swing/u);
  assert.match(game.html(), /data-drag-tool/u);
  game.command('mode-power');
  assert.equal(game.command('point-shoulder-abduction').actionId, undefined);
  assert.equal(game.command('grade-5').actionId, undefined);
  assert.equal(game.command('grade-4').actionId, 'shoulder-abduction-right');
  assert.ok(game.credited().has('shoulder-abduction-right'));
});

test('sensory sweep survives reload and records S1 comparison only after every site', () => {
  const game = harness('lower-limb-neuro', ['light-touch-left'], {
    sensory: { side: 'left', dermatome: 'S1', modalities: ['light-touch'] },
  });
  game.command('side-left');
  game.command('mode-sensory');
  assert.equal(game.command('point-S1').actionId, undefined);
  assert.match(game.html(), /less sharp/u);
  game.restore();
  for (const point of ['L2', 'L3', 'L4']) assert.equal(game.command('point-' + point).actionId, undefined);
  assert.equal(game.command('point-L5').actionId, 'light-touch-left');
  assert.ok(game.credited().has('light-touch-left'));
});

test('relative dilation depends on the move to the affected afferent side', () => {
  assert.deepEqual(pupilResponse('left', 'right', 'left'), { diameter: 13, relativeDilation: true });
  assert.deepEqual(pupilResponse('right', 'left', 'left'), { diameter: 8, relativeDilation: false });
  assert.equal(pupilResponse('left', 'left', 'left').relativeDilation, false);
  assert.equal(pupilResponse('left', 'right', null).diameter, 8);
});

test('visual station records alternating reflex, lens focus and fundus targets', () => {
  const game = harness('eye-fundoscopy', ['light-reflex', ['swinging-light', ['light-reflex']],
    'anterior-segment', 'red-reflex', ['fundoscopy', ['red-reflex']], ['optic-disc', ['fundoscopy']],
    ['retinal-vessels', ['fundoscopy']], ['macula', ['fundoscopy']]], { rapd: 'left', fundus: 'normal' });
  assert.equal(game.command('light-right', { source: 'penlight' }).actionId, undefined);
  assert.equal(game.command('light-left').actionId, 'light-reflex');
  assert.equal(game.command('light-right').actionId, undefined);
  assert.equal(game.command('light-left').actionId, 'swinging-light');
  assert.match(game.html(), /both pupils dilate relatively/iu);
  assert.equal(game.command('anterior-segment').actionId, 'anterior-segment');
  assert.equal(game.command('fundoscopy').actionId, undefined);
  assert.match(game.html(), /<label for="exam-control-dioptres">Simulated lens<\/label>/u);
  assert.match(game.html(), /id="exam-control-dioptres" type="range" aria-valuetext="10 D"/u);
  game.command('dioptres', { value: 0 });
  game.command('red-reflex');
  assert.equal(game.command('fundoscopy').actionId, 'fundoscopy');
  assert.match(game.html(), /plate-fundus-normal/u);
  const pan=game.command('scope-pan', { x:-.15, y:.06 });
  assert.equal(pan.actionId,undefined);
  assert.deepEqual(pan.widget.pupils.pan,[66.5,43.4]);
  assert.equal(game.command('optic-disc').actionId,'optic-disc');
  assert.equal(game.command('macula').actionId, 'macula');
});

test('Rinne and Weber distinguish left conductive and right sensorineural loss', () => {
  assert.equal(hearingPattern('conductive-left').left, 'BC > AC');
  assert.equal(hearingPattern('sensorineural-right').right, 'AC > BC');
  assert.equal(hearingPattern('sensorineural-right').weber, 'left');
  const game = harness('cranial', ['hygiene', 'explain', 'consent', 'rinne', 'weber', ['hearing-interpret', ['rinne', 'weber']]],
    { hearing: 'conductive-left' });
  for (const id of ['hygiene', 'explain', 'consent']) game.record(id);
  game.command('module-hearing');
  assert.match(game.html(), /data-w-drop="mastoid-left"/u);
  assert.equal(game.command('mastoid-left').actionId, undefined);
  assert.deepEqual(game.command('strike').sound, { cue:'tuning-fork' });
  for (const site of ['mastoid-left', 'air-left', 'mastoid-right']) assert.equal(game.command(site).actionId, undefined);
  assert.equal(game.command('air-right').actionId, 'rinne');
  assert.equal(game.command('forehead', { source: 'fork' }).actionId, 'weber');
  assert.equal(game.command('hearing-sensorineural-right').actionId, undefined);
  assert.equal(game.command('hearing-conductive-left').actionId, 'hearing-interpret');
});

test('Dix–Hallpike tests both sides, with affected-side interpretation and renewed Epley consent', () => {
  const game = harness('dix-hallpike-epley', ['safety-screen',
    ['dix-head-turn', ['safety-screen']], ['dix-lower', ['dix-head-turn']], ['dix-observe', ['dix-lower']],
    ['dix-sit', ['dix-observe']], ['interpret', ['dix-sit']], ['epley-start', ['interpret']],
    ['epley-turn', ['epley-start']], ['epley-roll', ['epley-turn']], ['epley-sit', ['epley-roll']],
  ], { bppv: 'left' });
  assert.equal(game.command('dix-side-right').actionId, undefined);
  assert.match(game.html(), /Complete preparation/u);
  game.record('safety-screen');
  for (const id of ['dix-side-right', 'dix-lower', 'dix-observe', 'dix-sit']) assert.equal(game.command(id).actionId, undefined);
  assert.equal(game.command('interpret-left'), null);
  assert.equal(game.command('dix-side-left').actionId, 'dix-head-turn');
  for (const id of ['dix-lower', 'dix-observe', 'dix-sit']) assert.equal(game.command(id).actionId, id);
  assert.equal(game.command('interpret-right').actionId, undefined);
  assert.equal(game.command('interpret-left').actionId, 'interpret');
  assert.equal(game.command('epley-start'), null);
  game.command('epley-consent');
  for (const id of ['epley-start', 'epley-turn', 'epley-roll', 'epley-sit']) assert.equal(game.command(id).actionId, id);
});

test('SFH drag or tap plus the Leopold sequence finds the breech fetal heart with the configured rate', () => {
  const game = harness('pregnant-abdomen', ['inspect', ['sfh', ['inspect']],
    ['leopold-fundal', ['inspect']], ['leopold-lateral', ['leopold-fundal']],
    ['leopold-pawlik', ['leopold-lateral']], ['leopold-pelvic', ['leopold-pawlik']], ['fetal-heart', ['leopold-pelvic']],
  ], { presentation: 'breech', fetalBack: 'right', gestation: 36, sfh: 35, fhr: 144 });
  game.record('inspect');
  game.command('tool-tape');
  assert.match(game.html(), /data-w-source="tape"/u);
  assert.equal(game.command('fundus').actionId, undefined);
  assert.equal(game.command('fundus', { source:'tape', origin:'tool-tape' }).actionId, undefined);
  assert.equal(game.command('fundus', { source:'tape', origin:'pubis' }).actionId, 'sfh');
  game.command('pubis');
  assert.equal(game.command('fundus').actionId, 'sfh');
  assert.equal(game.command('fundus', { source: 'tape' }).actionId, 'sfh');
  game.command('tool-palpation');
  for (const id of ['leopold-fundal', 'leopold-lateral', 'leopold-pawlik', 'leopold-pelvic']) assert.equal(game.command(id).actionId, id);
  game.command('tool-doppler');
  assert.equal(game.command('fhr-lower-right', { source: 'doppler' }).actionId, undefined);
  const heart = game.command('fhr-upper-right', { source: 'doppler' });
  assert.equal(heart.actionId, 'fetal-heart');
  assert.deepEqual(heart.sound, { bpm: 144 });
});

test('the probe preview is strongest over the modeled fetal back', () => {
  const breech = { presentation:'breech', fetalBack:'right' };
  assert.equal(dopplerReading(breech, 32, 38), 100);
  assert.ok(dopplerReading(breech, 37, 45) < 100);
  assert.ok(dopplerReading(breech, 67, 62) < 10);
  assert.equal(dopplerReading(breech, -1, 34), 0);
  assert.equal(nearestAuscultationSite(32, 38), 'upper-right');
  assert.equal(nearestAuscultationSite(67, 62), 'lower-left');
});

test('broom rotation unwraps clockwise across the angle seam and rejects a jump', () => {
  const radians = degrees => degrees * Math.PI / 180;
  assert.ok(Math.abs(broomRotation(radians(170), radians(-170), 2) - (2 + 1 / 18)) < .000001);
  assert.equal(broomRotation(radians(-170), radians(170), 0), 0);
  assert.equal(broomRotation(0, Math.PI, 2), 2);
  assert.equal(broomRotation(0, radians(45), 4.99), 5);
});

test('speculum uses preparation, blade angle and five broom turns before fixation and removal', () => {
  const game = harness('cervical-smear', ['consent', ['prepare-speculum', ['consent']],
    ['insert-speculum', ['prepare-speculum']], ['rotate-speculum', ['insert-speculum']],
    ['open-speculum', ['rotate-speculum']], ['inspect-cervix', ['open-speculum']],
    ['collect-smear', ['inspect-cervix']], ['fix-sample', ['collect-smear']],
    ['remove-speculum', ['fix-sample']], ['label-sample', ['remove-speculum']],
  ], { cervix: 'ectropion' });
  assert.equal(game.command('prepare-speculum', { source: 'speculum' }).actionId, undefined);
  game.record('consent');
  assert.equal(game.command('prepare-speculum').actionId, undefined);
  assert.equal(game.command('prepare-speculum', { source: 'speculum' }).actionId, 'prepare-speculum');
  assert.equal(game.command('insert-speculum').actionId, 'insert-speculum');
  assert.equal(game.command('rotate-speculum').actionId, undefined);
  game.command('blade-angle', { value: 0 });
  for (const id of ['rotate-speculum', 'open-speculum', 'inspect-cervix']) assert.equal(game.command(id).actionId, id);
  assert.match(game.html(), /Cervical sampling broom/u);
  assert.equal(game.command('collect-smear', { source:'smear' }).actionId, undefined);
  assert.match(game.html(), /data-w-wheel/u);
  assert.equal(game.command('collect-smear').widget.speculum.turns, 1);
  assert.equal(game.command('collect-smear', { gesture:true, turns:2.25 }).widget.speculum.turns, 2.25);
  game.restore();
  assert.equal(game.command('collect-smear', { gesture:true, turns:4.8 }).actionId, undefined);
  const sampling=game.command('collect-smear', { gesture:true, turns:5 });
  assert.equal(sampling.actionId,'collect-smear');
  assert.equal(sampling.widget.speculum.turns,5);
  game.restore();
  assert.equal(game.command('remove-speculum'), null);
  assert.equal(game.command('fix-sample', { source: 'vial' }).actionId, 'fix-sample');
  assert.equal(game.command('remove-speculum').actionId, 'remove-speculum');
  assert.equal(game.command('label-sample').actionId, 'label-sample');
});

test('breast palpation tracks patient side, quadrants, and completion of axillary nodes separately', () => {
  const game = harness('breast-exam', ['inspect-position', ['position-supine', ['inspect-position']],
    ['palpate-upper-outer-right', ['position-supine']], ['palpate-upper-outer-left', ['position-supine']],
    ['palpate-axilla-left', ['inspect-position']],
  ]);
  assert.equal(game.command('zone-upper-outer').actionId, undefined);
  game.command('inspect-position');
  game.command('position-supine');
  assert.equal(game.command('zone-upper-outer', { source: 'palpation' }).actionId, 'palpate-upper-outer-right');
  game.command('side-left');
  assert.equal(game.command('zone-upper-outer').actionId, 'palpate-upper-outer-left');
  assert.equal(game.command('zone-axilla').actionId, undefined);
  for (const node of ['anterior', 'posterior', 'lateral', 'central']) assert.equal(game.command('node-' + node).actionId, undefined);
  assert.equal(game.command('node-apical').actionId, 'palpate-axilla-left');
  assert.match(game.html(), /Left · 2\/6/u);
});

test('authored swab chart connects specimen sites, consent and closure through the exam ledger', () => {
  const game = stationHarness(encounterById.get('vaginal-swabs-cervicitis'));
  assert.match(game.html(), /Low vaginal swab/u);
  assert.match(game.html('id'), /Meja periksa ginekologi/u);
  game.prepare('lower-vaginal-swab');
  assert.equal(game.command('lower-vaginal-swab', { source: 'lvs' }).actionId, 'lower-vaginal-swab');
  assert.equal(game.command('prepare-speculum', { source: 'speculum' }).actionId, undefined);
  game.record('confirm-internal');
  assert.equal(game.command('prepare-speculum', { source: 'speculum' }).actionId, 'prepare-speculum');
  game.command('insert-speculum');
  game.command('blade-angle', { value: 0 });
  for (const id of ['rotate-speculum', 'open-speculum', 'inspect-cervix']) {
    assert.equal(game.command(id).actionId, id);
  }
  assert.equal(game.command('high-vaginal-swab', { source: 'ecs' }).actionId, undefined);
  assert.equal(game.command('high-vaginal-swab', { source: 'hvs' }).actionId, 'high-vaginal-swab');
  assert.equal(game.command('endocervical-swab', { source: 'ecs' }).actionId, 'endocervical-swab');
  assert.equal(game.command('remove-speculum').actionId, 'remove-speculum');
  assert.equal(game.command('label-samples').actionId, 'label-samples');
  assert.ok(game.credited().has('label-samples'));
});
