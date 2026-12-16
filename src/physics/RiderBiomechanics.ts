import * as THREE from 'three';
import { SimulationConfig } from '../core/Config';
import { MathUtils } from '../core/MathUtils';
import { RiderControlState } from '../input/RiderControlSystem';
import { BullKinematics } from './BullKinematics';
import { DangerZoneSystem } from './DangerZoneSystem';
import { LegKinematics } from './LegKinematics';
import { RiderState } from './RigidBodyState';
import { RopeConstraint } from './RopeConstraint';

const _seatOffset = new THREE.Vector3();
const _bullAnchor = new THREE.Vector3();
const _bullHump = new THREE.Vector3();
const _bullHead = new THREE.Vector3();
const _spineVec = new THREE.Vector3();
const _headOffset = new THREE.Vector3();
const _freeArmOffset = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Rider Biomechanics & Inverted Spherical Pendulum Balance System
 * Includes 360-degree pitch/roll posture, rope tension, knee-lift spin hold,
 * and physical head-butt collision detection & knee-brace protection.
 * TODO UE5: Subclass of URigidBodyComponent with 6-DOF Physical Constraints
 */
export class RiderBiomechanics {
  readonly state = new RiderState();
  readonly seatPosition = new THREE.Vector3();
  readonly centerOfMass = new THREE.Vector3();
  readonly headWorldPos = new THREE.Vector3();
  readonly orientation = new THREE.Quaternion();
  readonly prevSeatPosition = new THREE.Vector3();
  readonly prevOrientation = new THREE.Quaternion();

  readonly angularVelocity = new THREE.Vector3();
  readonly desiredLean = new THREE.Vector2(0, 0);

  stability = 1.0;
  fatigue = 0.0;
  grip = 1.0;
  clampingLegs = false;
  lateralGForce = 0.0;

  // Head-butt protection & impact telemetry
  headClearance = 0.9;
  headButtWarning = false;
  headButtImpactTimer = 0;

  readonly ropeGlovePos = new THREE.Vector3();
  readonly freeHandPos = new THREE.Vector3();

  isDisqualified = false;
  isBuckedOff = false;
  dqReason = '';
  timeElapsed = 0.0;
  qualifiedReached = false;

  reset(): void {
    this.state.reset();
    this.seatPosition.set(0, 1.8, -7.22);
    this.prevSeatPosition.copy(this.seatPosition);
    this.centerOfMass.set(0, 2.3, -7.22);
    this.headWorldPos.set(0, 2.75, -7.14);
    this.orientation.identity();
    this.prevOrientation.identity();
    this.angularVelocity.set(0, 0, 0);
    this.desiredLean.set(0, 0);
    this.stability = 1.0;
    this.fatigue = 0.0;
    this.grip = 1.0;
    this.clampingLegs = false;
    this.lateralGForce = 0.0;
    this.headClearance = 0.9;
    this.headButtWarning = false;
    this.headButtImpactTimer = 0;
    this.ropeGlovePos.set(0, 1.7, -6.9);
    this.freeHandPos.set(0.45, 2.3, -7.22);
    this.isDisqualified = false;
    this.isBuckedOff = false;
    this.dqReason = '';
    this.timeElapsed = 0.0;
    this.qualifiedReached = false;
  }

