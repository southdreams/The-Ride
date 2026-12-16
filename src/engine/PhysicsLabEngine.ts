import * as THREE from 'three';
import {
  DEFAULT_CONFIG,
  DEFAULT_TUNING,
  SimulationConfig,
  TuningParameters,
} from '../core/Config';
import { EventBus } from '../core/EventBus';
import { MathUtils } from '../core/MathUtils';
import { TimeStep } from '../core/TimeStep';
import { PhysicsVisualizer } from '../debug/PhysicsVisualizer';
import { InputManager } from '../input/InputManager';
import { RiderControlSystem } from '../input/RiderControlSystem';
import { BullAIState, BullBehaviorAI } from '../physics/BullBehaviorAI';
import { BullKinematics, RidePhase } from '../physics/BullKinematics';
import { BULL_PROFILES, BullPersonality, MoveName } from '../physics/BullProfiles';
import { DangerZoneSystem } from '../physics/DangerZoneSystem';
import { LegKinematics } from '../physics/LegKinematics';
import { RiderBiomechanics } from '../physics/RiderBiomechanics';
import { RiderPressureAnalysis } from '../physics/RiderPressureAnalysis';
import { RopeConstraint } from '../physics/RopeConstraint';
import { RulesArbiter } from '../physics/RulesArbiter';
import { RiderPostureState, ScoringSystem } from '../physics/ScoringSystem';
import { CameraPreset, SceneManager, ScreenProjection } from '../render/SceneManager';

export interface CalloutProjections {
  riderCom: ScreenProjection;
  bullCom: ScreenProjection;
  ropeHand: ScreenProjection;
  bullHead: ScreenProjection;
}

export interface EngineUiSync {
  profileId?: BullPersonality;
  cameraPreset?: CameraPreset;
  toggleLabOverlay?: boolean;
}

export interface TelemetrySnapshot {
  ridePhase: RidePhase;
  tension: number;
  bullPitchDeg: number;
  bullRollDeg: number;
  bullYawDeg: number;
  bullYawRate: number;
  riderPitchDeg: number;
  relPitchDeg: number;
  freeHandClearance: number;
  headClearance: number;
  headButtWarning: boolean;
  headButtImpactActive: boolean;
  lateralGForce: number;
  accelForward: number;
  accelVertical: number;
  accelLateral: number;
  desiredLeanX: number;
  desiredLeanY: number;
  timeElapsed: number;
  qualifiedReached: boolean;
  bullScore: number;
  riderScore: number;
  totalScore: number;
  postureState: RiderPostureState;
  aiState: BullAIState;
  activeMove: MoveName;
  currentMove: MoveName;
  nextMove: MoveName;
  leftSpurPct: number;
  rightSpurPct: number;
  leftKneePct: number;
  rightKneePct: number;
  kneeSqueezePct: number;
  ropeWrapPullPct: number;
  clampingLegs: boolean;
  recoveryCooldown: number;
  focusMode: boolean;
  focusCooldown: number;
  pocketDropCooldown: number;
  lastControllerAction: string;
  stabilityPct: number;
  gripPct: number;
  fatiguePct: number;
  dangerActive: boolean;
  dangerSeverity: number;
  isDisqualified: boolean;
  isBuckedOff: boolean;
  dqReason: string;
  gamepadConnected: boolean;
  gamepadName: string;
  paused: boolean;
  timeScale: number;
  callouts: CalloutProjections;
}

const CAMERA_CYCLE: CameraPreset[] = ['broadcast', 'chute', 'side', 'overhead'];
const PROFILE_ORDER = Object.keys(BULL_PROFILES) as BullPersonality[];

const _interpBullPos = new THREE.Vector3();
const _interpBullQuat = new THREE.Quaternion();
const _interpSeatPos = new THREE.Vector3();
const _interpRiderQuat = new THREE.Quaternion();
const _bullHeadPos = new THREE.Vector3();

/**
 * Orchestrates the 120Hz fixed physics loop, Three.js chute-to-arena scene sync,
 * full Xbox Standard Gamepad actions/haptics, scoring system, and telemetry projections.
 */
