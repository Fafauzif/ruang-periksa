import test from 'node:test';
import assert from 'node:assert/strict';
import { cases } from '../src/cases.js';
import { encounterById, encountersFor, pickEncounter } from '../src/variants.js';
import { resolveLocal } from '../src/patient.js';

const action = (entry, id) => entry.groups.flatMap(group => group.actions).find(row => row.id === id);

test('legacy stations retain their cast and every station rotates compatible bilingual encounters', () => {
  const legacyStations = new Set(['motor-reflex', 'cranial', 'implant', 'iud', 'apn']);
  const cast = new Set();
  for (const station of cases) {
    const encounters = encountersFor(station.id);
    assert.equal(encounterById.get(station.id), encounters[0]);
    assert.ok(encounters.length > 1);
    for (const encounter of encounters) {
      if (legacyStations.has(station.id)) cast.add(encounter.name);
      assert.equal(encounter.stationId, station.id);
      assert.deepEqual(
        encounter.groups.map(group => group.actions.map(row => row.id)),
        station.groups.map(group => group.actions.map(row => row.id)),
      );
      for (const suggestion of encounter.suggestions) {
        for (const language of ['id', 'en']) {
          const result = resolveLocal(encounter, { text: suggestion[language], intent: suggestion.intent, language });
          assert.ok(encounter.topics[suggestion.intent][language].includes(result.text), `${encounter.id}: ${suggestion.intent}`);
        }
      }
    }
  }
  assert.equal(cast.size, 8);
});

test('new draws skip previously seen charts, then select the one played least recently', () => {
  const draws = encountersFor('cranial');
  const attempts = [];
  for (const [i, chart] of draws.entries()) {
    assert.equal(pickEncounter('cranial', attempts), chart);
    attempts.push({ caseId: chart.id, startedAt: (i + 1) * 10 });
  }
  assert.equal(pickEncounter('cranial', attempts), draws[0]);
  attempts.push({ caseId: draws[0].id, startedAt: (draws.length + 1) * 10 });
  assert.equal(pickEncounter('cranial', attempts), draws[1]);
  assert.equal(encounterById.get(attempts[2].caseId), draws[2]);
});

test('encounter-specific responses and bilateral observations agree with the presenting concern', () => {
  const dimas = encounterById.get('motor-foot-drop');
  const answer = resolveLocal(dimas, { text: 'When did the weakness on your right side start?', language: 'en' });
  assert.equal(answer.intent, 'onset');
  assert.match(answer.text, /left foot/);
  assert.match(action(dimas, 'ankle-dorsiflexion-left').observationEn, /3\/5/);
  assert.match(action(dimas, 'ankle-dorsiflexion-right').observationEn, /5\/5/);
  assert.match(action(dimas, 'achilles-left').observationEn, /2\+/);
  assert.match(action(dimas, 'ankle-plantarflexion-left').observationEn, /5\/5/);
  const bayu = encounterById.get('cranial-hearing');
  assert.match(resolveLocal(bayu, { text: 'Apakah pendengaran berubah?', language: 'id' }).text, /kiri/);
  assert.match(action(bayu, 'rinne').observationEn, /Left: bone conduction exceeds air/);
  assert.match(action(bayu, 'weber').observationEn, /left ear/);
  const dewi = encounterById.get('cranial-face');
  assert.match(action(dewi, 'identity').responseEn, /Dewi Wulandari/);
  assert.match(action(dewi, 'close-eyes').observationEn, /right eyelids do not fully close/);
  assert.match(action(dewi, 'face-touch').observationEn, /symmetric/i);
});
