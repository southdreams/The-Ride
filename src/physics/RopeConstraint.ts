import * as THREE from 'three';
import { SimulationConfig } from '../core/Config';

/**
 * Rope Constraint & Tension System
 * Simulates dynamic spring-damper tension between bull rigging and rider's wrap glove.
 * TODO UE5: Map to UPhysicsConstraintComponent linear drive / break threshold
 */
export class RopeConstraint {
  tension = 0.0;
  currentLength = 0.22;
  private prevStretch = 0.0;

  reset(config: SimulationConfig): void {
    this.tension = 0.0;
    this.currentLength = config.ropeRestLength;
    this.prevStretch = 0.0;
  }

  solve(
    handPos: THREE.Vector3,
    comPos: THREE.Vector3,
    config: SimulationConfig,
    dt: number,
    additionalTension = 0,
  ): number {
    const dist = handPos.distanceTo(comPos);
    this.currentLength = dist;
    const stretch = Math.max(0, dist - (config.ropeRestLength + 0.35));
    const stretchVel = dt > 0 ? (stretch - this.prevStretch) / dt : 0;
    this.prevStretch = stretch;

    // Spring-damper force calculation (Hooke's Law + velocity damping)
    const rawTension =
      stretch * config.ropeStiffness +
      Math.max(0, stretchVel) * config.ropeDamping * 0.25 +
      additionalTension;

    this.tension = Math.max(0, rawTension);
    return this.tension;
  }
}
