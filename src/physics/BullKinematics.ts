import * as THREE from 'three';
import { DEFAULT_TUNING } from '../core/Config';
import { MathUtils } from '../core/MathUtils';
import { BullMoveLibrary } from './BullMoveLibrary';
import { BullPersonality, MoveName } from './BullProfiles';

export type RidePhase = 'IN_CHUTE' | 'GATE_RELEASE' | 'RIDING';

const _prevPos = new THREE.Vector3();
const _targetEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _targetQuat = new THREE.Quaternion();
const _offsetVec = new THREE.Vector3();

interface ActiveMoveSlot {
  name: MoveName;
  elapsed: number;
  duration: number;
  yawDirection: number;
  prevYaw: number;
}

/**
 * 6-DOF Bull Kinematics Engine
 * Starts inside the bucking chute ('IN_CHUTE'), explodes through the hinged gate on nod
 * ('GATE_RELEASE'), and transitions seamlessly into arena bucking ('RIDING') once
 * the bull's shoulders cross the chute plane.
 */
export class BullKinematics {
  readonly position = new THREE.Vector3(0, 1.2, -7.25);
  readonly orientation = new THREE.Quaternion();
  readonly linearVelocity = new THREE.Vector3();
  readonly linearAcceleration = new THREE.Vector3();
  readonly localAcceleration = new THREE.Vector3(); // x: lateral, y: vertical, z: forward
  readonly angularVelocity = new THREE.Vector3();

  private readonly prevLinearVelocity = new THREE.Vector3();

  readonly prevPosition = new THREE.Vector3(0, 1.2, -7.25);
  readonly prevOrientation = new THREE.Quaternion();

  ridePhase: RidePhase = 'IN_CHUTE';
  chuteGateAngle = 0; // 0 = closed, ~2.0 rad = swung open outward into arena
  private chuteIdleTimer = 0;
  private gateReleaseTimer = 0;

  frontLegPhase = 0;
  hindLegPhase = 0;
  headWhipPitch = 0;

  readonly moveLibrary = new BullMoveLibrary();
  currentMove: MoveName = 'BUCK';
  moveElapsed = 0;
  moveDuration = 1;
  buckTimer = 0;

  private activeSlot: ActiveMoveSlot = {
    name: 'BUCK',
    elapsed: 0,
    duration: 1.05,
    yawDirection: 0,
    prevYaw: 0,
  };
  private outgoingSlot: ActiveMoveSlot | null = null;
  private blendElapsed = 0;
  private readonly blendDuration = 0.34;

  headingYaw = 0;
  private lastSpinDirection = Math.random() < 0.5 ? -1 : 1;

  // Smoothed state for fluid inertia across move transitions
  private smoothPitch = 0;
  private smoothRoll = 0;
  private smoothHeave = 0;
  private arenaX = 0;
  private arenaZ = -7.25;

  frequency = DEFAULT_TUNING.frequency;
  intensity = DEFAULT_TUNING.intensity;
  spinRate = DEFAULT_TUNING.spinRate;
  personality: BullPersonality = 'DustDevil';

  readonly riggingAnchorOffset = new THREE.Vector3(0, 0.48, 0.35);
  readonly humpTargetOffset = new THREE.Vector3(0, 0.72, 0.65);
  readonly headTargetOffset = new THREE.Vector3(0, 0.42, 1.28);
  readonly withersPosition = new THREE.Vector3();

  setPersonality(personality: BullPersonality): void {
    this.personality = personality;
    this.moveLibrary.setProfile(personality);
  }

  openChuteGate(): boolean {
    if (this.ridePhase !== 'IN_CHUTE') return false;
    this.ridePhase = 'GATE_RELEASE';
    this.gateReleaseTimer = 0;
    return true;
  }

