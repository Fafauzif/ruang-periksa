import { labourMovements } from './content.js';

export const movementCount = labourMovements.length;
export const lastMovement = movementCount - 1;

export function clampMovement(value) {
  return Math.max(0, Math.min(lastMovement, Number.isFinite(value) ? value : 0));
}

export function activeMovement(position) {
  return Math.floor(clampMovement(position) + .0001);
}

export function mapPlayback(origin, elapsed, stageDuration = 2300) {
  return clampMovement(origin + Math.max(0, elapsed) / stageDuration);
}

