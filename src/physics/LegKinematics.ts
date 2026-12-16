import * as THREE from 'three';

const _leftFootOffset = new THREE.Vector3(-0.42, -0.35, 0.15);
const _rightFootOffset = new THREE.Vector3(0.42, -0.35, 0.15);

export interface LegKinematicsResult {
  lateralTorqueMultiplier: number;
  spinCentrifugalDamping: number;
  headButtBraceTorque: number;
  stabilityBonus: number;
  spurAverage: number;
  spurLevel: number;
  excessiveSpur: number;
  spurTension: number;
  fatigueDrain: number;
}

/**
 * Leg, Knee-Squeeze & Spur Kinematics Solver
 * - LB/RB Knee Lift & Squeeze: brings thighs/knees up and pinches flanks, creating
 *   a physical brace against forward head-butts and resisting centrifugal spin-out.
 * - LT/RT Spurs: drives left/right heels into bull's shoulders/flanks.
 * TODO UE5: Map to URiderLegKinematicsComponent
 */
export class LegKinematics {
  readonly leftSpurWorldPos = new THREE.Vector3();
  readonly rightSpurWorldPos = new THREE.Vector3();
  clampFriction = 0.0;

  reset(): void {
    this.leftSpurWorldPos.set(0, 0, 0);
    this.rightSpurWorldPos.set(0, 0, 0);
    this.clampFriction = 0.0;
  }

  solve(
    seatPosition: THREE.Vector3,
    riderOrientation: THREE.Quaternion,
    relPitch: number,
    clampingLegs: boolean,
    leftSpur: number,
    rightSpur: number,
    leftKneeLift: number,
    rightKneeLift: number,
    kneeSqueeze: number,
    maxRopeTension: number,
  ): LegKinematicsResult {
    const spurAverage = (leftSpur + rightSpur) * 0.5;
    const spurLevel = Math.max(leftSpur, rightSpur);
    const excessiveSpur = Math.max(0, spurLevel - 0.65);

    this.clampFriction = Math.min(1.0, (clampingLegs ? 0.85 : 0.3) + kneeSqueeze * 0.65);

    // Update spur contact positions around bull flank (+X = Left, -X = Right)
    _leftFootOffset.set(
      0.42 - leftKneeLift * 0.08 + leftSpur * 0.05,
      -0.35 + leftKneeLift * 0.24 + leftSpur * 0.16,
      0.15 + leftKneeLift * 0.1,
    );
    _rightFootOffset.set(
      -0.42 + rightKneeLift * 0.08 - rightSpur * 0.05,
      -0.35 + rightKneeLift * 0.24 + rightSpur * 0.16,
      0.15 + rightKneeLift * 0.1,
    );

    this.leftSpurWorldPos
      .copy(seatPosition)
      .add(_leftFootOffset.applyQuaternion(riderOrientation));
    this.rightSpurWorldPos
      .copy(seatPosition)
      .add(_rightFootOffset.applyQuaternion(riderOrientation));

    // Knee squeeze boosts lateral grip & dampens centrifugal fling in fast spins
    const insideLegBonus = clampingLegs ? 1.5 : 0.85;
    const kneeSpinGrip = kneeSqueeze * 0.85;
    const spurSupport = spurAverage * 0.2;
    const lateralTorqueMultiplier = insideLegBonus + kneeSpinGrip + spurSupport;

    // Squeezing knees tightly cuts centrifugal spin drift by up to 62%
    const spinCentrifugalDamping = 1.0 - kneeSqueeze * 0.62;

    // Raised knees physically brace the torso/chest when pitching forward toward bull hump/head
    // (negative X torque in our coordinate frame pitches the torso back upright away from bull neck)
    let headButtBraceTorque = 0;
    if (kneeSqueeze > 0.15 && relPitch > 0.18) {
      const forwardIntrusion = relPitch - 0.18;
      headButtBraceTorque = -forwardIntrusion * kneeSqueeze * 480.0;
    }

    const clampSupport = clampingLegs ? 0.03 : 0;
    const kneeStabilityBonus = kneeSqueeze * 0.095;
    const spurSupportBonus = Math.min(spurAverage, 0.55) * 0.06;
    const stabilityBonus = clampSupport + kneeStabilityBonus + spurSupportBonus;

    const spurTension = excessiveSpur * maxRopeTension * 0.22;
    const fatigueDrain =
      (clampingLegs ? 0.14 : 0) + kneeSqueeze * 0.12 + excessiveSpur * 0.15;

    return {
      lateralTorqueMultiplier,
      spinCentrifugalDamping,
      headButtBraceTorque,
      stabilityBonus,
      spurAverage,
      spurLevel,
      excessiveSpur,
      spurTension,
      fatigueDrain,
    };
  }
}
