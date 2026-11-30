import { Box3, MathUtils, Quaternion, Vector3 } from 'three';
import { createStage } from './renderer-utils.js';
import { loadAtlasModels } from './model-assets.js';
import { labModels, listedPlanes, locatorName, modelNode } from './model-contract.js';
import { birthCanal } from './birth-canal.js';

const front = [3.45, 2.5, 4.65];
const inlet = [0, -4.96, .155];
const side = [5.9, .56, .02];
const target = [0, .13, 0];
const vertical = new Vector3(0, 1, 0);
const toRadians = MathUtils.degToRad;

function retarget(node, id) {
  const marker = modelNode(node, locatorName(id)) || modelNode(node, id);
  if (marker && !marker.isMesh) return marker;
  if (marker) {
    const center = new Box3().setFromObject(marker).getCenter(new Vector3());
    return { getWorldPosition: point => point.copy(center) };
  }
  return null;
}

function pelvisMaterials(pelvis) {
  const surfaces = [];
  const excluded = listedPlanes.map(id => modelNode(pelvis, `plane-${id}`));
  const oldMaterials = new Set();
  pelvis.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (let node = mesh; node; node = node.parent) {
      if (excluded.includes(node)) { mesh.userData.annotation = true; return; }
    }
    const center = new Box3().setFromObject(mesh).getCenter(new Vector3());
    const wrap = source => {
      oldMaterials.add(source);
      const material = source.clone();
      surfaces.push({material, center, opacity: source.opacity, transparent: source.transparent, depthWrite: source.depthWrite});
      return material;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(wrap) : wrap(mesh.material);
  });
  const retained = new Set(excluded.flatMap(object => object?.isMesh ? [object.material].flat() : []));
  for (const material of oldMaterials) if (!retained.has(material)) material.dispose();
  return (reveal, view) => {
    for (const {material, center, opacity, transparent, depthWrite} of surfaces) {
      const alpha = !reveal || view === 'inlet' ? 1 : view === 'side'
        ? center.x > .18 ? .27 : .58
        : center.z > .32 || center.x > .55 ? .34 : .83;
      const nextTransparent = transparent || alpha < 1;
      if (material.transparent !== nextTransparent) material.needsUpdate = true;
      material.transparent = nextTransparent;
      material.opacity = opacity * alpha;
      material.depthWrite = alpha === 1 && depthWrite;
    }
  };
}

function canalFor(pelvis) {
  const knots = Array.from({length: 7}, (_, index) => modelNode(pelvis, `mark-canal-${index}`));
  if (knots.some(node => !node)) return birthCanal();
  return birthCanal(knots.map(node => node.getWorldPosition(new Vector3()).toArray()));
}