export class PhysicsLabEngine {
  readonly config: SimulationConfig;
  readonly events = new EventBus();
  readonly timeStep: TimeStep;
  readonly sceneManager: SceneManager;
  readonly visualizer: PhysicsVisualizer;

  readonly bull = new BullKinematics();
  readonly rider = new RiderBiomechanics();
  readonly rope = new RopeConstraint();
  readonly legKinematics = new LegKinematics();
  readonly dangerZone = new DangerZoneSystem();
  readonly scoring = new ScoringSystem();
  readonly input = new InputManager();
  readonly controls = new RiderControlSystem();
  readonly analysis = new RiderPressureAnalysis();
  readonly behaviorAI: BullBehaviorAI;

  private onTelemetry: (snapshot: TelemetrySnapshot) => void;
  private onUiSync?: (sync: EngineUiSync) => void;
  private currentCameraPreset: CameraPreset = 'broadcast';
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private running = false;
  private lastRenderTime = performance.now();
  private lastHudPush = 0;
  private prevDangerActive = false;

  constructor(
    container: HTMLElement,
    onTelemetry: (snapshot: TelemetrySnapshot) => void,
    onContextLoss?: (lost: boolean) => void,
    onUiSync?: (sync: EngineUiSync) => void,
  ) {
    this.config = {
      ...DEFAULT_CONFIG,
      riderInertia: DEFAULT_CONFIG.riderInertia.clone(),
    };
    this.onTelemetry = onTelemetry;
    this.onUiSync = onUiSync;
    this.timeStep = new TimeStep(this.config.physicsHz);

    this.sceneManager = new SceneManager(container, this.config);
    this.sceneManager.onContextLossChange = onContextLoss;

    this.visualizer = new PhysicsVisualizer(this.config);
    this.sceneManager.scene.add(this.visualizer.group);

    this.bull.setPersonality('DustDevil');
    this.sceneManager.setBullAppearance('DustDevil');
    this.behaviorAI = new BullBehaviorAI(this.bull);
    this.behaviorAI.onMoveStarted = (moveName, aiState) => {
      this.events.emit('moveStarted', { moveName, aiState });
    };

    this.reset(true);
  }

  nodForGate(): void {
    if (this.bull.openChuteGate()) {
      this.input.rumble(0.75, 0.45, 160);
      this.pushTelemetryNow();
    }
  }

  setProfile(personality: BullPersonality): void {
    this.bull.setPersonality(personality);
    this.sceneManager.setBullAppearance(personality);
    if (this.bull.ridePhase === 'RIDING') {
      this.bull.startMove(this.bull.currentMove, true);
    }
    this.pushTelemetryNow();
  }

  updateTuning(tuning: Partial<TuningParameters>): void {
    if (tuning.frequency !== undefined) {
      this.behaviorAI.setBaseline('frequency', tuning.frequency);
    }
    if (tuning.intensity !== undefined) {
      this.behaviorAI.setBaseline('intensity', tuning.intensity);
    }
    if (tuning.spinRate !== undefined) {
      this.behaviorAI.setBaseline('spinRate', tuning.spinRate);
    }
    if (tuning.muscleStiffnessBase !== undefined) {
      this.config.muscleStiffnessBase = tuning.muscleStiffnessBase;
    }
    if (tuning.ropeStiffness !== undefined) {
      this.config.ropeStiffness = tuning.ropeStiffness;
    }
  }

  setCameraPreset(preset: CameraPreset): void {
    this.currentCameraPreset = preset;
    this.sceneManager.setCameraPreset(preset);
  }

  setDebugVectorsVisible(visible: boolean): void {
    this.visualizer.setVisible(visible);
  }

  setPaused(paused: boolean): void {
    this.timeStep.paused = paused;
    this.pushTelemetryNow();
  }

  setTimeScale(scale: number): void {
    this.timeStep.timeScale = scale;
    this.pushTelemetryNow();
  }

