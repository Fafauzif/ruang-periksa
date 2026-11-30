import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { choiceOptions, cutawayStructures, fetalPositions, gradeMovement, labelQuiz, labourMovements, labSources, positionQuiz, shuffledMovements, structures } from '../src/labs3d/content.js';
import { labourPlate, sideStructures, uterusPlate } from '../src/labs3d/plates.js';

import { birthCanal } from '../src/labs3d/birth-canal.js';
import { activeMovement, lastMovement, mapPlayback } from '../src/labs3d/labour-kinematics.js';
import { assetPath, glbHeader, labModels, locatorName, structureName } from '../src/labs3d/model-contract.js';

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
  assert.match(labourPlate('inlet', {position: map.get('loa'), landmarks: true}, english), /rotate\(45\).*scale/);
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
      const options = choiceOptions(entries, id, () => ((index + 1) % 7) / 7);
      assert.equal(new Set(options).size, 4);
      assert.equal(options.filter(entry => entry.id === id).length, 1);
    }
  }
  assert.deepEqual(choiceOptions(structures, 'missing'), []);
  const forms = [0, .22, .47, .7, .96].map(value => choiceOptions(structures, 'fundus', () => value).map(entry => entry.id).join(','));
  assert.ok(new Set(forms).size > 3);
  for (const entry of cutawayStructures) assert.match(uterusPlate('cutaway', english), new RegExp(`data-structure="${entry.id}"`));
});

test('lab notes are bilingual and both labs retain transcript attribution', () => {
  for (const entry of [...fetalPositions, ...labourMovements, ...structures, ...cutawayStructures]) {
    assert.ok(entry.label[0] && entry.label[1]);
    assert.ok(entry.note[0] && entry.note[1]);
  }
  assert.equal(labSources.labour.filter(([,url]) => url.includes('youtube.com')).length, 2);
  assert.equal(labSources.uterus.filter(([,url]) => url.includes('youtube.com')).length, 1);
});


test('continuous birth canal playback passes each stage without timed jumps and supports fractional scrubbing', () => {
  const pose = birthCanal();
  assert.equal(lastMovement, 6);
  assert.equal(activeMovement(3.99), 3);
  assert.equal(activeMovement(mapPlayback(0, 2400)), 1);
  assert.equal(mapPlayback(0, 1150), .5);
  assert.equal(mapPlayback(2, 40000), lastMovement);
  assert.equal(mapPlayback(2, -25), 2);
  const first = pose(0);
  const second = pose(1);
  const between = pose(.5);
  assert.ok(between.position.distanceTo(first.position) > 0);
  assert.ok(between.position.distanceTo(second.position) > 0);
  assert.ok(first.position.y > pose(lastMovement).position.y);
  assert.ok(pose(lastMovement).position.z > pose(lastMovement - 1).position.z);
  assert.ok(pose(2).flexion > pose(1).flexion);
  assert.ok(pose(4).flexion < pose(3).flexion);
});

test('GLB loader validates version and binary header and resolves app-relative asset paths', async () => {
  const valid = new Uint32Array([0x46546c67, 2, 20, 0, 0x4E4F534A]);
  assert.equal(glbHeader(valid.buffer), true);
  assert.equal(glbHeader(new ArrayBuffer(12)), false);
  valid[1] = 1;
  assert.equal(glbHeader(valid.buffer), false);
  valid[1] = 2;
  valid[2] = 25;
  assert.equal(glbHeader(valid.buffer), false);
  assert.deepEqual(labModels.labour.map(model => assetPath(model, '/sim/')), ['/sim/models/maternal-pelvis.glb', '/sim/models/fetus-term.glb']);
  assert.throws(() => assetPath('wrong'), RangeError);
  assert.equal(locatorName('ischial-spine-left'), 'mark-ischial-spine-left');
  assert.equal(structureName({name: 'fundus.002'}), 'fundus');
  assert.equal(structureName({name: 'untagged-mesh', userData: {structureId: 'fundus'}}), 'fundus');
  const frontend = await readFile(new URL('../src/labs3d/index.js', import.meta.url), 'utf8');
  assert.match(frontend, /if \(reduced\(\) \|\| scene \|\| disposed \|\| controller\) return/);
  assert.match(frontend, /AbortController/);
});

test('shipped atlas GLBs include embedded maps, Meshopt compression, and runtime landmark contracts', async () => {
  const requirements = {
    'maternal-pelvis': [...Array.from({length: 7}, (_, index) => `mark-canal-${index}`), ...['inlet','midpelvis','outlet'].map(id => `plane-${id}`), 'mark-ischial-spine-left','mark-ischial-spine-right','mark-sacral-promontory'],
    'fetus-term': ['fetal-head','fetal-body','legs-bent','legs-extended','mark-occiput','mark-anterior-fontanelle','mark-posterior-fontanelle','sagittal-suture','coronal-suture','lambdoid-suture'],
    'uterus-pelvis': ['uterus-shell','cutaway','bladder','rectum', ...[...structures, ...cutawayStructures].map(entry => entry.id)],
  };
  for (const [model, names] of Object.entries(requirements)) {
    const buffer = await readFile(new URL(`../public/models/${model}.glb`, import.meta.url));
    const binary = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    assert.ok(glbHeader(binary), model);
    const end = 20 + buffer.readUInt32LE(12);
    const gltf = JSON.parse(buffer.toString('utf8', 20, end));
    const nodes = new Set(gltf.nodes.map(node => node.name));
    assert.ok(gltf.extensionsRequired.includes('EXT_meshopt_compression'), model);
    assert.ok(gltf.images.every(image => image.bufferView >= 0), model);
    assert.ok(gltf.materials.some(material => material.normalTexture && material.occlusionTexture && material.pbrMetallicRoughness.metallicRoughnessTexture), model);
    for (const name of names) assert.ok(nodes.has(name), `${model} is missing ${name}`);
  }
});
