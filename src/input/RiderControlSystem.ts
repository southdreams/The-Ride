import * as THREE from 'three';
import { MathUtils } from '../core/MathUtils';

export interface RiderControlState {
  leftSpur: number;
  rightSpur: number;
  leftKneeLift: number;
  rightKneeLift: number;
  kneeSqueeze: number;
  legClamp: boolean;
  focusMode: boolean;
  recoveryCooldown: number;
  focusCooldown: number;
  pocketDropCooldown: number;
  pocketDropTimer: number;
  ropeWrapPull: number;
  counterBalanceDirection: number;
  freeArmElevation: number;
  recoveryAssist: number;
  focusDuration: number;
  lastControllerAction: string;
}

export interface ControlStepCommands {
  clampingLegs: boolean;
  nodGate: boolean;
  togglePause: boolean;
  toggleSlowMo: boolean;
  cycleCamera: boolean;
  toggleCallouts: boolean;
  cycleBullDelta: -1 | 0 | 1;
}

/**
 * Full Xbox Standard Gamepad & Keyboard Control System:
 * - Left Stick / WASD: 360° Torso lean
 * - Right Stick X/Y / J,L: Free-arm counterbalance whip & height
 * - LT [6] / Q: Left spur sweep
 * - RT [7] / E: Right spur sweep
 * - LB [4] / Z: Left knee up & squeeze
 * - RB [5] / X: Right knee up & squeeze (Space = both)
 * - A [0] / Enter: Nod for Gate (in chute) / Full Dual-Knee Clamp (in ride, or V)
 * - B [1] / R: Recovery snap
 * - X [2] / C: Quick recenter
 * - Y [3] / F: Adrenaline Focus mode
 * - View [8] / Tab: Toggle 3D Vectors & Callouts
 * - Menu [9] / P: Pause / Resume
 * - L3 [10] / Shift: Pocket Drop (deep hip tuck & seat drive)
 * - R3 [11] / T: Cycle Camera Preset
 * - D-Pad Up [12] / 1: Pull Rope Wrap Tighter
 * - D-Pad Down [13] / 2: Toggle 0.5x Slow-Mo
 * - D-Pad Left [14] / [ & Right [15] / ]: Switch Bull Profile
 */
export class RiderControlSystem implements RiderControlState {
  leftSpur = 0;
  rightSpur = 0;
  leftKneeLift = 0;
  rightKneeLift = 0;
  kneeSqueeze = 0;
  legClamp = false;
  focusMode = false;
  recoveryCooldown = 0;
  focusCooldown = 0;
  pocketDropCooldown = 0;
  pocketDropTimer = 0;
  ropeWrapPull = 0;
  counterBalanceDirection = 0;
  freeArmElevation = 0;
  recoveryAssist = 0;
  focusDuration = 0;
  lastControllerAction = '';

  private prevNodPressed = false;
  private prevRecoveryPressed = false;
  private prevFocusPressed = false;
  private prevPausePressed = false;
  private prevSlowMoPressed = false;
  private prevCameraPressed = false;
  private prevCalloutsPressed = false;
  private prevL3Pressed = false;
  private prevDLeftPressed = false;
  private prevDRightPressed = false;
  private actionBadgeTimer = 0;

  reset(): void {
    this.leftSpur = 0;
    this.rightSpur = 0;
    this.leftKneeLift = 0;
    this.rightKneeLift = 0;
    this.kneeSqueeze = 0;
    this.legClamp = false;
    this.focusMode = false;
    this.recoveryCooldown = 0;
    this.focusCooldown = 0;
    this.pocketDropCooldown = 0;
    this.pocketDropTimer = 0;
    this.ropeWrapPull = 0;
    this.counterBalanceDirection = 0;
    this.freeArmElevation = 0;
    this.recoveryAssist = 0;
    this.focusDuration = 0;
    this.lastControllerAction = '';
    this.prevNodPressed = false;
    this.prevRecoveryPressed = false;
    this.prevFocusPressed = false;
    this.prevPausePressed = false;
    this.prevSlowMoPressed = false;
    this.prevCameraPressed = false;
    this.prevCalloutsPressed = false;
    this.prevL3Pressed = false;
    this.prevDLeftPressed = false;
    this.prevDRightPressed = false;
    this.actionBadgeTimer = 0;
  }

