import * as THREE from 'three';

/**
 * Simulation & Biomechanical Tuning Configuration
 * TODO UE5: Convert to UDeveloperSettings / DataTable (DT_RodeoTuningParams)
 */
export interface SimulationConfig {
  physicsHz: number;
  fixedDt: number;
  gravity: number;
  qualifiedRideSeconds: number;

  // Rider Body Physical Dimensions & Constraints
  riderMass: number;
  riderInertia: THREE.Vector3;
  riderTorsoLength: number;
  maxRopeTension: number;
  ropeRestLength: number;
  ropeStiffness: number;
  ropeDamping: number;

  // Danger Zone Thresholds (Lean-Back Envelope)
  dangerBackPitchThreshold: number;
  dangerBullDiveThreshold: number;
  whipForceMultiplier: number;

  // Free hand collision sphere
  freeHandProximityThreshold: number;
  bullCollisionRadius: number;

  // Recovery & Fatigue
  fatigueRate: number;
  fatigueRecovery: number;
  muscleStiffnessBase: number;
}

export const DEFAULT_CONFIG: SimulationConfig = {
  physicsHz: 120,
  fixedDt: 1 / 120,
  gravity: -9.81,
  qualifiedRideSeconds: 8.0,

  riderMass: 75.0,
  riderInertia: new THREE.Vector3(12.0, 14.0, 8.0),
  riderTorsoLength: 0.9,
  maxRopeTension: 3200.0,
  ropeRestLength: 0.22,
  ropeStiffness: 2200.0,
  ropeDamping: 140.0,

  dangerBackPitchThreshold: -0.26,
  dangerBullDiveThreshold: 0.2,
  whipForceMultiplier: 3.8,

  freeHandProximityThreshold: 0.16,
  bullCollisionRadius: 0.65,

  fatigueRate: 0.08,
  fatigueRecovery: 0.04,
  muscleStiffnessBase: 350.0,
};

export interface TuningParameters {
  frequency: number;
  intensity: number;
  spinRate: number;
  muscleStiffnessBase: number;
  ropeStiffness: number;
}

export const DEFAULT_TUNING: TuningParameters = {
  frequency: 1.8,
  intensity: 1.2,
  spinRate: 2.2,
  muscleStiffnessBase: 350.0,
  ropeStiffness: 2200.0,
};
