import {
  ACESFilmicToneMapping, AmbientLight, CatmullRomCurve3, DirectionalLight,
  Group, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Raycaster,
  Scene, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const v3 = coordinates => new Vector3(...coordinates);

export function material(color, options = {}) {
  return new MeshStandardMaterial({color, roughness: .85, ...options});
}

export function ellipsoid(parent, surface, center, shape) {
  const mesh = new Mesh(new SphereGeometry(1, 28, 18), surface);
  mesh.position.set(...center);
  mesh.scale.set(...shape);
  parent.add(mesh);
  return mesh;
}

export function tube(parent, surface, points, radius, closed = false) {
  const path = new CatmullRomCurve3(points.map(v3), closed);
  const mesh = new Mesh(new TubeGeometry(path, Math.max(18, points.length * 10), radius, 8, closed), surface);
  parent.add(mesh);
  return mesh;
}

export function group(parent, id) {
  const node = new Group();
  if (id) node.userData.structureId = id;
  parent.add(node);
  return node;
}

function disposeScene(scene) {
  const geometries = new Set();
  const materials = new Set();
  scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    for (const surface of [object.material].flat()) if (surface) materials.add(surface);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const surface of materials) surface.dispose();
}

export function createStage(host, {position, target, label, onPick, onLost}) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {alpha: true, antialias: true});
  if (!context) return null;
  const renderer = new WebGLRenderer({canvas, context, alpha: true, antialias: true});
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  host.replaceChildren(canvas);

  const scene = new Scene();
  scene.add(new AmbientLight(0xfff1d5, .64));
  scene.add(new HemisphereLight(0xfffff2, 0x71918a, 1.32));
  const key = new DirectionalLight(0xffd5a7, 2.7);
  key.position.set(-4, 5, 5);
  scene.add(key);
  const fill = new DirectionalLight(0xe7f5e7, 1.62);
  fill.position.set(4, 4, -3);
  scene.add(fill);
  const camera = new PerspectiveCamera(40, 1, .05, 45);
  camera.position.set(...position);
  const orbit = new OrbitControls(camera, canvas);
  orbit.target.set(...target);
  orbit.enablePan = false;
  orbit.minDistance = 3;
  orbit.maxDistance = 16;
  orbit.enableDamping = false;
  orbit.update();
  let disposed = false;
  const markers = [];
  const render = () => {
    if (disposed || context.isContextLost()) return;
    renderer.render(scene, camera);
    for (const {element, point, isVisible} of markers) {
      const position = point().project(camera);
      element.hidden = !isVisible() || Math.abs(position.x) > .93 || Math.abs(position.y) > .85 || Math.abs(position.z) > 1;
      element.style.left = `${(position.x + 1) * 50}%`;
      element.style.top = `${(1 - position.y) * 50}%`;
    }
  };
  const resize = () => {
    const {clientWidth, clientHeight} = host;
    if (!clientWidth || !clientHeight || disposed) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
    render();
  };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(host);
  window.addEventListener('resize', resize);
  orbit.addEventListener('change', render);
  const pointer = new Vector2();
  const ray = new Raycaster();
  let press;
  const start = event => { press = event.isPrimary ? [event.clientX, event.clientY] : null; };
  const clear = () => { press = null; };
  const pick = event => {
    const origin = press;
    clear();
    if (!onPick || !origin || Math.hypot(origin[0] - event.clientX, origin[1] - event.clientY) > 8) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    for (const hit of ray.intersectObjects(scene.children, true)) {
      let object = hit.object;
      while (object && !object.userData.structureId) object = object.parent;
      if (object) { onPick(object.userData.structureId); return; }
    }
  };
  const fail = event => { event.preventDefault(); if (!disposed) onLost(); };
  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointerup', pick);
  canvas.addEventListener('pointercancel', clear);
  canvas.addEventListener('webglcontextlost', fail);
  resize();

  return {
    scene,
    render,
    resize,
    marker(name, point, isVisible) {
      const element = document.createElement('span');
      element.className = 'lab-model-marker';
      element.textContent = name;
      element.hidden = true;
      element.setAttribute('aria-hidden', 'true');
      host.append(element);
      markers.push({element, point, isVisible});
    },
    view(coordinates) { camera.position.set(...coordinates); orbit.update(); render(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', start);
      canvas.removeEventListener('pointerup', pick);
      canvas.removeEventListener('pointercancel', clear);
      canvas.removeEventListener('webglcontextlost', fail);
      orbit.dispose();
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      markers.forEach(({element}) => element.remove());
    },
  };
}
