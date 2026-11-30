import test from 'node:test';
import assert from 'node:assert/strict';
import { assessAttempt, retryTarget } from '../src/assessment.js';
import { loadDebriefSelection, loadLocal, mergeAttempts, saveDebriefSelection, saveLocal } from '../src/storage.js';
import { encounterById } from '../src/variants.js';

const oldStations = [
  ['cranial', 'equipment', 43, 43],
  ['motor-reflex', 'hygiene', 46, 28],
  ['implant', 'preferences', 11, 11],
  ['iud', 'preferences', 12, 12],
  ['apn', 'support', 13, 13],
];
const oldKey = 'before-the-bell:attempts:v1:guest';
const currentKey = 'ruang-periksa:attempts:v2:guest';
const updatedAt = '2026-11-25T13:00:00.000Z';

function sampleAttempt(caseId, actionId) {
  return {
    id: `archived-${caseId}`, caseId, updatedAt, endedAt: updatedAt, mode: 'practice',
    done: { [actionId]: true }, hints: [], order: [actionId], log: [],
  };
}

test('legacy guest records migrate under the existing key with marks and valid retry targets', t => {
  const fixtures = oldStations.map(([caseId, actionId]) => sampleAttempt(caseId, actionId));
  const originalRecords = JSON.stringify(fixtures);
  const store = new Map([[oldKey, originalRecords]]);
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
  });
  t.after(() => {
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else delete globalThis.localStorage;
  });

  const migrated = loadLocal();
  assert.equal(store.get(oldKey), originalRecords);
  assert.deepEqual(JSON.parse(store.get(currentKey)), migrated);
  assert.deepEqual(loadLocal('signed-in-account'), []);
  for (const [index, [caseId, actionId, legacyTotal]] of oldStations.entries()) {
    const record = migrated[index];
    assert.equal(record.schemaVersion, 2);
    assert.equal(record.caseId, caseId);
    assert.deepEqual(record.done, fixtures[index].done);

    const encounter = encounterById.get(caseId);
    const result = assessAttempt(encounter, record);
    assert.equal(result.rubricVersion, 'legacy');
    assert.equal(result.points, 1, caseId + ': saved mark');
    assert.equal(result.total, legacyTotal, caseId + ': saved rubric denominator');

    const actions = new Set(encounter.groups.flatMap(group => group.actions.map(row => row.id)));
    const retry = retryTarget(result);
    assert.ok(retry.length > 0);
    assert.ok(retry.every(id => actions.has(id)));
    assert.ok(actions.has(actionId));
  }

  const scoped = { ...migrated[0], transcript: [{ speaker: 'Student', text: 'A saved prompt.' }] };
  assert.ok(saveLocal([scoped], 'signed-in-account'));
  assert.deepEqual(loadLocal('signed-in-account'), [scoped]);
  assert.deepEqual(loadLocal(), migrated);
});

test('v2/v3 rubric events retain their marks and beat an unfinished browser copy after cloud merge', () => {
  for (const [caseId, actionId, , rubricTotal] of oldStations) {
    const synced = {
      ...sampleAttempt(caseId, actionId),
      schemaVersion: 2,
      language: 'en',
      rubricVersion: '2026.11',
      transcript: [],
      ledger: [{ id: 'action:1', type: 'action', actionId, at: updatedAt }],
    };
    const unfinished = {
      ...synced,
      endedAt: null,
      updatedAt: '2026-11-25T15:00:00.000Z',
      done: {},
      order: [],
      ledger: [],
    };
    const [merged] = mergeAttempts([unfinished], [synced]);
    assert.deepEqual(merged, synced);

    const result = assessAttempt(encounterById.get(caseId), merged);
    assert.equal(result.points, 1, caseId + ': synced mark');
    assert.equal(result.total, rubricTotal, caseId + ': archived rubric denominator');
  }
});

test('the debrief selection is scoped to the completed encounter, account and language', t => {
  const store = new Map();
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem: key => store.get(key) ?? null,
    setItem: (key,value) => store.set(key,value),
  }});
  t.after(() => {
    if (originalStorage) Object.defineProperty(globalThis,'localStorage',originalStorage);
    else delete globalThis.localStorage;
  });

  const record = sampleAttempt('iud','preferences');
  const selection = {strength:'preferences',priority:'consent'};
  assert.ok(saveDebriefSelection(record,'id','user-a',selection));
  assert.deepEqual(loadDebriefSelection(JSON.parse(JSON.stringify(record)),'id','user-a'),selection);
  assert.equal(loadDebriefSelection(record,'en','user-a'),null);
  assert.equal(loadDebriefSelection(record,'id','user-b'),null);
  assert.equal(loadDebriefSelection({...record,caseId:'implant'},'id','user-a'),null);
  assert.equal(saveDebriefSelection({...record,endedAt:null},'id','user-a',selection),false);
  assert.equal(saveDebriefSelection(record,'id','user-a',{...selection,strength:'<script>'}),false);
});
