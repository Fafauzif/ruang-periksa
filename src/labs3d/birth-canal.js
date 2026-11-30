import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import { labourMovements } from './content.js';
import { clampMovement, lastMovement } from './labour-kinematics.js';

const sampleAngles = labourMovements.map(stage => [stage.tilt, stage.rotation, stage.bend]);

export function birthCanal(points = labourMovements.map(stage => [0, stage.y + .35, stage.z])) {
  const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)), false, 'centripetal');
  return function pose(position) {
    const time = clampMovement(position);
    const index = Math.min(Math.floor(time), lastMovement - 1);
    const interval = time - index;
    const [tilt, turn, flexion] = sampleAngles[index].map((angle, axis) => MathUtils.lerp(angle, sampleAngles[index + 1][axis], interval));
    return {position: curve.getPoint(time / lastMovement), tilt, turn, flexion, shoulder: MathUtils.lerp(-58, -88, MathUtils.clamp(time - 4, 0, 2) / 2)};
  };
}
