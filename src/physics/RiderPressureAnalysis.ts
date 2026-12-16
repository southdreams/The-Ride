import { SimulationConfig } from '../core/Config';
import { DangerZoneSystem } from './DangerZoneSystem';
import { RiderBiomechanics } from './RiderBiomechanics';
import { RopeConstraint } from './RopeConstraint';

/**
 * Evaluates rider directional bias and throw vulnerability for Bull AI.
 */
export class RiderPressureAnalysis {
  leftBias = 0;
  rightBias = 0;
  forwardBias = 0;
  backwardBias = 0;
  throwOpportunity = 0;

  reset(): void {
    this.leftBias = 0;
    this.rightBias = 0;
    this.forwardBias = 0;
    this.backwardBias = 0;
    this.throwOpportunity = 0;
  }

  update(
    rider: RiderBiomechanics,
    rope: RopeConstraint,
    dangerZone: DangerZoneSystem,
    config: SimulationConfig,
  ): void {
    this.leftBias = Math.max(0, -rider.desiredLean.x);
    this.rightBias = Math.max(0, rider.desiredLean.x);
    this.forwardBias = Math.max(0, rider.desiredLean.y);
    this.backwardBias = Math.max(0, -rider.desiredLean.y);

    this.throwOpportunity =
      (1 - rider.stability) * 0.5 +
      rider.fatigue * 0.2 +
      (rope.tension / config.maxRopeTension) * 0.2 +
      (dangerZone.isActive ? 0.1 : 0);
  }
}
