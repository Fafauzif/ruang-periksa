import assert from 'node:assert/strict';
import test from 'node:test';
import { choiceOptions, fetalPositions, gradeMovement, labelQuiz, labourMovements, labSources, positionQuiz, shuffledMovements, structures } from '../src/labs3d/content.js';
import { labourPlate, sideStructures, uterusPlate } from '../src/labs3d/plates.js';

const english = (_, result) => result;

test('fetal orientation uses all eight vertex quadrants and tracks breech separately from transverse lie', () => {
  const map = new Map(fetalPositions.map(position => [position.id, position]));
  assert.equal(map.size, fetalPositions.length);
  assert.deepEqual(fetalPositions.filter(position => position.type === 'vertex').map(position => position.angle).sort((a,b) => a-b), [-135,-90,-45,0,45,90,135,180]);
  assert.equal(map.get('frank').type, 'breech');
  assert.equal(map.get('complete').type, 'breech');
  assert.equal(map.get('transverse').type, 'transverse');
  assert.equal(map.get('loa').angle, -45);
  assert.equal(map.get('rop').angle, 135);
  assert.match(labourPlate('inlet', {position: map.get('loa'), landmarks: true}, english), /rotate\(-45\).*scale/);
  assert.match(labourPlate('inlet', {position: map.get('loa'), landmarks: true}, english), /Maternal L/);
  assert.doesNotMatch(labourPlate('inlet', {position: map.get('loa'), landmarks: false}, english), /Maternal L/);
  assert.match(labourPlate('side', {position: map.get('transverse')}, english), /rotate\(-90\)/);
});

test('all movement milestones have accessible diagrams and only the right ordering advances', () => {
  const ids = ['engagement', 'descent', 'flexion', 'internal-rotation', 'extension', 'restitution', 'delivery'];
  assert.deepEqual(labourMovements.map(movement => movement.id), ids);
  assert.deepEqual([...shuffledMovements].sort(), [0,1,2,3,4,5,6]);
  for (const [index, movement] of labourMovements.entries()) {
    assert.equal(gradeMovement(index, 'impossible'), index);
    assert.equal(gradeMovement(index, movement.id), index + 1);
    assert.match(labourPlate('side', {movement, landmarks: true}, english), /Side view schematic/);
  }
  assert.equal(gradeMovement(ids.length, undefined), ids.length);
});

test('quiz cards have a unique correct answer and the 2D fallback covers every anatomical structure', () => {
  const fullPlate = uterusPlate('front', english);
  const sidePlate = uterusPlate('side', english);
  assert.equal(new Set(labelQuiz).size, structures.length);
  assert.match(sidePlate, /Bladder.*Rectum/);
  for (const structure of structures) {
    assert.ok(labelQuiz.includes(structure.id));
    assert.ok(fullPlate.includes(`data-structure="${structure.id}"`));
    assert.equal(sidePlate.includes(`data-structure="${structure.id}"`), sideStructures.has(structure.id));
  }
  for (const [entries, ids] of [[structures,labelQuiz], [fetalPositions,positionQuiz]]) {
    for (const [index, id] of ids.entries()) {
      const options = choiceOptions(entries, id, index);
      assert.equal(new Set(options).size, 4);
      assert.equal(options[index % 4].id, id);
    }
  }
  assert.deepEqual(choiceOptions(structures, 'missing'), []);
});

test('lab notes are bilingual and both labs retain transcript attribution', () => {
  for (const entry of [...fetalPositions, ...labourMovements, ...structures]) {
    assert.ok(entry.label[0] && entry.label[1]);
    assert.ok(entry.note[0] && entry.note[1]);
  }
  assert.equal(labSources.labour.filter(([,url]) => url.includes('youtube.com')).length, 2);
  assert.equal(labSources.uterus.filter(([,url]) => url.includes('youtube.com')).length, 1);
});