  reset(keepTuning = true): void {
    if (!keepTuning) {
      this.updateTuning(DEFAULT_TUNING);
    }
    this.bull.reset(keepTuning);
    this.rider.reset();
    this.rope.reset(this.config);
    this.legKinematics.reset();
    this.dangerZone.reset();
    this.scoring.reset();
    this.controls.reset();
    this.analysis.reset();
    this.behaviorAI.reset();
    this.prevDangerActive = false;
    this.timeStep.reset(performance.now());
    this.events.emit('reset', undefined);
    this.pushTelemetryNow();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.timeStep.reset(performance.now());
    this.lastRenderTime = performance.now();

    const tick = () => {
      if (!this.running) return;
      const now = performance.now();
      const renderDt = Math.min((now - this.lastRenderTime) / 1000, 0.1);
      this.lastRenderTime = now;

      const { pad, rightStickX, rightStickY } = this.input.poll(this.rider.desiredLean);

      const alpha = this.timeStep.step(now, (fixedDt) => {
        const wasEnded = this.rider.isDisqualified || this.rider.isBuckedOff;

        const cmds = this.controls.update(
          fixedDt,
          this.rider.desiredLean,
          pad,
          this.input.keys,
          rightStickX,
          rightStickY,
          this.bull.ridePhase === 'IN_CHUTE',
        );
        this.rider.clampingLegs = cmds.clampingLegs;

        if (cmds.nodGate) {
          this.bull.openChuteGate();
          this.input.rumble(0.75, 0.45, 160);
        }
        if (cmds.togglePause) {
          if (wasEnded) {
            this.reset(true);
            return;
          }
          this.timeStep.paused = !this.timeStep.paused;
        }
        if (cmds.toggleSlowMo) {
          this.timeStep.timeScale = this.timeStep.timeScale === 1 ? 0.5 : 1;
        }
        if (cmds.cycleCamera) {
          const idx = CAMERA_CYCLE.indexOf(this.currentCameraPreset);
          const nextCam = CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length];
          this.setCameraPreset(nextCam);
          this.onUiSync?.({ cameraPreset: nextCam });
        }
        if (cmds.toggleCallouts) {
          this.onUiSync?.({ toggleLabOverlay: true });
        }
        if (cmds.cycleBullDelta !== 0) {
          const idx = PROFILE_ORDER.indexOf(this.bull.personality);
          const nextProfile =
            PROFILE_ORDER[(idx + cmds.cycleBullDelta + PROFILE_ORDER.length) % PROFILE_ORDER.length];
          this.setProfile(nextProfile);
          this.onUiSync?.({ profileId: nextProfile });
        }

        this.bull.update(fixedDt);

        this.dangerZone.evaluate(this.bull, this.rider.orientation, this.config);
        if (this.dangerZone.isActive !== this.prevDangerActive) {
          this.prevDangerActive = this.dangerZone.isActive;
          this.events.emit('dangerZoneChanged', {
            active: this.dangerZone.isActive,
            severity: this.dangerZone.severity,
          });
        }

        this.rider.update(
          fixedDt,
          this.bull,
          this.rope,
          this.legKinematics,
          this.dangerZone,
          this.controls,
          this.config,
        );

        this.analysis.update(this.rider, this.rope, this.dangerZone, this.config);
        this.behaviorAI.update(fixedDt, this.analysis, this.rider);

        RulesArbiter.check(this.bull, this.rider, this.config);

        this.scoring.update(
          fixedDt,
          this.rider.timeElapsed,
          this.rider.stability,
          this.rider.grip,
          this.bull.angularVelocity.x,
          this.bull.angularVelocity.y,
          this.bull.angularVelocity.z,
          this.bull.localAcceleration.y,
          this.behaviorAI.state,
          this.bull.currentMove,
          this.controls.leftSpur,
          this.controls.rightSpur,
          this.controls.kneeSqueeze,
          this.dangerZone.isActive,
          this.rider.headButtWarning,
          this.rider.isDisqualified,
          this.rider.isBuckedOff,
        );

        // Dynamic Xbox controller haptics driven by hoof impacts, danger whip, & head-butts
        if (this.bull.ridePhase !== 'IN_CHUTE' && !this.rider.isBuckedOff && !this.rider.isDisqualified) {
          const gPulse = Math.max(0, (this.rider.lateralGForce - 0.5) * 0.35);
          const dropPulse = this.bull.localAcceleration.y < -8 ? 0.45 : 0;
          const impactPulse = this.rider.headButtImpactTimer > 0.35 ? 0.9 : 0;
          const low = Math.max(impactPulse, dropPulse, this.dangerZone.severity * 0.45);
          const high = Math.max(impactPulse * 0.7, gPulse);
          if (low > 0.14 || high > 0.14) {
            this.input.rumble(low, high, 65);
          }
        }

        if (
          !this.rider.qualifiedReached &&
          !this.rider.isDisqualified &&
          !this.rider.isBuckedOff &&
          this.rider.timeElapsed >= this.config.qualifiedRideSeconds
        ) {
          this.rider.qualifiedReached = true;
          this.input.rumble(0.8, 0.8, 220);
          this.events.emit('qualifiedRide', { timeElapsed: this.rider.timeElapsed });
        }

        if (!wasEnded && (this.rider.isDisqualified || this.rider.isBuckedOff)) {
          this.input.rumble(1.0, 0.7, 260);
          if (this.rider.isDisqualified) {
            this.events.emit('disqualified', {
              reason: this.rider.dqReason,
              timeElapsed: this.rider.timeElapsed,
            });
          } else {
            this.events.emit('buckedOff', {
              reason: this.rider.dqReason,
              timeElapsed: this.rider.timeElapsed,
            });
          }
        }
      });

      _interpBullPos.lerpVectors(this.bull.prevPosition, this.bull.position, alpha);
      _interpBullQuat.slerpQuaternions(this.bull.prevOrientation, this.bull.orientation, alpha);
      _interpSeatPos.lerpVectors(this.rider.prevSeatPosition, this.rider.seatPosition, alpha);
      _interpRiderQuat.slerpQuaternions(
        this.rider.prevOrientation,
        this.rider.orientation,
        alpha,
      );

      this.sceneManager.syncActors(
        {
          bullPos: _interpBullPos,
          bullQuat: _interpBullQuat,
          frontLegPhase: this.bull.frontLegPhase,
          hindLegPhase: this.bull.hindLegPhase,
          headWhipPitch: this.bull.headWhipPitch,
          bullYawRate: this.bull.angularVelocity.y,
          bullRoll: MathUtils.getRoll(this.bull.orientation),
          riderSeatPos: _interpSeatPos,
          riderQuat: _interpRiderQuat,
          ropeGlovePos: this.rider.ropeGlovePos,
          freeHandPos: this.rider.freeHandPos,
          clampingLegs: this.rider.clampingLegs,
          leftSpur: this.controls.leftSpur,
          rightSpur: this.controls.rightSpur,
          leftKneeLift: this.controls.leftKneeLift,
          rightKneeLift: this.controls.rightKneeLift,
          chuteGateAngle: this.bull.chuteGateAngle,
          inChute: this.bull.ridePhase === 'IN_CHUTE',
        },
        renderDt,
      );

      this.visualizer.update(
        this.rider.ropeGlovePos,
        this.rider.centerOfMass,
        this.rider.seatPosition,
        this.rider.freeHandPos,
        this.rider.desiredLean,
        this.bull.orientation,
        this.rope.tension,
        this.config.maxRopeTension,
      );

      this.sceneManager.render();

      if (
        now - this.lastHudPush >= 42 ||
        this.rider.isDisqualified ||
        this.rider.isBuckedOff
      ) {
        this.lastHudPush = now;
        this.onTelemetry(this.buildSnapshot());
      }

      this.sceneManager.scheduleNextFrame(tick, (type, id) => {
        if (type === 'raf') {
          this.rafId = id;
          this.timeoutId = null;
        } else {
          this.timeoutId = id;
          this.rafId = null;
        }
      });
    };

