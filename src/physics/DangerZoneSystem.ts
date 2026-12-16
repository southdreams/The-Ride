import { SimulationConfig } from '../core/Config';
import { MathUtils } from '../core/MathUtils';
import { BullKinematics } from './BullKinematics';

/**
 * Lean-Back Danger Zone System
 * Evaluates rider spine relative to bull buck trajectory. Leaning back
 * while the bull drops creates a massive lever-arm whipping ejection.
 */
export class DangerZoneSystem {
  isActive = false;
  severity = 0.0;

  reset(): void {
    this.isActive = false;
    this.severity = 0.0;
  }

  evaluate(bull: BullKinematics, riderOrientation: THREE.Quaternion, config: SimulationConfig): void {
    const bullPitch = MathUtils.getPitch(bull.orientation);
    const riderPitch = MathUtils.getPitch(riderOrientation);
    const relPitch = riderPitch - bullPitch;

    if (
      bullPitch > config.dangerBullDiveThreshold &&
      relPitch < config.dangerBackPitchThreshold
    ) {
      this.isActive = true;
      const diveMagnitude = Math.abs(bullPitch - config.dangerBullDiveThreshold);
      const leanMagnitude = Math.abs(relPitch - config.dangerBackPitchThreshold);
      this.severity = MathUtils.clamp((diveMagnitude + leanMagnitude) * 2.0, 0, 1.0);
    } else {
      this.isActive = false;
      this.severity = 0.0;
    }
  }
}

import * as THREE from 'three';
