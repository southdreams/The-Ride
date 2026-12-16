import { SimulationConfig } from '../core/Config';
import { BullKinematics } from './BullKinematics';
import { RiderBiomechanics } from './RiderBiomechanics';

/**
 * Collision & Disqualification Arbiter
 * Monitors Free Hand proximity sphere against bull hull.
 */
export class RulesArbiter {
  static check(bull: BullKinematics, rider: RiderBiomechanics, config: SimulationConfig): void {
    if (bull.ridePhase === 'IN_CHUTE' || rider.isDisqualified || rider.isBuckedOff) return;

    const distToBull = rider.freeHandPos.distanceTo(bull.position);
    if (distToBull < config.bullCollisionRadius + config.freeHandProximityThreshold) {
      rider.isDisqualified = true;
      rider.dqReason = 'DISQUALIFIED: FREE HAND CONTACT WITH BULL';
      rider.state.isDisqualified = true;
      rider.state.disqualificationReason = rider.dqReason;
    }
  }
}