    tick();
  }

  private pushTelemetryNow(): void {
    this.lastHudPush = performance.now();
    this.onTelemetry(this.buildSnapshot());
  }

  buildSnapshot(): TelemetrySnapshot {
    const bullPitch = MathUtils.getPitch(this.bull.orientation);
    const bullRoll = MathUtils.getRoll(this.bull.orientation);
    const bullYaw = MathUtils.getYaw(this.bull.orientation);
    const riderPitch = MathUtils.getPitch(this.rider.orientation);
    const relPitch = riderPitch - bullPitch;

    const riderCom: ScreenProjection = { x: 50, y: 35, visible: false };
    const bullCom: ScreenProjection = { x: 50, y: 55, visible: false };
    const ropeHand: ScreenProjection = { x: 50, y: 45, visible: false };
    const bullHead: ScreenProjection = { x: 40, y: 60, visible: false };

    this.sceneManager.projectToScreen(this.rider.centerOfMass, riderCom);
    this.sceneManager.projectToScreen(this.bull.position, bullCom);
    this.sceneManager.projectToScreen(this.rider.ropeGlovePos, ropeHand);
    this.bull.getHeadWorld(_bullHeadPos);
    this.sceneManager.projectToScreen(_bullHeadPos, bullHead);

    return {
      ridePhase: this.bull.ridePhase,
      tension: Math.round(this.rope.tension),
      bullPitchDeg: bullPitch * 57.2958,
      bullRollDeg: bullRoll * 57.2958,
      bullYawDeg: bullYaw * 57.2958,
      bullYawRate: this.bull.angularVelocity.y,
      riderPitchDeg: riderPitch * 57.2958,
      relPitchDeg: relPitch * 57.2958,
      freeHandClearance: this.rider.freeHandPos.distanceTo(this.bull.position),
      headClearance: this.rider.headClearance,
      headButtWarning: this.rider.headButtWarning,
      headButtImpactActive: this.rider.headButtImpactTimer > 0.2,
      lateralGForce: this.rider.lateralGForce,
      accelForward: this.bull.localAcceleration.z,
      accelVertical: this.bull.localAcceleration.y,
      accelLateral: this.bull.localAcceleration.x,
      desiredLeanX: this.rider.desiredLean.x,
      desiredLeanY: this.rider.desiredLean.y,
      timeElapsed: this.rider.timeElapsed,
      qualifiedReached: this.rider.qualifiedReached,
      bullScore: this.scoring.bullScore,
      riderScore: this.scoring.riderScore,
      totalScore: this.scoring.totalScore,
      postureState: this.scoring.postureState,
      aiState: this.behaviorAI.state,
      activeMove: this.behaviorAI.activeMove,
      currentMove: this.bull.currentMove,
      nextMove: this.behaviorAI.nextMove,
      leftSpurPct: Math.round(this.controls.leftSpur * 100),
      rightSpurPct: Math.round(this.controls.rightSpur * 100),
      leftKneePct: Math.round(this.controls.leftKneeLift * 100),
      rightKneePct: Math.round(this.controls.rightKneeLift * 100),
      kneeSqueezePct: Math.round(this.controls.kneeSqueeze * 100),
      ropeWrapPullPct: Math.round(this.controls.ropeWrapPull * 100),
      clampingLegs: this.controls.legClamp,
      recoveryCooldown: this.controls.recoveryCooldown,
      focusMode: this.controls.focusMode,
      focusCooldown: this.controls.focusCooldown,
      pocketDropCooldown: this.controls.pocketDropCooldown,
      lastControllerAction: this.controls.lastControllerAction,
      stabilityPct: Math.round(this.rider.stability * 100),
      gripPct: Math.round(this.rider.grip * 100),
      fatiguePct: Math.round(this.rider.fatigue * 100),
      dangerActive: this.dangerZone.isActive,
      dangerSeverity: this.dangerZone.severity,
      isDisqualified: this.rider.isDisqualified,
      isBuckedOff: this.rider.isBuckedOff,
      dqReason: this.rider.dqReason,
      gamepadConnected: this.input.gamepadConnected,
      gamepadName: this.input.gamepadName,
      paused: this.timeStep.paused,
      timeScale: this.timeStep.timeScale,
      callouts: {
        riderCom,
        bullCom,
        ropeHand,
        bullHead,
      },
    };
  }

  dispose(): void {
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.timeoutId !== null) clearTimeout(this.timeoutId);
    this.visualizer.dispose();
    this.input.dispose();
    this.sceneManager.dispose();
    this.events.clear();
  }
}