  reset(keepTuning = true): void {
    this.ridePhase = 'IN_CHUTE';
    this.chuteGateAngle = 0;
    this.chuteIdleTimer = 0;
    this.gateReleaseTimer = 0;
    this.arenaX = 0;
    this.arenaZ = -7.25;
    this.smoothPitch = 0;
    this.smoothRoll = 0;
    this.smoothHeave = 0;
    this.position.set(0, 1.2, -7.25);
    this.prevPosition.copy(this.position);
    this.orientation.identity();
    this.prevOrientation.identity();
    this.linearVelocity.set(0, 0, 0);
    this.prevLinearVelocity.set(0, 0, 0);
    this.linearAcceleration.set(0, 0, 0);
    this.localAcceleration.set(0, 0, 0);
    this.angularVelocity.set(0, 0, 0);
    this.frontLegPhase = 0;
    this.hindLegPhase = 0;
    this.headWhipPitch = 0;
    this.headingYaw = 0;
    this.moveElapsed = 0;
    this.buckTimer = 0;
    this.outgoingSlot = null;
    this.blendElapsed = this.blendDuration;
    this.lastSpinDirection = Math.random() < 0.5 ? -1 : 1;

    if (!keepTuning) {
      this.frequency = DEFAULT_TUNING.frequency;
      this.intensity = DEFAULT_TUNING.intensity;
      this.spinRate = DEFAULT_TUNING.spinRate;
    }

    this.startMove('BUCK', false);
    this.withersPosition.copy(this.getRiggingAnchorWorld());
  }

  startMove(moveName: MoveName, crossfade = true): void {
    const profile = this.moveLibrary.getProfile(moveName, this.personality);
    let yawDirection = 0;
    if (profile.reversal) {
      yawDirection = -this.lastSpinDirection;
    } else if (profile.yaw) {
      yawDirection = Math.sign(profile.yaw);
    }
    if (yawDirection !== 0) {
      this.lastSpinDirection = yawDirection;
    }

    if (crossfade) {
      this.outgoingSlot = { ...this.activeSlot };
      this.blendElapsed = 0;
    } else {
      this.outgoingSlot = null;
      this.blendElapsed = this.blendDuration;
    }

    const preRoll = crossfade ? profile.duration * 0.14 : 0;
    const preProgress = preRoll / profile.duration;
    const initialYawProgress = preProgress * preProgress * (3 - 2 * preProgress);
    const initialPrevYaw = profile.reversal
      ? Math.abs(profile.yaw ?? 0) * yawDirection * initialYawProgress
      : (profile.yaw ?? 0) * initialYawProgress;

    this.activeSlot = {
      name: moveName,
      elapsed: preRoll,
      duration: profile.duration,
      yawDirection,
      prevYaw: initialPrevYaw,
    };

    this.currentMove = moveName;
    this.moveElapsed = preRoll;
    this.moveDuration = profile.duration;
  }

  private sampleSlot(
    slot: ActiveMoveSlot,
    scaledDt: number,
    yawScale: number,
  ): {
    pitch: number;
    roll: number;
    heave: number;
    surge: number;
    yawDelta: number;
    frontLegPhase: number;
    hindLegPhase: number;
    headWhipPitch: number;
    shape: string;
    name: MoveName;
    progress: number;
  } {
    slot.elapsed = Math.min(slot.elapsed + scaledDt, slot.duration);
    const progress = slot.elapsed / slot.duration;
    const motion = this.moveLibrary.sample(slot.name, progress, this.personality);
    const profile = this.moveLibrary.getProfile(slot.name, this.personality);

    const yawProgress = progress * progress * (3 - 2 * progress);
    const yaw = profile.reversal
      ? Math.abs(motion.yaw) * slot.yawDirection * yawScale * yawProgress
      : motion.yaw * yawScale * yawProgress;

    const yawDelta = yaw - slot.prevYaw;
    slot.prevYaw = yaw;

    return {
      pitch: motion.pitch,
      roll: motion.roll,
      heave: motion.heave,
      surge: motion.surge,
      yawDelta,
      frontLegPhase: motion.frontLegPhase,
      hindLegPhase: motion.hindLegPhase,
      headWhipPitch: motion.headWhipPitch,
      shape: profile.shape,
      name: slot.name,
      progress,
    };
  }

