import {
  ACESFilmicToneMapping, CanvasTexture, Color, DirectionalLight, MathUtils,
  Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Raycaster, Scene, Spherical, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { disposeModel } from './model-assets.js';

const atlasGold = new Color(0xf5a94e);
const atlasTeal = new Color(0x466e64);

export function focalMaterial(surface) {
  const material = surface.clone();
  const rim = { value: 0 };
  const shade = { value: 1 };
  material.onBeforeCompile = shader => {
    shader.uniforms.atlasRim = rim;
    shader.uniforms.atlasShade = shade;
    shader.uniforms.atlasGold = { value: atlasGold };
    shader.fragmentShader = `uniform float atlasRim; uniform float atlasShade; uniform vec3 atlasGold;\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float atlasIncidence = clamp(abs(dot(normalize(vViewPosition), normalize(normal))), 0.0, 1.0);
      outgoingLight = outgoingLight * atlasShade + atlasGold * atlasRim * (0.1 + 0.9 * pow(1.0 - atlasIncidence, 1.9));
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => 'clinical-atlas-rim-1';
  return {
    material,
    setFocus(selection) {
      rim.value = selection === 'selected' ? 1.5 : 0;
      shade.value = selection === 'muted' ? .69 : 1;
    },
  };
}

function softContactShadow(y, width, depth) {
  const image = document.createElement('canvas');
  image.width = 128;
  image.height = 128;
  const context = image.getContext('2d');
  if (!context) return null;
  const gradient = context.createRadialGradient(64, 64, 7, 64, 64, 62);
  gradient.addColorStop(0, 'rgba(48,37,26,.26)');
  gradient.addColorStop(.57, 'rgba(66,51,34,.14)');
  gradient.addColorStop(1, 'rgba(84,72,46,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(image);
  texture.colorSpace = SRGBColorSpace;
  const shadow = new Mesh(new PlaneGeometry(width, depth), new MeshBasicMaterial({ color: atlasTeal.clone().lerp(new Color(0xffffff), .7), map: texture, transparent: true, opacity: .50, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = y;
  shadow.renderOrder = -2;
  return shadow;
}

function visibleMesh(object) {
  for (let current = object; current; current = current.parent) if (!current.visible) return false;
  return true;
}

function structureOf(object) {
  for (let current = object; current; current = current.parent) if (current.userData.structureId) return current.userData.structureId;
  return null;
}

export function placeMarker(box, neighbors, size) {
  const gap = 5;
  const nudges = [[0, 0], [0, -26], [0, 26], [-32, 0], [32, 0], [-27, -25], [27, -25], [-27, 25], [27, 25]];
  for (const [dx, dy] of nudges) {
    const left = MathUtils.clamp(box.x + dx - box.width / 2, gap, size.width - box.width - gap);
    const top = MathUtils.clamp(box.y + dy - box.height - 12, gap, size.height - box.height - gap);
    const right = left + box.width;
    const bottom = top + box.height;
    if (neighbors.every(bounds => right + gap < bounds.left || left - gap > bounds.right || bottom + gap < bounds.top || top - gap > bounds.bottom)) {
      return {left, top, right, bottom};
    }
  }
  return null;
}

export function createStage(host, {position, target, label, onPick, onLost, frameAspect = 1, shadow = [-1.5, 5.8, 4.2]}) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {alpha: true, antialias: true, powerPreference: 'low-power'});
  if (!context) return null;
  const renderer = new WebGLRenderer({canvas, context, alpha: true, antialias: true});
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0x000000, 0);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  const tracking = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  tracking.classList.add('lab-marker-lines');
  tracking.setAttribute('aria-hidden', 'true');
  host.replaceChildren(canvas, tracking);

  const scene = new Scene();
  const studio = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .028);
  scene.environment = environment.texture;
  scene.environmentIntensity = .83;
  studio.dispose();
  pmrem.dispose();
  const key = new DirectionalLight(0xffddb2, 2.16);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const edge = new DirectionalLight(0xe5eff2, 1.15);
  edge.position.set(3.5, 2, -3);
  scene.add(edge);
  const contact = softContactShadow(...shadow);
  if (contact) scene.add(contact);

  const camera = new PerspectiveCamera(38, 1, .035, 40);
  const orbit = new OrbitControls(camera, canvas);
  camera.position.set(...position);
  orbit.target.set(...target);
  orbit.enablePan = false;
  orbit.minDistance = 2.1;
  orbit.maxDistance = 18;
  orbit.enableDamping = true;
  orbit.dampingFactor = .14;
  orbit.rotateSpeed = .62;
  orbit.zoomSpeed = .76;
  orbit.update();

  let disposed = false;
  let frame = 0;
  let flight;
  let width = 0;
  let height = 0;
  const meshes = [];
  const markers = [];
  const ray = new Raycaster();
  const markerRay = new Raycaster();
  ray.firstHitOnly = true;
  markerRay.firstHitOnly = true;
  const direction = new Vector3();
  const pointer = new Vector2();
  let press;
  const shown = () => !disposed && !host.hidden && width > 0 && height > 0 && !context.isContextLost();

  function hide(marker) {
    marker.element.hidden = true;
    marker.line.setAttribute('visibility', 'hidden');
  }
  function paintMarkers() {
    if (!markers.length) return;
    const neighbors = [];
    const size = {width, height};
    for (const marker of markers) {
      const {element, line, node, condition, id, occlude, offset} = marker;
      if (!condition()) { hide(marker); continue; }
      const point = node.getWorldPosition(marker.point);
      const position = marker.projection.copy(point).project(camera);
      if (Math.abs(position.x) > .97 || Math.abs(position.y) > .94 || Math.abs(position.z) > 1) { hide(marker); continue; }
      if (occlude) {
        direction.subVectors(point, camera.position);
        const far = direction.length() - .045;
        markerRay.set(camera.position, direction.normalize());
        markerRay.far = far;
        const occluders = meshes.filter(object => visibleMesh(object) && !object.userData.annotation && structureOf(object) !== id
          && [object.material].flat().some(surface => !surface.transparent || surface.opacity >= .68));
        const blocker = markerRay.intersectObjects(occluders, false).length > 0;
        if (blocker) { hide(marker); continue; }
      }
      const x = (position.x + 1) * width / 2;
      const y = (1 - position.y) * height / 2;
      element.hidden = false;
      const rect = placeMarker({x: x + offset[0], y: y + offset[1], width: element.offsetWidth, height: element.offsetHeight}, neighbors, size);
      if (!rect) { hide(marker); continue; }
      neighbors.push(rect);
      element.style.left = `${rect.left}px`;
      element.style.top = `${rect.top}px`;
      const center = (rect.left + rect.right) / 2;
      line.setAttribute('x1', x);
      line.setAttribute('y1', y);
      line.setAttribute('x2', center);
      line.setAttribute('y2', rect.bottom);
      line.setAttribute('visibility', 'visible');
    }
  }
  function paint() {
    renderer.render(scene, camera);
    paintMarkers();
  }
  function tick(now) {
    frame = 0;
    if (!shown()) return;
    if (flight) {
      const progress = MathUtils.clamp((now - flight.startedAt) / 425, 0, 1);
      const t = MathUtils.smootherstep(progress, 0, 1);
      orbit.target.lerpVectors(flight.fromTarget, flight.target, t);
      const offset = new Vector3().setFromSphericalCoords(
        MathUtils.lerp(flight.from.radius, flight.to.radius, t), MathUtils.lerp(flight.from.phi, flight.to.phi, t), flight.from.theta + flight.turn * t,
      );
      camera.position.copy(orbit.target).add(offset);
      orbit.update();
      if (progress === 1) flight = null;
      paint();
      if (flight) queue();
      return;
    }
    const moving = orbit.update();
    paint();
    if (moving) queue();
  }
  function queue() { if (!frame && shown()) frame = requestAnimationFrame(tick); }
  function resize() {
    const {clientWidth, clientHeight} = host;
    if (!clientWidth || !clientHeight || disposed) return;
    if (width !== clientWidth || height !== clientHeight) {
      width = clientWidth;
      height = clientHeight;
      camera.aspect = width / height;
      const frame = Math.max(1, frameAspect / camera.aspect);
      camera.fov = 2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(19)) * frame));
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      tracking.setAttribute('viewBox', `0 0 ${width} ${height}`);
    }
    queue();
  }
  function view(coordinates, focus = target) {
    const nextPosition = new Vector3(...coordinates);
    const nextTarget = new Vector3(...focus);
    if (!shown()) {
      camera.position.copy(nextPosition);
      orbit.target.copy(nextTarget);
      orbit.update();
      return;
    }
    const from = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    const to = new Spherical().setFromVector3(nextPosition.sub(nextTarget));
    const turn = MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
    flight = {from, to, turn, startedAt: performance.now(), fromTarget: orbit.target.clone(), target: nextTarget};
    queue();
  }

  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(host);
  const interact = () => { flight = null; queue(); };
  window.addEventListener('resize', resize);
  orbit.addEventListener('start', interact);
  orbit.addEventListener('change', queue);
  const start = event => { press = event.isPrimary ? [event.clientX, event.clientY] : null; };
  const clear = () => { press = null; };
  const pick = event => {
    const origin = press;
    clear();
    if (!onPick || !origin || Math.hypot(origin[0] - event.clientX, origin[1] - event.clientY) > 8) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    let translucent;
    for (const hit of ray.intersectObjects(meshes, false)) {
      if (!visibleMesh(hit.object) || hit.object.userData.annotation) continue;
      const id = structureOf(hit.object);
      if (!id) continue;
      if ([hit.object.material].flat().every(surface => surface.transparent && surface.opacity < .63)) {
        translucent ||= id;
        continue;
      }
      onPick(id);
      return;
    }
    if (translucent) onPick(translucent);
  };
  const fail = event => { event.preventDefault(); if (!disposed) onLost(); };
  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointerup', pick);
  canvas.addEventListener('pointercancel', clear);
  canvas.addEventListener('webglcontextlost', fail);
  resize();

  return {
    scene,
    render: queue,
    resize,
    view,
    add(root) {
      scene.add(root);
      root.traverse(object => {
        if (!object.isMesh) return;
        const geometry = object.geometry;
        const points = geometry.index?.count || geometry.attributes.position?.count || 0;
        if (points > 3000) {
          geometry.boundsTree ||= new MeshBVH(geometry, {indirect: true, maxLeafSize: 12});
          object.raycast = acceleratedRaycast;
        }
        meshes.push(object);
      });
      queue();
    },
    marker(name, node, {condition = () => true, id = name, occlude = true, offset = [0, 0]} = {}) {
      const element = document.createElement('span');
      element.className = 'lab-model-marker';
      element.textContent = name;
      element.hidden = true;
      element.setAttribute('aria-hidden', 'true');
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('visibility', 'hidden');
      tracking.append(line);
      host.append(element);
      markers.push({element, line, node, condition, id, occlude, offset, point: new Vector3(), projection: new Vector3()});
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', start);
      canvas.removeEventListener('pointerup', pick);
      canvas.removeEventListener('pointercancel', clear);
      canvas.removeEventListener('webglcontextlost', fail);
      orbit.dispose();
      disposeModel(scene);
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      tracking.remove();
      for (const {element} of markers) element.remove();
    },
  };
}
