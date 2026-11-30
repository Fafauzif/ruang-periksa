import { MathUtils, Quaternion, Vector3 } from 'three';
import { createStage, ellipsoid, group, material, tube } from './renderer-utils.js';

const maternalLeft = 1;
const toRadians = MathUtils.degToRad;

function buildPelvis(parent) {
  const bone = material(0xcaa779, {transparent: true, opacity: .56, depthWrite: false});
  const rim = material(0xb38a5f, {transparent: true, opacity: .78, depthWrite: false});
  for (const side of [-1, 1]) {
    const shell = ellipsoid(parent, bone, [side * 1.04, .37, -.35], [.43, .92, .55]);
    shell.rotation.z = side * -.46;
    tube(parent, rim, [[side * .91, .45, -.53], [side * 1.16, .12, -.12], [side * .85, -.23, .55], [side * .32, -.34, .85]], .11);
    tube(parent, bone, [[side * .32, -.34, .85], [side * .54, -.72, .57], [side * .71, -.81, .15], [side * .65, -.58, -.29], [side * .47, -.35, -.52]], .12);
  }
  const sacrum = ellipsoid(parent, rim, [0, -.09, -.91], [.36, .69, .14]);
  sacrum.rotation.x = -.48;
  ellipsoid(parent, rim, [0, -.34, .86], [.34, .19, .12]);
  const axis = material(0x427f79);
  const inlet = group(parent);
  tube(inlet, axis, [[1.02, .33, -.25], [.8, .32, .47], [0, .31, .76], [-.8, .32, .47], [-1.02, .33, -.25], [-.60, .34, -.70], [0, .34, -.78], [.60, .34, -.70]], .013, true);
  return inlet;
}

function buildFetus(parent) {
  const body = group(parent);
  const skin = material(0xc38262);
  const cheek = material(0xb7765c);
  const hairline = material(0x8a6556);
  const cloth = material(0x446e64);
  const marker = material(0xf2bb64, {emissive: 0xab5226, emissiveIntensity: .22});
  const suture = material(0x426868);
  ellipsoid(body, skin, [0, .46, -.10], [.44, .67, .36]).rotation.x = -.23;
  ellipsoid(body, cloth, [0, .78, -.23], [.37, .34, .32]);
  for (const side of [-1, 1]) {
    tube(body, skin, [[side * .32, .39, -.09], [side * .42, .2, -.27], [side * .24, .06, -.42]], .092);
    ellipsoid(body, cheek, [side * .24, .06, -.42], [.089, .107, .08]);
  }
  const legs = {};
  for (const id of ['bent', 'extended']) {
    const limbGroup = group(body);
    for (const side of [-1, 1]) {
      const points = id === 'extended'
        ? [[side * .22, .8, -.21], [side * .30, .40, -.43], [side * .26, -.32, -.53]]
        : [[side * .22, .8, -.21], [side * .37, .52, -.46], [side * .22, .72, -.59]];
      tube(limbGroup, skin, points, .111);
      ellipsoid(limbGroup, cheek, points.at(-1), [.12, .079, .12]);
    }
    legs[id] = limbGroup;
  }
  const head = group(parent);
  head.position.set(0, -.17, .02);
  ellipsoid(head, skin, [0, -.21, -.04], [.36, .42, .33]);
  ellipsoid(head, cheek, [0, -.22, -.32], [.087, .057, .066]);
  for (const side of [-1, 1]) {
    ellipsoid(head, cheek, [side * .33, -.14, -.07], [.063, .087, .06]);
    tube(head, hairline, [[side * .09, -.31, -.345], [side * .15, -.32, -.334], [side * .20, -.30, -.312]], .011);
  }
  ellipsoid(head, marker, [0, -.32, .272], [.092, .068, .021]);
  tube(head, suture, [[0, -.32, .282], [0, -.53, .20], [0, -.622, -.04], [0, -.55, -.24], [0, -.47, -.300]], .013);
  ellipsoid(head, material(0xffe2a7), [0, -.509, -.239], [.041, .033, .028]);
  return {body, head, legs};
}