  update(dt: number): void {
    if (dt <= 0) return;

    this.prevPosition.copy(this.position);
    this.prevOrientation.copy(this.orientation);
    _prevPos.copy(this.position);

    const previousPitch = MathUtils.getPitch(this.orientation);
    const previousRoll = MathUtils.getRoll(this.orientation);

    if (this.ridePhase === 'IN_CHUTE') {
      this.chuteIdleTimer += dt;
      this.chuteGateAngle = 0;

      // Restless breathing, pawing, & head-toss inside the chute before gate release
      const breath = Math.sin(this.chuteIdleTimer * 2.4);
      const stamp = Math.max(0, Math.sin(this.chuteIdleTimer * 4.2) ** 3);
      this.smoothPitch = THREE.MathUtils.damp(this.smoothPitch, breath * 0.04, 10, dt);
      this.smoothRoll = THREE.MathUtils.damp(this.smoothRoll, Math.sin(this.chuteIdleTimer * 1.7) * 0.045, 10, dt);
      this.smoothHeave = THREE.MathUtils.damp(this.smoothHeave, breath * 0.025, 10, dt);

      this.arenaX = THREE.MathUtils.damp(this.arenaX, 0, 12, dt);
      this.arenaZ = THREE.MathUtils.damp(this.arenaZ, -7.25 + stamp * 0.06, 12, dt);
      this.headingYaw = THREE.MathUtils.damp(this.headingYaw, 0, 12, dt);

      _targetEuler.set(this.smoothPitch, this.headingYaw, this.smoothRoll, 'YXZ');
      _targetQuat.setFromEuler(_targetEuler);
      this.orientation.copy(_targetQuat);
      this.position.set(this.arenaX, 1.2 + this.smoothHeave, this.arenaZ);

      this.frontLegPhase = THREE.MathUtils.damp(this.frontLegPhase, stamp * 0.25, 12, dt);
      this.hindLegPhase = THREE.MathUtils.damp(this.hindLegPhase, 0, 12, dt);
      this.headWhipPitch = THREE.MathUtils.damp(
        this.headWhipPitch,
        Math.sin(this.chuteIdleTimer * 3.1) * 0.14,
        10,
        dt,
      );

      this.linearVelocity.set(0, 0, 0);
      this.prevLinearVelocity.set(0, 0, 0);
      this.linearAcceleration.set(0, 0, 0);
      this.localAcceleration.set(0, 0, 0);
      this.angularVelocity.set(0, 0, 0);
      this.withersPosition.copy(this.getRiggingAnchorWorld());
      return;
    }

    if (this.ridePhase === 'GATE_RELEASE') {
      this.gateReleaseTimer += dt;
      this.chuteGateAngle = THREE.MathUtils.damp(this.chuteGateAngle, 2.05, 12, dt);

      // Explosive lunge out of the bucking chute across the gate plane (z = -6.0)
      const launchT = MathUtils.clamp(this.gateReleaseTimer / 0.65, 0, 1);
      const launchWave = Math.sin(Math.PI * launchT);
      const rearOutPitch = -0.34 * launchWave + 0.18 * Math.max(0, launchT - 0.55);
      const rollSway = 0.12 * Math.sin(launchT * Math.PI * 2);
      const lungeHeave = 0.28 * launchWave;

      this.smoothPitch = THREE.MathUtils.damp(this.smoothPitch, rearOutPitch, 18, dt);
      this.smoothRoll = THREE.MathUtils.damp(this.smoothRoll, rollSway, 18, dt);
      this.smoothHeave = THREE.MathUtils.damp(this.smoothHeave, lungeHeave, 18, dt);

      const exitSpeed = 4.4 * (0.45 + 0.55 * launchWave);
      this.arenaZ += exitSpeed * dt;
      this.arenaX = THREE.MathUtils.damp(this.arenaX, 0.12 * Math.sin(launchT * 4), 8, dt);

      _targetEuler.set(this.smoothPitch, this.headingYaw, this.smoothRoll, 'YXZ');
      _targetQuat.setFromEuler(_targetEuler);
      this.orientation.copy(_targetQuat);
      this.position.set(this.arenaX, 1.2 + this.smoothHeave, this.arenaZ);

      this.frontLegPhase = THREE.MathUtils.damp(this.frontLegPhase, launchWave * 0.85, 20, dt);
      this.hindLegPhase = THREE.MathUtils.damp(this.hindLegPhase, Math.max(0, launchT - 0.35) * 0.9, 20, dt);
      this.headWhipPitch = THREE.MathUtils.damp(this.headWhipPitch, -0.22 * launchWave, 18, dt);

      // Break the chute plane (shoulder at z = -5.55) -> 8.0s clock starts & AI bucking engages!
      if (this.arenaZ >= -5.55) {
        this.ridePhase = 'RIDING';
        this.startMove('BUCK', true);
      }

      this.updateKinematicsDerivatives(dt, previousPitch, previousRoll, 0);
      return;
    }

    // Standard 'RIDING' phase: keep chute gate swung open
    this.chuteGateAngle = THREE.MathUtils.damp(this.chuteGateAngle, 2.05, 8, dt);

    const timeScale = MathUtils.clamp(this.frequency / 1.8, 0.65, 1.5);
    const scaledDt = dt * timeScale;
    const yawScale = MathUtils.clamp(Math.abs(this.spinRate) / 2.2, 0.45, 1.45);

    const incoming = this.sampleSlot(this.activeSlot, scaledDt, yawScale);
    this.moveElapsed = this.activeSlot.elapsed;
    this.buckTimer = this.activeSlot.elapsed;

    // Crossfade weight (cubic smoothstep 0 -> 1 over blendDuration)
    let w = 1;
    let outSample: ReturnType<BullKinematics['sampleSlot']> | null = null;
    if (this.outgoingSlot) {
      this.blendElapsed = Math.min(this.blendElapsed + dt, this.blendDuration);
      const u = this.blendElapsed / this.blendDuration;
      w = u * u * (3 - 2 * u);
      outSample = this.sampleSlot(this.outgoingSlot, scaledDt, yawScale);
      if (u >= 1 || this.outgoingSlot.elapsed >= this.outgoingSlot.duration) {
        this.outgoingSlot = null;
      }
    }

    const blend = (a: number, b: number | undefined): number =>
      b === undefined ? a : b * (1 - w) + a * w;

    const rawPitch = blend(incoming.pitch, outSample?.pitch) * this.intensity;
    const rawRoll = blend(incoming.roll, outSample?.roll) * this.intensity;
    const rawHeave = blend(incoming.heave, outSample?.heave) * this.intensity;
    const rawFrontLeg = blend(incoming.frontLegPhase, outSample?.frontLegPhase) * this.intensity;
    const rawHindLeg = blend(incoming.hindLegPhase, outSample?.hindLegPhase) * this.intensity;
    const rawHeadWhip = blend(incoming.headWhipPitch, outSample?.headWhipPitch) * this.intensity;

    // Smooth yaw delta continuously across the crossfade
    const yawDelta = outSample
      ? outSample.yawDelta * (1 - w) + incoming.yawDelta * w
      : incoming.yawDelta;
    this.headingYaw += yawDelta;

    this.smoothPitch = THREE.MathUtils.damp(this.smoothPitch, rawPitch, 20, dt);
    this.smoothRoll = THREE.MathUtils.damp(this.smoothRoll, rawRoll, 20, dt);
    this.smoothHeave = THREE.MathUtils.damp(this.smoothHeave, rawHeave, 22, dt);

    _targetEuler.set(this.smoothPitch, this.headingYaw, this.smoothRoll, 'YXZ');
    _targetQuat.setFromEuler(_targetEuler);
    this.orientation.copy(_targetQuat);

    const sinH = Math.sin(this.headingYaw);
    const cosH = Math.cos(this.headingYaw);

    const surgeSpeed =
      blend(incoming.surge, outSample?.surge) * this.intensity * 1.4;
    let lateralSpeed = 0;
    if (incoming.shape === 'hop') {
      const dir = incoming.name.includes('LEFT') ? 1 : -1;
      lateralSpeed = dir * 1.35 * this.intensity * Math.sin(Math.PI * incoming.progress);
    } else if (incoming.shape === 'spin') {
      const spinDir = this.activeSlot.yawDirection || 1;
      lateralSpeed = spinDir * 0.65 * this.intensity;
    }

    // Gentle centering force guides the bull from chute exit toward center arena ring
    const returnX = -this.arenaX * 0.42;
    const returnZ = -this.arenaZ * 0.42;

    this.arenaX = MathUtils.clamp(
      this.arenaX + (sinH * surgeSpeed + cosH * lateralSpeed + returnX) * dt,
      -4.8,
      4.8,
    );
    this.arenaZ = MathUtils.clamp(
      this.arenaZ + (cosH * surgeSpeed - sinH * lateralSpeed + returnZ) * dt,
      -5.8,
      4.8,
    );

    const heaveY = Math.max(0.95, 1.2 + this.smoothHeave);
    this.position.set(this.arenaX, heaveY, this.arenaZ);

    this.frontLegPhase = THREE.MathUtils.damp(this.frontLegPhase, rawFrontLeg, 22, dt);
    this.hindLegPhase = THREE.MathUtils.damp(this.hindLegPhase, rawHindLeg, 22, dt);
    this.headWhipPitch = THREE.MathUtils.damp(this.headWhipPitch, rawHeadWhip, 22, dt);

    this.updateKinematicsDerivatives(dt, previousPitch, previousRoll, yawDelta);
  }