  update(
    dt: number,
    bull: BullKinematics,
    ropeConstraint: RopeConstraint,
    legKinematics: LegKinematics,
    dangerZone: DangerZoneSystem,
    controlSystem: RiderControlState,
    config: SimulationConfig,
  ): void {
    if (this.isDisqualified || this.isBuckedOff) return;

    this.prevSeatPosition.copy(this.seatPosition);
    this.prevOrientation.copy(this.orientation);
    if (bull.ridePhase === 'RIDING') {
      this.timeElapsed += dt;
    }
    this.headButtImpactTimer = Math.max(0, this.headButtImpactTimer - dt);

    // 1. Current orientation analysis
    const riderPitch = MathUtils.getPitch(this.orientation);
    const riderRoll = MathUtils.getRoll(this.orientation);
    const riderYaw = MathUtils.getYaw(bull.orientation);

    const bullPitch = MathUtils.getPitch(bull.orientation);
    const bullRoll = MathUtils.getRoll(bull.orientation);
    const relPitch = riderPitch - bullPitch;
    const relRoll = riderRoll - bullRoll;

    // 2. Solve Leg, Knee-Squeeze & Spur Kinematics
    const legResult = legKinematics.solve(
      this.seatPosition,
      this.orientation,
      relPitch,
      this.clampingLegs,
      controlSystem.leftSpur,
      controlSystem.rightSpur,
      controlSystem.leftKneeLift,
      controlSystem.rightKneeLift,
      controlSystem.kneeSqueeze,
      config.maxRopeTension,
    );

    // 3. Muscle Fatigue accumulates from clamping/squeezing/excessive spurring, recovers when relaxed
    if (legResult.fatigueDrain > 0) {
      this.fatigue = MathUtils.clamp(
        this.fatigue + dt * legResult.fatigueDrain * 0.65,
        0,
        1.0,
      );
    } else {
      this.fatigue = MathUtils.clamp(
        this.fatigue - dt * config.fatigueRecovery * 1.15,
        0,
        1.0,
      );
    }

    // 4. Focus temporarily reduces fatigue penalty on muscular control
    const fatiguePenalty = this.fatigue * (controlSystem.focusMode ? 0.35 : 1.0);
    const currentMusclePower = THREE.MathUtils.lerp(
      config.muscleStiffnessBase,
      config.muscleStiffnessBase * 0.38,
      fatiguePenalty,
    );

    // 5. Seat tracks bull withers anchor
    bull.getRiggingAnchorWorld(_bullAnchor);
    _seatOffset.set(0, 0.16, -0.32).applyQuaternion(bull.orientation);
    this.seatPosition.copy(_bullAnchor).add(_seatOffset);

    // 6. Inverted Pendulum d'Alembert Inertial Forces + Centrifugal Spin
    const inertialTorqueX = -bull.angularVelocity.x * 2.4 + bull.linearVelocity.z * 1.6;
    const inertialTorqueZ = -bull.angularVelocity.z * 2.6 - bull.linearVelocity.x * 2.1;

    const spinSpeed = Math.abs(bull.angularVelocity.y);
    const centrifugalRoll =
      Math.sin(bullRoll || relRoll) *
      (spinSpeed * spinSpeed) *
      0.16 *
      legResult.spinCentrifugalDamping;

    // Live lateral G-force felt at rider COM
    const centripetalAccel = spinSpeed * spinSpeed * 0.55;
    const lateralRollAccel = Math.abs(bull.angularVelocity.z) * 0.45;
    this.lateralGForce = (centripetalAccel + lateralRollAccel) / Math.abs(config.gravity);

    // 7. Active Muscular Restorative Torque (Left Stick / WASD + L3 Pocket Drop)
    const pocketBias = controlSystem.pocketDropTimer > 0 ? 0.28 : 0;
    const targetRelPitch = this.desiredLean.y * 0.68 + pocketBias;
    const targetRelRoll = this.desiredLean.x * 0.58;

    const pitchError = targetRelPitch - relPitch;
    const rollError = targetRelRoll - relRoll;

    let restorativeTorqueX =
      pitchError * currentMusclePower -
      this.angularVelocity.x * 28.0 +
      legResult.headButtBraceTorque;
    let restorativeTorqueZ = rollError * currentMusclePower - this.angularVelocity.z * 28.0;

    // 8. Danger Zone Whip Multiplier (leaning back during bull dive)
    if (dangerZone.isActive && bull.ridePhase !== 'IN_CHUTE') {
      const whipImpulse = dangerZone.severity * config.whipForceMultiplier;
      restorativeTorqueX -= whipImpulse * 280.0;
      this.stability -= dangerZone.severity * dt * 0.8;
    }

    restorativeTorqueZ *= legResult.lateralTorqueMultiplier;

    // 9. Semi-Implicit Euler Integration
    const invInertiaX = 1.0 / config.riderInertia.x;
    const invInertiaZ = 1.0 / config.riderInertia.z;
    this.angularVelocity.x += (inertialTorqueX + restorativeTorqueX) * invInertiaX * dt;
    this.angularVelocity.z +=
      (inertialTorqueZ + centrifugalRoll + restorativeTorqueZ) * invInertiaZ * dt;
    this.angularVelocity.multiplyScalar(0.955);

    let newPitch = riderPitch + this.angularVelocity.x * dt;
    // Physical knee-brace cap prevents forward collapse into bull head when knees are raised
    if (controlSystem.kneeSqueeze > 0.55) {
      const maxSafePitch = bullPitch + THREE.MathUtils.lerp(0.85, 0.34, controlSystem.kneeSqueeze);
      if (newPitch > maxSafePitch) {
        newPitch = maxSafePitch;
        this.angularVelocity.x = Math.min(0, this.angularVelocity.x * 0.3);
      }
    }

    const newRoll = riderRoll + this.angularVelocity.z * dt;
    _euler.set(newPitch, riderYaw, newRoll, 'YXZ');
    this.orientation.setFromEuler(_euler);

    // 10. Update Center of Mass & Rider Head World Position
    _spineVec.set(0, config.riderTorsoLength * 0.6, 0).applyQuaternion(this.orientation);
    this.centerOfMass.copy(this.seatPosition).add(_spineVec);

    _headOffset.set(0, config.riderTorsoLength * 0.96, 0.08).applyQuaternion(this.orientation);
    this.headWorldPos.copy(this.seatPosition).add(_headOffset);

    // 11. Head-Butt Proximity & Impact Check against Bull Hump / Skull
    bull.getHumpWorld(_bullHump);
    bull.getHeadWorld(_bullHead);
    const distToHump = this.headWorldPos.distanceTo(_bullHump);
    const distToSkull = this.headWorldPos.distanceTo(_bullHead);
    this.headClearance = Math.min(distToHump, distToSkull);

    this.headButtWarning =
      bull.ridePhase !== 'IN_CHUTE' &&
      this.headClearance < 0.54 &&
      controlSystem.kneeSqueeze < 0.4;

    if (
      bull.ridePhase !== 'IN_CHUTE' &&
      this.headClearance < 0.36 &&
      controlSystem.kneeSqueeze < 0.45 &&
      this.headButtImpactTimer === 0
    ) {
      // Rider's face/helmet slams into bull's hump or horn crest!
      this.headButtImpactTimer = 0.65;
      this.angularVelocity.x -= 2.8;
      this.stability = MathUtils.clamp(this.stability - 0.26, 0, 1.0);
    }

    // 12. Solve Rope Tension Constraint (D-Pad Up tightens wrap & reduces slip)
    this.ropeGlovePos.copy(_bullAnchor).add(_seatOffset.set(0, 0.05, 0));
    const tensionForce = ropeConstraint.solve(
      this.ropeGlovePos,
      this.centerOfMass,
      config,
      dt,
      legResult.spurTension,
    );

    const wrapGuard = 1 - controlSystem.ropeWrapPull * 0.45;
    if (tensionForce > config.maxRopeTension) {
      const slip = (tensionForce - config.maxRopeTension) / config.maxRopeTension;
      this.grip = MathUtils.clamp(this.grip - slip * dt * 2.0 * wrapGuard, 0, 1.0);
    } else {
      const recoveryBoost = 0.055 + controlSystem.ropeWrapPull * 0.14;
      this.grip = MathUtils.clamp(this.grip + dt * recoveryBoost, 0, 1.0);
    }

    // 13. Update 360° Stability Index
    const totalDisplacement = Math.sqrt(relPitch * relPitch + relRoll * relRoll);
    let counterBalanceEffect = 0;
    const autoCounterDir =
      controlSystem.counterBalanceDirection !== 0
        ? controlSystem.counterBalanceDirection
        : -Math.sign(relRoll);
    if (controlSystem.counterBalanceDirection !== 0) {
      const correctDirection = -Math.sign(relRoll);
      counterBalanceEffect =
        correctDirection === Math.sign(controlSystem.counterBalanceDirection) ? 0.055 : -0.07;
    }

    const pocketBonus = controlSystem.pocketDropTimer > 0 ? 0.09 : 0;

    this.stability = MathUtils.clamp(
      1.0 -
        (totalDisplacement / 1.1) * (1.2 - this.grip * 0.4) +
        legResult.stabilityBonus +
        counterBalanceEffect +
        pocketBonus +
        controlSystem.recoveryAssist -
        (this.headButtImpactTimer > 0.35 ? 0.12 : 0),
      bull.ridePhase === 'IN_CHUTE' ? 0.85 : 0,
      1.0,
    );

    // 14. Free Hand World Position (Right Stick X/Y + natural athletic counterbalance on left +X arm)
    const armSide = autoCounterDir || 1;
    const armHeight = 0.72 + controlSystem.freeArmElevation * 0.26;
    _freeArmOffset
      .set(armSide * 0.46, armHeight, -0.08)
      .applyQuaternion(this.orientation);
    this.freeHandPos.copy(this.seatPosition).add(_freeArmOffset);

    // 15. Sync UE5-mapped RiderState struct
    this.state.body.position.copy(this.seatPosition);
    this.state.body.orientation.copy(this.orientation);
    this.state.body.angularVelocity.copy(this.angularVelocity);
    this.state.targetLean.copy(this.desiredLean);
    this.state.balanceStability = this.stability;
    this.state.fatigue = this.fatigue;
    this.state.gripIntegrity = this.grip;
    this.state.ropeHandWorldPos.copy(this.ropeGlovePos);
    this.state.freeHandWorldPos.copy(this.freeHandPos);
    this.state.insideFootPos.copy(legKinematics.leftSpurWorldPos);
    this.state.outsideFootPos.copy(legKinematics.rightSpurWorldPos);
    this.state.inDangerZone = dangerZone.isActive;
    this.state.dangerSeverity = dangerZone.severity;

    // 16. Failure Conditions (active once bull breaks out of the chute)
    if (
      bull.ridePhase !== 'IN_CHUTE' &&
      (this.stability <= 0.02 || this.grip <= 0.05)
    ) {
      this.isBuckedOff = true;
      if (this.headButtImpactTimer > 0.25) {
        this.dqReason = 'BUCKED OFF (HEAD-BUTT IMPACT — RAISE KNEES WITH LB/RB)';
      } else if (this.grip <= 0.05) {
        this.dqReason = 'BUCKED OFF (ROPE GRIP LOST UNDER TENSION)';
      } else {
        this.dqReason = 'BUCKED OFF (LOST 360° SEAT BALANCE)';
      }
      this.state.isBuckedOff = true;
      this.state.disqualificationReason = this.dqReason;
    }
  }
}