  private readButton(pad: Gamepad | null, index: number): number {
    const button = pad?.buttons?.[index];
    if (!button) return 0;
    const raw = typeof button.value === 'number' ? button.value : button.pressed ? 1 : 0;
    return MathUtils.clamp(raw, 0, 1);
  }

  private setBadge(label: string): void {
    this.lastControllerAction = label;
    this.actionBadgeTimer = 1.6;
  }

  triggerRecovery(): void {
    if (this.recoveryCooldown === 0) {
      this.recoveryAssist = 0.14;
      this.recoveryCooldown = 10;
      this.setBadge('B: Recovery Snap');
    }
  }

  triggerFocus(): void {
    if (this.focusCooldown === 0) {
      this.focusMode = true;
      this.focusDuration = 4;
      this.focusCooldown = 14;
      this.setBadge('Y: Focus Mode');
    }
  }

  triggerPocketDrop(): void {
    if (this.pocketDropCooldown === 0) {
      this.pocketDropTimer = 0.55;
      this.pocketDropCooldown = 2.5;
      this.setBadge('L3: Pocket Drop');
    }
  }

  update(
    dt: number,
    desiredLean: THREE.Vector2,
    pad: Gamepad | null,
    keys: Record<string, boolean>,
    rightStickX = 0,
    rightStickY = 0,
    inChute = false,
  ): ControlStepCommands {
    this.recoveryCooldown = Math.max(0, this.recoveryCooldown - dt);
    this.focusCooldown = Math.max(0, this.focusCooldown - dt);
    this.pocketDropCooldown = Math.max(0, this.pocketDropCooldown - dt);
    this.pocketDropTimer = Math.max(0, this.pocketDropTimer - dt);
    this.recoveryAssist = Math.max(0, this.recoveryAssist - dt * 0.12);

    if (this.actionBadgeTimer > 0) {
      this.actionBadgeTimer = Math.max(0, this.actionBadgeTimer - dt);
      if (this.actionBadgeTimer === 0) {
        this.lastControllerAction = '';
      }
    }

    if (this.focusMode) {
      this.focusDuration = Math.max(0, this.focusDuration - dt);
      if (this.focusDuration === 0) {
        this.focusMode = false;
      }
    }

    // Spurs: Left Trigger (LT = button 6) / Q, Right Trigger (RT = button 7) / E
    const padLeftSpur = this.readButton(pad, 6);
    const padRightSpur = this.readButton(pad, 7);
    this.leftSpur = MathUtils.lerp(
      this.leftSpur,
      Math.max(padLeftSpur, keys['KeyQ'] ? 0.92 : 0),
      Math.min(1, dt * 18),
    );
    this.rightSpur = MathUtils.lerp(
      this.rightSpur,
      Math.max(padRightSpur, keys['KeyE'] ? 0.92 : 0),
      Math.min(1, dt * 18),
    );

    // Knees Up & Squeeze: LB [4] / Z, RB [5] / X, or Space for both
    const bothKneesKey = !!keys['Space'];
    const leftKneeTarget =
      this.readButton(pad, 4) > 0.5 || !!keys['KeyZ'] || bothKneesKey ? 1.0 : 0.0;
    const rightKneeTarget =
      this.readButton(pad, 5) > 0.5 || !!keys['KeyX'] || bothKneesKey ? 1.0 : 0.0;

    const kneeRamp = Math.min(1, dt * 14);
    this.leftKneeLift = MathUtils.lerp(this.leftKneeLift, leftKneeTarget, kneeRamp);
    this.rightKneeLift = MathUtils.lerp(this.rightKneeLift, rightKneeTarget, kneeRamp);
    this.kneeSqueeze = (this.leftKneeLift + this.rightKneeLift) * 0.5;

    // A [0]: Nod for Gate while in chute; Full Leg Clamp during ride
    const aPressed = this.readButton(pad, 0) > 0.5;
    const enterPressed = !!keys['Enter'];
    const nodRaw = inChute ? aPressed || enterPressed || !!keys['Space'] : false;
    const nodGate = nodRaw && !this.prevNodPressed;
    this.prevNodPressed = nodRaw;
    if (nodGate) {
      this.setBadge('A: Nod for Gate');
    }

    this.legClamp = !!keys['KeyV'] || (!inChute && aPressed);

    // Right Stick X & Y: Free-arm Counterbalance Whip & Elevation
    this.counterBalanceDirection =
      Math.abs(rightStickX) > 0.18 ? MathUtils.clamp(rightStickX, -1, 1) : 0;
    this.freeArmElevation = MathUtils.lerp(
      this.freeArmElevation,
      MathUtils.clamp(rightStickY, -1, 1),
      Math.min(1, dt * 12),
    );

    // X [2] / C: Quick Recenter Torso
    if (this.readButton(pad, 2) > 0.5 || keys['KeyC']) {
      const recenterAmount = Math.min(1, dt * 2.2);
      desiredLean.x = MathUtils.lerp(desiredLean.x, 0, recenterAmount);
      desiredLean.y = MathUtils.lerp(desiredLean.y, 0, recenterAmount);
    }

    // B [1] / R: Recovery Boost
    const recoveryPressed = this.readButton(pad, 1) > 0.5 || !!keys['KeyR'];
    if (recoveryPressed && !this.prevRecoveryPressed) {
      this.triggerRecovery();
    }
    this.prevRecoveryPressed = recoveryPressed;

    // Y [3] / F: Focus Mode
    const focusPressed = this.readButton(pad, 3) > 0.5 || !!keys['KeyF'];
    if (focusPressed && !this.prevFocusPressed) {
      this.triggerFocus();
    }
    this.prevFocusPressed = focusPressed;

    // L3 [10] / Shift: Pocket Drop (pull hips forward into bull rigging pocket)
    const l3Pressed =
      this.readButton(pad, 10) > 0.5 || !!keys['ShiftLeft'] || !!keys['ShiftRight'];
    if (l3Pressed && !this.prevL3Pressed) {
      this.triggerPocketDrop();
    }
    this.prevL3Pressed = l3Pressed;

    // D-Pad Up [12] / Digit1: Pull Rope Wrap Tighter
    const dUpPressed = this.readButton(pad, 12) > 0.5 || !!keys['Digit1'];
    this.ropeWrapPull = MathUtils.lerp(
      this.ropeWrapPull,
      dUpPressed ? 1.0 : 0.0,
      Math.min(1, dt * 14),
    );

    // R3 [11] / T: Cycle Camera Preset
    const r3Pressed = this.readButton(pad, 11) > 0.5 || !!keys['KeyT'];
    const cycleCamera = r3Pressed && !this.prevCameraPressed;
    this.prevCameraPressed = r3Pressed;
    if (cycleCamera) this.setBadge('R3: Camera Angle');

    // View [8] / Tab: Toggle 3D Vectors & Callouts
    const viewPressed = this.readButton(pad, 8) > 0.5 || !!keys['Tab'];
    const toggleCallouts = viewPressed && !this.prevCalloutsPressed;
    this.prevCalloutsPressed = viewPressed;
    if (toggleCallouts) this.setBadge('View: Toggle Lab');

    // Menu [9] / P: Pause / Resume
    const menuPressed = this.readButton(pad, 9) > 0.5 || !!keys['KeyP'];
    const togglePause = menuPressed && !this.prevPausePressed;
    this.prevPausePressed = menuPressed;

    // D-Pad Down [13] / Digit2: Slow-Mo Toggle
    const dDownPressed = this.readButton(pad, 13) > 0.5 || !!keys['Digit2'];
    const toggleSlowMo = dDownPressed && !this.prevSlowMoPressed;
    this.prevSlowMoPressed = dDownPressed;
    if (toggleSlowMo) this.setBadge('D-Down: Slow-Mo');

    // D-Pad Left [14] / Right [15]: Cycle Bull Profile
    const dLeftPressed = this.readButton(pad, 14) > 0.5 || !!keys['BracketLeft'];
    const dRightPressed = this.readButton(pad, 15) > 0.5 || !!keys['BracketRight'];
    let cycleBullDelta: -1 | 0 | 1 = 0;
    if (dLeftPressed && !this.prevDLeftPressed) {
      cycleBullDelta = -1;
      this.setBadge('D-Left: Prev Bull');
    } else if (dRightPressed && !this.prevDRightPressed) {
      cycleBullDelta = 1;
      this.setBadge('D-Right: Next Bull');
    }
    this.prevDLeftPressed = dLeftPressed;
    this.prevDRightPressed = dRightPressed;

    return {
      clampingLegs: this.legClamp || this.kneeSqueeze > 0.55,
      nodGate,
      togglePause,
      toggleSlowMo,
      cycleCamera,
      toggleCallouts,
      cycleBullDelta,
    };
  }
}
