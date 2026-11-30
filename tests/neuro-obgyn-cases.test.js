import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { actionRequirements, assessAttempt, recordStationAction, retryTarget, RUBRIC_VERSION } from '../src/assessment.js';
import { cases } from '../src/cases.js';
import { coachLocally } from '../src/coaching.js';
import { groups as originalCranialGroups } from '../src/cranial.js';
import { labSources } from '../src/labs3d/content.js';
import { neuroCases } from '../src/neuro-cases.js';
import { obgynCases } from '../src/obgyn-cases.js';
import { resolveLocal, sendPatient } from '../src/patient.js';
import { encounterById, encountersFor } from '../src/variants.js';

const allRows = chart => chart.groups.flatMap(group => group.actions);
const blank = () => ({ mode: 'exam', order: [], log: [], done: {}, ledger: [], rubricVersion: RUBRIC_VERSION });
const rowFor = (chart, id) => allRows(chart).find(row => row.id === id);

test('all 11 new stations offer bilingual equipment, dialogue, rubric and scored encounter variants', () => {
  const added = [...neuroCases, ...obgynCases];
  assert.equal(added.length, 11);
  for (const station of added) {
    const charts = encountersFor(station.id);
    assert.ok(charts.length >= 2, station.id);
    for (const chart of charts) {
      for (const field of ['title', 'room', 'focus', 'complaint', 'opening', 'brief']) {
        assert.ok(chart[field] && chart[field + 'En'], chart.id + ': ' + field);
      }
      assert.ok(chart.equipment.every(pair => pair.every(Boolean)));
      const rows = allRows(chart);
      assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
      let attempt = blank();
      for (const row of rows) {
        assert.ok(actionRequirements(chart, row).every(id => attempt.done[id]), chart.id + ': ' + row.id);
        for (const field of ['label', 'observation', 'response', 'why', 'practice']) {
          assert.ok(row[field] && row[field + 'En'], chart.id + ': ' + row.id + ' ' + field);
        }
        attempt = { ...attempt, ...recordStationAction(attempt, row) };
      }
      const report = assessAttempt(chart, attempt);
      assert.equal(report.points, report.total, chart.id);
      assert.deepEqual(retryTarget(report), []);
      assert.ok(report.groups.every(group => group.domain));
    }
  }
});

test('all 23 supplied source links map to an actual station or 3D lab and the curriculum crosswalk', () => {
  const read = name => readFileSync(new URL('../geekymedics/' + name, import.meta.url), 'utf8');
  const supplied = ['urls_neuro.txt', 'urls_obgyn.txt'].flatMap(name => read(name).trim().split(/\s+/u));
  const inUse = new Set([
    ...cases.flatMap(chart => chart.references.map(reference => reference.href)),
    ...Object.values(labSources).flatMap(links => links.map(([, href]) => href)),
  ]);
  const crosswalk = read('curriculum.md');
  assert.equal(new Set(supplied).size, 23);
  for (const href of supplied) {
    assert.ok(inUse.has(href), href);
    assert.ok(crosswalk.includes(href), href);
  }
});

test('legacy cranial rubrics retain their original score denominator after optional enrichment', () => {
  const original = originalCranialGroups.flatMap(group => group.actions).filter(row => !row.optional);
  const chart = encounterById.get('cranial');
  const archived = { mode: 'exam', order: original.map(row => row.id),
    done: Object.fromEntries(original.map(row => [row.id, true])), log: [] };
  const report = assessAttempt(chart, archived);
  assert.equal(report.rubricVersion, 'legacy');
  assert.equal(report.total, original.length);
  assert.equal(report.points, report.total);
  assert.equal(rowFor(chart, 'corneal-sim').optional, true);
  assert.equal(rowFor(chart, 'hearing-interpret').optional, true);
});

test('early intimate actions cannot earn credit before consent and screening; referral does not wait for urine protein', () => {
  const smear = encounterById.get('cervical-smear');
  const sample = rowFor(smear, 'collect-smear');
  const report = assessAttempt(smear, { ...blank(), ...recordStationAction(blank(), sample) });
  const criterion = report.groups.flatMap(group => group.rows).find(row => row.id === 'collect-smear');
  assert.equal(criterion.status, 'partial');
  const retry = retryTarget(report, 'collect-smear');
  for (const id of ['chaperone', 'consent', 'verify-screening', 'confirm-internal', 'open-speculum']) {
    assert.ok(retry.includes(id), id);
  }
  const history = encounterById.get('obstetric-history');
  assert.deepEqual(actionRequirements(history, rowFor(history, 'escalation')), ['blood-pressure']);
  assert.match(rowFor(history, 'blood-pressure').observationEn, /164\/112/);
  assert.match(rowFor(history, 'escalation').observationEn, /Immediate obstetric escalation/);
});