function setPose(fetus, head, legs, position, movement) {
  fetus.position.set(0, 1.08, .01);
  fetus.rotation.set(0, -toRadians(position?.angle || 0), 0);
  fetus.scale.setScalar(.86);
  head.rotation.set(.07, 0, 0);
  legs.bent.visible = position?.id !== 'frank';
  legs.extended.visible = position?.id === 'frank';
  if (position?.type === 'breech') fetus.rotation.set(0, .27, Math.PI);
  if (position?.type === 'transverse') fetus.rotation.set(0, -.35, Math.PI / 2);
  if (!movement) return;
  fetus.position.set(0, movement.y + .35, movement.z);
  fetus.rotation.set(movement.tilt, -toRadians(movement.id === 'delivery' ? movement.rotation : -50), 0, 'YXZ');
  const body = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), fetus.rotation.y);
  const turned = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -toRadians(movement.rotation));
  head.quaternion.copy(body.invert().multiply(turned));
  head.rotateX(movement.bend);
}

function currentPose(fetus, head) {
  return {position: fetus.position.clone(), body: fetus.quaternion.clone(), head: head.quaternion.clone()};
}

export function mountLabourScene(host, options) {
  const stage = createStage(host, {...options, position: [3.3, 2.65, 4.65], target: [0, .08, 0]});
  if (!stage) return null;
  const inlet = buildPelvis(stage.scene);
  const fetus = group(stage.scene);
  const {body, head, legs} = buildFetus(fetus);
  const {L} = options;
  let showLandmarks = false;
  let showOcciput = false;
  let frame;
  let currentView;
  let moveId;
  let positionId;
  let positionType;
  function updateSlice() { body.visible = currentView !== 'inlet' || positionType !== 'vertex' || Boolean(moveId); }
  const point = (node, coordinates) => () => node.localToWorld(new Vector3(...coordinates));
  stage.marker(L('Simfisis pubis','Pubic symphysis'), point(stage.scene, [-.25, -.36, .9]), () => showLandmarks);
  stage.marker(L('Sakrum','Sacrum'), point(stage.scene, [.28, .08, -.98]), () => showLandmarks);
  stage.marker(L('Oksiput','Occiput'), point(head, [.08, -.32, .30]), () => showOcciput);
  stage.marker(L('Kiri ibu','Maternal L'), point(stage.scene, [1.28, .35, 0]), () => showLandmarks && currentView === 'inlet');
  stage.marker(L('Kanan ibu','Maternal R'), point(stage.scene, [-1.28, .35, 0]), () => showLandmarks && currentView === 'inlet');
  return {
    update({position, movement, landmarks, animate}) {
      showLandmarks = landmarks;
      showOcciput = landmarks && position?.type === 'vertex' && !movement;
      inlet.visible = landmarks;
      if (movement?.id === moveId && position?.id === positionId) { updateSlice(); stage.render(); return; }
      const interpolate = animate && movement && moveId;
      const previous = currentPose(fetus, head);
      moveId = movement?.id;
      positionId = position?.id;
      positionType = position?.type;
      updateSlice();
      cancelAnimationFrame(frame);
      setPose(fetus, head, legs, position, movement);
      if (!interpolate) { stage.render(); return; }
      const goal = currentPose(fetus, head);
      const start = performance.now();
      function paint(now) {
        const fraction = Math.min(1, (now - start) / 920);
        const progress = MathUtils.smoothstep(fraction, 0, 1);
        fetus.position.lerpVectors(previous.position, goal.position, progress);
        fetus.quaternion.slerpQuaternions(previous.body, goal.body, progress);
        head.quaternion.slerpQuaternions(previous.head, goal.head, progress);
        stage.render();
        if (fraction < 1) frame = requestAnimationFrame(paint);
      }
      paint(start);
    },
    dispose() { cancelAnimationFrame(frame); stage.dispose(); },
    resize: stage.resize,
    view(id) {
      currentView = id;
      updateSlice();
      const position = id === 'inlet' ? [0, 6.0, -.06] : id === 'side' ? [5.7 * maternalLeft, .43, .02] : [3.3, 2.65, 4.65];
      stage.view(position);
    },
  };
}