export async function mountLabourScene(host, options) {
  const stage = createStage(host, {...options, position: front, target, shadow: [-1.13, 4.6, 3.8]});
  if (!stage) return null;
  try {
    const [pelvis, fetus] = await loadAtlasModels(labModels.labour, options.signal);
    stage.add(pelvis);
    stage.add(fetus);
    const head = modelNode(fetus, 'fetal-head');
    const body = modelNode(fetus, 'fetal-body');
    const bent = modelNode(fetus, 'legs-bent');
    const extended = modelNode(fetus, 'legs-extended');
    if (!head || !body || !bent || !extended) throw new Error('The fetal model is missing pose nodes');
    const headRest = head.quaternion.clone();
    const bodyYaw = new Quaternion();
    const headYaw = new Quaternion();
    const cranialCenter = new Vector3();
    const canal = canalFor(pelvis);
    const updatePelvis = pelvisMaterials(pelvis);
    const planes = Object.fromEntries(listedPlanes.map(id => [id, modelNode(pelvis, `plane-${id}`)]));
    const {L} = options;
    let view = 'front';
    let selected;
    let labels = true;
    let selectedPlane = '';
    let movement = null;
    let oldPosition;
    let oldFrame;
    let oldView;
    let oldReveal;
    const skullLabels = () => labels && selected?.type === 'vertex' && movement === null;
    for (const id of ['os-coxae-left', 'os-coxae-right', 'sacrum', 'pubic-symphysis']) {
      const bone = modelNode(pelvis, id);
      if (bone) bone.userData.structureId = id;
    }
    const markerOwners = {'ischial-spine-left': 'os-coxae-left', 'ischial-spine-right': 'os-coxae-right', 'asis-left': 'os-coxae-left', 'asis-right': 'os-coxae-right', 'sacral-promontory': 'sacrum'};
    const landmarks = [
      ['pubic-symphysis', ['Simfisis pubis','Pubic symphysis'], () => labels],
      ['sacral-promontory', ['Promontorium sakrum','Sacral promontory'], () => labels],
      ['ischial-spine-left', ['Spina iskiadika kiri','Left ischial spine'], () => labels && (view === 'inlet' || selectedPlane === 'midpelvis'), [72, 39]],
      ['ischial-spine-right', ['Spina iskiadika kanan','Right ischial spine'], () => labels && (view === 'inlet' || selectedPlane === 'midpelvis'), [-72, 39]],
      ['asis-left', ['SIAS kiri','Left ASIS'], () => labels && view === 'front' && movement === null],
      ['asis-right', ['SIAS kanan','Right ASIS'], () => labels && view === 'front' && movement === null],
      ['coccyx', ['Koksiks','Coccyx'], () => labels && view === 'side'],
      ['maternal-left', ['Kiri ibu','Maternal left'], () => labels && view === 'inlet'],
      ['maternal-right', ['Kanan ibu','Maternal right'], () => labels && view === 'inlet'],
    ];
    for (const [id, label, condition, offset] of landmarks) {
      const node = retarget(pelvis, id);
      if (node) stage.marker(L(...label), node, {id: markerOwners[id] || id, condition, occlude: !id.startsWith('maternal-'), offset});
    }
    for (const [id, label, condition, offset] of [
      ['occiput', ['Oksiput','Occiput'], skullLabels],
      ['anterior-fontanelle', ['Fontanel anterior','Anterior fontanelle'], () => skullLabels() && view === 'inlet', [48, -24]],
      ['posterior-fontanelle', ['Fontanel posterior','Posterior fontanelle'], () => skullLabels() && view === 'inlet', [-48, -24]],
      ['sagittal-suture', ['Sutura sagitalis','Sagittal suture'], () => skullLabels() && view === 'inlet', [0, 32]],
    ]) {
      const node = retarget(head, id);
      if (node) stage.marker(L(...label), node, {id, condition, offset});
    }

    function repaint() {
      const isMovements = movement !== null;
      const reveal = isMovements || selected?.type !== 'vertex' || view === 'side';
      if (oldReveal !== reveal || oldView !== view) {
        updatePelvis(reveal, view);
        oldReveal = reveal;
        oldView = view;
      }
      body.visible = view !== 'inlet' || isMovements || selected?.type !== 'vertex';
      bent.visible = body.visible && (selected?.id !== 'frank' || isMovements);
      extended.visible = body.visible && selected?.id === 'frank' && !isMovements;
      for (const [id, ring] of Object.entries(planes)) if (ring) ring.visible = selectedPlane === id;
      if (oldPosition !== selected?.id || oldFrame !== movement) {
        oldPosition = selected?.id;
        oldFrame = movement;
        fetus.scale.setScalar(.87);
        head.quaternion.copy(headRest);
        if (isMovements) {
          const specimen = canal(movement);
          fetus.position.set(0, 0, 0);
          fetus.rotation.set(specimen.tilt, -toRadians(specimen.shoulder), 0, 'YXZ');
          bodyYaw.setFromAxisAngle(vertical, fetus.rotation.y).invert();
          headYaw.setFromAxisAngle(vertical, -toRadians(specimen.turn));
          head.quaternion.copy(bodyYaw.multiply(headYaw).multiply(headRest));
          head.rotateX(specimen.flexion);
          cranialCenter.set(0, -.39, .025);
          head.localToWorld(cranialCenter);
          fetus.position.subVectors(specimen.position, cranialCenter);
        } else {
          fetus.position.set(0, selected?.type === 'vertex' ? .93 : .95, 0);
          fetus.rotation.set(0, -toRadians(selected?.angle || 0), 0, 'YXZ');
          if (selected?.type === 'breech') fetus.rotation.set(0, .24, Math.PI, 'YXZ');
          if (selected?.type === 'transverse') fetus.rotation.set(0, -.34, Math.PI / 2, 'YXZ');
        }
      }
      stage.render();
    }

    return {
      update(state) {
        selected = state.position;
        movement = state.progress;
        labels = state.landmarks;
        selectedPlane = state.plane;
        repaint();
      },
      scrub(value) { movement = value; repaint(); },
      dispose: stage.dispose,
      resize: stage.resize,
      view(next) {
        view = next;
        repaint();
        stage.view(next === 'inlet' ? inlet : next === 'side' ? side : front);
      },
    };
  } catch (error) {
    stage.dispose();
    throw error;
  }
}