test('new clinical findings, local patient intent and coach recommendations stay consistent', async t => {
  const history = encounterById.get('obstetric-history');
  const mild = encounterById.get('obstetric-history-mild-headache');
  assert.deepEqual(resolveLocal(history, { text: 'Bu, apakah sekarang terasa sakit di bawah iga kanan?', language: 'id' }).topicIds, ['upper_abdominal_pain']);
  assert.equal(resolveLocal(history, { text: 'How many weeks pregnant are you at the moment?', language: 'en' }).intent, 'gestation');
  assert.match(resolveLocal(history, { text: 'Have the baby’s movements changed at all?', language: 'en' }).text, /moving as usual/);
  assert.match(resolveLocal(mild, { text: 'Did you see flashing lights?', language: 'en' }).text, /vision is unchanged/);
  const coach = coachLocally(history, { text: 'Bagaimana kalau curiga preeklamsia?', language: 'id', level: 'example' });
  assert.equal(coach.topic, 'step:escalation');
  assert.match(coach.text, /segera hubungi tim obstetri/);
  t.mock.method(globalThis, 'fetch', async () => { throw Error('Unavailable'); });
  const reply = await sendPatient(history, { text: 'Are your ankles swollen?', language: 'en', accessToken: 'test' });
  assert.equal(reply.source, 'local');
  assert.match(reply.text, /ankles have swollen/);
  assert.equal(rowFor(encounterById.get('lower-limb-neuro-s1'), 'achilles-left').reflex, 1);
  assert.equal(rowFor(encounterById.get('lower-limb-neuro-s1'), 'ankle-plantarflexion-left').grade, 4);
  assert.equal(encounterById.get('eye-fundoscopy-rapd').simulation.rapd, 'left');
  assert.equal(encounterById.get('eye-fundoscopy-disc-oedema').simulation.rapd, null);
  assert.equal(encounterById.get('eye-fundoscopy-disc-oedema').simulation.fundus, 'papilloedema');
});

test('v4.1 OB/GYN prompts recognise natural vocabulary and teach the missing examination checks', () => {
  const history = encounterById.get('obstetric-history');
  const speculum = encounterById.get('speculum-exam');
  const lower = encounterById.get('lower-limb-neuro');
  const ask = (chart, text, language = 'id') => resolveLocal(chart, { text, language });
  for (const text of ['Apakah Ibu hamil?', 'Ada kemungkinan hamil?']) {
    assert.equal(ask(speculum, text).intent, 'pregnancy');
  }
  for (const text of ['Kapan HPL Ibu?', 'Sudah berapa bulan kehamilannya?']) {
    assert.match(ask(history, text).text, /31 minggu/);
  }
  assert.equal(ask(speculum, 'Could you be pregnant?', 'en').intent, 'pregnancy');
  assert.equal(ask(speculum, 'Can you tell me about your last period?', 'en').intent, 'bleeding');
  assert.equal(ask(speculum, 'Ibu melihat flek setelah berhubungan?').intent, 'bleeding');
  assert.equal(ask(speculum, 'Are you allergic to latex?', 'en').intent, 'allergies');
  assert.equal(ask(speculum, 'Apakah Ibu sedang menggunakan obat?').intent, 'medications');
  assert.match(ask(history, 'Had a recent head injury or any photophobia?', 'en').text, /light sensitivity/);
  assert.match(ask(history, 'Any chest pain or breathlessness?', 'en').text, /No chest pain or breathlessness/);
  assert.match(ask(history, 'Bu, apakah ada perubahan buang air?').text, /Buang air kecil dan besar seperti biasa/);
  assert.equal(rowFor(speculum, 'groin-nodes').optional, true);
  assert.equal(rowFor(speculum, 'cough-prolapse').optional, true);
  assert.match(rowFor(speculum, 'remove-speculum').observationEn, /wipes.+privacy to dress/);
  assert.equal(rowFor(lower, 'ankle-clonus-left').optional, true);
  assert.equal(rowFor(lower, 'ankle-clonus-right').optional, true);
});
