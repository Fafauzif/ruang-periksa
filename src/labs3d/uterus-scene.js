import { Box3, DoubleSide, MeshPhysicalMaterial, Object3D, Vector3 } from 'three';
import { createStage, focalMaterial } from './renderer-utils.js';
import { loadAtlasModels } from './model-assets.js';
import { availableAnatomy, labModels, locatorName, modelNode, structureName } from './model-contract.js';
import { adjacentStructures, cutawayStructures, structures } from './content.js';

const front = [.06, .92, 8.6];
const side = [7.15, .92, 1.68];
const back = [4.85, .90, -6.2];
const target = [0, .13, 0];
const posterior = new Set(['douglas', 'uterosacral', 'rectum']);
const external = new Set(['fundus', 'body', 'isthmus', 'cervix']);

function viewFor(id) {
  return id === 'side' ? side : id === 'back' ? back : front;
}

function geometricAnchor(node, root, condition) {
  if (!node) return null;
  const bounds = new Box3().setFromObject(node);
  if (bounds.isEmpty()) return null;
  const center = bounds.getCenter(new Vector3());
  center.z = condition ? bounds.min.z : bounds.max.z;
  const anchor = new Object3D();
  anchor.position.copy(root.worldToLocal(center));
  root.add(anchor);
  return anchor;
}

function atlasTissue(surface, id) {
  if (id !== 'broad' || surface.isMeshPhysicalMaterial) return focalMaterial(surface);
  const pleated = new MeshPhysicalMaterial();
  for (const key of ['color', 'map', 'normalMap', 'roughnessMap', 'aoMap', 'emissive', 'emissiveMap', 'vertexColors']) pleated[key] = surface[key];
  pleated.roughness = .42;
  pleated.metalness = 0;
  pleated.transparent = true;
  pleated.opacity = .43;
  pleated.transmission = .16;
  pleated.thickness = .09;
  pleated.sheen = .42;
  pleated.sheenColor.set(0xf8dfb1);
  pleated.sheenRoughness = .67;
  pleated.side = DoubleSide;
  pleated.depthWrite = false;
  const state = focalMaterial(pleated);
  pleated.dispose();
  return state;
}

function findMeshId(node, names, root) {
  for (let current = node; current && current !== root; current = current.parent) {
    const id = structureName(current);
    if (names.has(id)) return id;
  }
  return null;
}

function styleAnatomy(root, names) {
  const states = [];
  const old = new Set();
  const surfaces = new Map();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    const structureId = findMeshId(mesh, names, root);
    if (!structureId) { mesh.userData.annotation = true; return; }
    mesh.userData.structureId = structureId;
    const replace = source => {
      if (!source.isMeshStandardMaterial) return source;
      old.add(source);
      if (!surfaces.has(source)) surfaces.set(source, new Map());
      const variants = surfaces.get(source);
      if (!variants.has(structureId)) {
        const state = atlasTissue(source, structureId);
        variants.set(structureId, state.material);
        states.push({structureId, ...state});
      }
      return variants.get(structureId);
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(replace) : replace(mesh.material);
  });
  const retained = new Set();
  root.traverse(node => { for (const surface of [node.material].flat()) retained.add(surface); });
  for (const surface of old) if (!retained.has(surface)) surface.dispose();
  return states;
}

export async function mountUterusScene(host, options) {
  const stage = createStage(host, {...options, position: front, target, frameAspect: 1.15, shadow: [-1.42, 4.9, 3.2]});
  if (!stage) return null;
  try {
    const [specimen] = await loadAtlasModels(labModels.uterus, options.signal);
    stage.add(specimen);
    const cutaway = modelNode(specimen, 'cutaway');
    const shell = modelNode(specimen, 'uterus-shell');
    const entries = [...structures, ...adjacentStructures, ...cutawayStructures];
    const structureIds = new Set(entries.map(entry => entry.id));
    const anatomy = availableAnatomy(specimen, structureIds);
    if (!cutaway || !shell || structures.some(entry => !anatomy.has(entry.id))) throw new Error('The uterus model is missing anatomical nodes');
    const surfaceStates = styleAnatomy(specimen, structureIds);
    const bodyParts = [...external].flatMap(id => anatomy.get(id) || []);
    const context = new Map(adjacentStructures.map(({ id }) => [id, modelNode(specimen, id)]));
    const outside = entries.filter(entry => entry.family !== 'cutaway' && !external.has(entry.id) && !context.has(entry.id)).map(entry => modelNode(specimen, entry.id));
    const anchors = new Map();
    const {L} = options;
    let selection;
    let cut = false;
    let mode = 'explore';
    let currentView = 'front';
    for (const {id, label, family} of entries) {
      const explicit = modelNode(specimen, locatorName(id));
      const anchor = explicit || geometricAnchor(anatomy.get(id)?.[0], specimen, posterior.has(id));
      if (!anchor) continue;
      anchors.set(id, anchor);
      const condition = () => selection === id && mode === 'explore' && (family !== 'cutaway' || cut);
      stage.marker(L(...label), anchor, {id, condition});
    }

    function focusSelection(id) {
      if (cut) { stage.view([4.27, .31, .48], [0, .14, 0]); return; }
      if (!anchors.has(id)) { stage.view(viewFor(currentView)); return; }
      const point = anchors.get(id).getWorldPosition(new Vector3()).multiplyScalar(.24);
      const distance = new Vector3(...viewFor(currentView)).multiplyScalar(.995).add(point);
      if (external.has(id)) distance.multiplyScalar(1.015);
      stage.view(distance.toArray(), point.toArray());
    }
    return {
      update({structureId, cutaway: selectedCut, contextId, mode: nextMode}) {
        const changed = selection !== structureId || cut !== selectedCut || mode !== nextMode;
        selection = structureId;
        cut = selectedCut;
        mode = nextMode;
        cutaway.visible = cut;
        shell.visible = !cut;
        for (const object of bodyParts) if (object.parent === specimen) object.visible = !cut;
        for (const object of outside) if (object) object.visible = !cut;
        const showRelated = contextId === 'douglas';
        for (const [id, object] of context) if (object) object.visible = !cut && (contextId === id || (id === 'rectum' && showRelated));
        for (const state of surfaceStates) state.setFocus(!selection ? 'neutral' : state.structureId === selection ? 'selected' : 'muted');
        if (changed && (cut || (selection && mode !== 'locate'))) focusSelection(selection);
        stage.render();
      },
      dispose: stage.dispose,
      resize: stage.resize,
      view(id) { currentView = id; if (cut && id === 'side') focusSelection(selection); else stage.view(viewFor(id)); },
    };
  } catch (error) {
    stage.dispose();
    throw error;
  }
}
