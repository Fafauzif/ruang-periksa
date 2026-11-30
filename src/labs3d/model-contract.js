export const labModels = {
  labour: ['maternal-pelvis', 'fetus-term'],
  uterus: ['uterus-pelvis'],
};

export const listedPlanes = ['inlet', 'midpelvis', 'outlet'];

export const locatorName = id => `mark-${id}`;

export function structureName(object) {
  // Blender and glTF can suffix a duplicate name while preserving its base ID.
  return object?.userData?.structureId || object?.name?.replace(/[_.]\d{3}$/, '');
}

export function modelNode(root, id) {
  let node = root.getObjectByName(id);
  if (!node) root.traverse(object => { if (!node && structureName(object) === id) node = object; });
  return node;
}

export function assetPath(model, base = '/') {
  if (!Object.values(labModels).flat().includes(model)) throw new RangeError(`Unknown lab model ${model}`);
  return `${base}models/${model}.glb`;
}

export function availableAnatomy(root, ids) {
  const found = new Map();
  root.traverse(object => {
    const id = structureName(object);
    if (ids.has(id)) {
      if (!found.has(id)) found.set(id, []);
      found.get(id).push(object);
    }
  });
  return found;
}

export function glbHeader(buffer) {
  if (buffer.byteLength < 20) return false;
  const header = new DataView(buffer);
  return header.getUint32(0, true) === 0x46546c67 && header.getUint32(4, true) === 2 && header.getUint32(8, true) === buffer.byteLength;
}