  private updateKinematicsDerivatives(
    dt: number,
    previousPitch: number,
    previousRoll: number,
    yawDelta: number,
  ): void {
    const sinH = Math.sin(this.headingYaw);
    const cosH = Math.cos(this.headingYaw);

    this.prevLinearVelocity.copy(this.linearVelocity);
    this.linearVelocity.copy(this.position).sub(_prevPos).multiplyScalar(1 / dt);
    const rawAccelX = (this.linearVelocity.x - this.prevLinearVelocity.x) / dt;
    const rawAccelY = (this.linearVelocity.y - this.prevLinearVelocity.y) / dt;
    const rawAccelZ = (this.linearVelocity.z - this.prevLinearVelocity.z) / dt;
    this.linearAcceleration.x = THREE.MathUtils.damp(this.linearAcceleration.x, rawAccelX, 12, dt);
    this.linearAcceleration.y = THREE.MathUtils.damp(this.linearAcceleration.y, rawAccelY, 12, dt);
    this.linearAcceleration.z = THREE.MathUtils.damp(this.linearAcceleration.z, rawAccelZ, 12, dt);

    this.localAcceleration.set(
      this.linearAcceleration.x * cosH - this.linearAcceleration.z * sinH,
      this.linearAcceleration.y,
      this.linearAcceleration.x * sinH + this.linearAcceleration.z * cosH,
    );

    this.angularVelocity.set(
      (this.smoothPitch - previousPitch) / dt,
      yawDelta / dt,
      (this.smoothRoll - previousRoll) / dt,
    );

    this.withersPosition.copy(this.getRiggingAnchorWorld());
  }

  getRiggingAnchorWorld(target = new THREE.Vector3()): THREE.Vector3 {
    _offsetVec.copy(this.riggingAnchorOffset).applyQuaternion(this.orientation);
    return target.copy(this.position).add(_offsetVec);
  }

  getHumpWorld(target = new THREE.Vector3()): THREE.Vector3 {
    _offsetVec.copy(this.humpTargetOffset).applyQuaternion(this.orientation);
    return target.copy(this.position).add(_offsetVec);
  }

  getHeadWorld(target = new THREE.Vector3()): THREE.Vector3 {
    _offsetVec.copy(this.headTargetOffset).applyQuaternion(this.orientation);
    return target.copy(this.position).add(_offsetVec);
  }
}
