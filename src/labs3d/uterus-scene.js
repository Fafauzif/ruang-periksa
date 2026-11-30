import { Color, DoubleSide, LatheGeometry, Mesh, Vector2 } from 'three';
import { createStage, ellipsoid, group, material, tube } from './renderer-utils.js';

const front = [0, 1.9, 7.6];
const sideView = [6.9, 1.56, 2.5];
const posterior = [5.1, 1.4, -5.9];
const highlight = new Color(0xc17d34);

function profile(parent, surface, points, depth = .52) {
  const mesh = new Mesh(new LatheGeometry(points.map(([radius, height]) => new Vector2(radius, height)), 48), surface);
  mesh.scale.z = depth;
  parent.add(mesh);
  return mesh;
}

function buildUterus(scene) {
  const uterus = group(scene);
  const parts = new Map();
  function part(id, tone, settings) {
    const node = group(uterus, id);
    const surface = material(tone, settings);
    parts.set(id, {surface, original: surface.color.clone(), opacity: surface.opacity});
    return [node, surface];
  }

  profile(...part('fundus', 0xbc665e), [[.83, .65], [.83, .78], [.78, .92], [.7, 1.04], [.54, 1.13], [.28, 1.19], [0, 1.19]]);
  profile(...part('body', 0xc3776e), [[.31, -.37], [.36, -.2], [.48, .02], [.65, .28], [.78, .48], [.83, .65]]);
  profile(...part('isthmus', 0xae675e), [[.285, -.56], [.29, -.42], [.31, -.37]]);
  profile(...part('cervix', 0xa76563), [[0, -1.07], [.20, -1.07], [.29, -1.01], [.31, -.83], [.285, -.56]], .67);
  const os = material(0x72534a);
  ellipsoid(group(uterus), os, [0, -1.073, 0], [.08, .011, .038]);

  const narrow = part('tubal-isthmus', 0xb56b61);
  const ampulla = part('ampulla', 0xb96b55);
  const fimbriae = part('fimbriae', 0xb35c4d);
  const ovaries = part('ovaries', 0xe0a66c);
  const broad = part('broad', 0x9ba48b, {transparent: true, opacity: .34, depthWrite: false, side: DoubleSide});
  const round = part('round', 0x977f52);
  const ligament = part('ovarian-ligament', 0x8d895f);
  const uterosacral = part('uterosacral', 0x7a827e);
  const cardinal = part('cardinal', 0x8f796e);
  const uterine = part('uterine-artery', 0x9f4844);
  const ovarian = part('ovarian-artery', 0xae5a43);
  const ureter = part('ureter', 0x698980);
  for (const side of [-1, 1]) {
    const mirrored = coordinates => coordinates.map(([x, y, z]) => [side * x, y, z]);
    ellipsoid(...broad, [side * 1.16, -.1, -.26], [.82, .72, .080]).rotation.z = side * -.16;
    tube(...narrow, mirrored([[.69, .64, 0], [.91, .79, .015], [1.17, .77, .015]]), .064);
    tube(...ampulla, mirrored([[1.12, .77, .015], [1.44, .94, .02], [1.78, .89, .01], [2.01, .66, -.03]]), .089);
    ellipsoid(...fimbriae, [side * 2.01, .64, -.03], [.13, .12, .1]);
    for (let index = 0; index < 5; index++) {
      tube(...fimbriae, mirrored([[1.99, .66, -.03], [2.02 + index * .04, .56, -.06 + (index-2) * .04], [1.96 + index * .063, .43 + index * .023, .04 + (index-2) * .05]]), .022);
    }
    ellipsoid(...ovaries, [side * 1.62, .28, .10], [.39, .25, .20]).rotation.z = side * -.2;
    tube(...ligament, mirrored([[.74, .51, .06], [1.04, .32, .07], [1.35, .30, .1]]), .065);
    tube(...round, mirrored([[.81, .59, .19], [1.13, .33, .28], [1.54, -.14, .59], [2.0, -.52, .78]]), .042);
    tube(...cardinal, mirrored([[.23, -.72, -.12], [.72, -.77, -.15], [1.33, -.68, -.18], [1.95, -.6, -.29]]), .11);
    tube(...uterosacral, mirrored([[.19, -.64, -.18], [.43, -.64, -.43], [.68, -.52, -.81], [.62, -.4, -1.23]]), .074);
    tube(...uterine, mirrored([[2.00, -.49, -.27], [1.59, -.54, -.10], [1.14, -.65, .05], [.46, -.66, .17], [.47, -.24, .23], [.57, .12, .25], [.74, .61, .25]]), .039);
    tube(...ovarian, mirrored([[2.29, 1.25, -.22], [2.14, .92, -.29], [2.02, .51, -.13], [1.79, .37, .03], [1.58, .38, .17]]), .043);
    tube(...ureter, mirrored([[1.84, -.21, -1.10], [1.46, -.45, -.74], [1.04, -.84, -.28], [.68, -.89, .20], [.44, -.95, .69]]), .044);
  }
  const recess = part('douglas', 0x697c8e, {transparent: true, opacity: .66, depthWrite: false, side: DoubleSide});
  const pocket = ellipsoid(...recess, [0, -.34, -.67], [.43, .34, .24]);
  pocket.rotation.x = -.46;
  const context = material(0xa19a87, {transparent: true, opacity: .25, depthWrite: false, side: DoubleSide});
  const bladder = ellipsoid(uterus, context, [0, -.45, .84], [.57, .43, .29]);
  bladder.rotation.x = .24;
  tube(uterus, context, [[0, .75, -1.30], [0, .10, -1.28], [0, -.57, -1.06], [0, -1.40, -.93]], .2);
  return parts;
}

export function mountUterusScene(host, options) {
  const stage = createStage(host, {...options, position: front, target: [0, .02, -.07]});
  if (!stage) return null;
  const parts = buildUterus(stage.scene);
  return {
    update({structureId}) {
      for (const [id, {surface, original, opacity}] of parts) {
        surface.color.copy(id === structureId ? highlight : original);
        surface.opacity = id === structureId ? Math.max(.68, opacity) : opacity;
      }
      stage.render();
    },
    dispose: stage.dispose,
    resize: stage.resize,
    view(id) { stage.view(id === 'side' ? sideView : id === 'back' ? posterior : front); },
  };
}
