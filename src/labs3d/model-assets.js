import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { assetPath, glbHeader } from './model-contract.js';

export function disposeModel(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    for (const surface of [object.material].flat()) {
      if (!surface) continue;
      materials.add(surface);
      for (const value of Object.values(surface)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const geometry of geometries) {
    if (geometry.boundsTree) geometry.boundsTree = null;
    geometry.dispose();
  }
  for (const surface of materials) surface.dispose();
  const imageBitmaps = new Set();
  for (const texture of textures) {
    texture.dispose();
    if (texture.image?.close) imageBitmaps.add(texture.image);
  }
  for (const bitmap of imageBitmaps) bitmap.close();
}

export async function loadAtlasModels(names, signal) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const jobs = names.map(async name => {
    const path = assetPath(name, import.meta.env.BASE_URL);
    const response = await fetch(path, {signal});
    if (!response.ok) throw new Error(`Clinical model ${name} returned HTTP ${response.status}`);
    const source = await response.arrayBuffer();
    if (!glbHeader(source)) throw new Error(`Clinical model ${name} is not GLB 2.0`);
    signal?.throwIfAborted();
    const {scene} = await loader.parseAsync(source, path.slice(0, path.lastIndexOf('/') + 1));
    return scene;
  });
  const settled = await Promise.allSettled(jobs);
  const scenes = settled.filter(result => result.status === 'fulfilled').map(result => result.value);
  const failed = settled.find(result => result.status === 'rejected');
  if (failed || signal?.aborted) {
    for (const scene of scenes) disposeModel(scene);
    if (failed) throw failed.reason;
    signal.throwIfAborted();
  }
  return scenes;
}
