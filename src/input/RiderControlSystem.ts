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
  counterBalanceDirection: number;
  recoveryAssist: number;
  focusDuration: number;
}

/**
 * Translates gamepad and keyboard inputs into rider biomechanics controls:
 * - Left Stick / WASD: Body weight & torso lean
 * - LT / Q: Left spur drive
 * - RT / E: Right spur drive
 * - LB / Z (or Space for both): Left knee up & squeeze
 * - RB / X (or Space for both): Right knee up & squeeze
 * - A / V: Full leg clamp
 * - B / R: Recovery boost
 * - X / C: Recenter torso
 * - Y / F: Focus mode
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
  counterBalanceDirection = 0;
  recoveryAssist = 0;
  focusDuration = 0;

  private prevRecoveryPressed = false;
  private prevFocusPressed = false;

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
    this.counterBalanceDirection = 0;
    this.recoveryAssist = 0;
    this.focusDuration = 0;
    this.prevRecoveryPressed = false;
    this.prevFocusPressed = false;
  }

  private readButton(pad: Gamepad | null, index: number): number {
    const button = pad?.buttons?.[index];
    if (!button) return 0;
    const raw = typeof button.value === 'number' ? button.value : button.pressed ? 1 : 0;
    return MathUtils.clamp(raw, 0, 1);
  }

  triggerRecovery(): void {
    if (this.recoveryCooldown === 0) {
      this.recoveryAssist = 0.14;
      this.recoveryCooldown = 10;
    }
  }

  triggerFocus(): void {
    if (this.focusCooldown === 0) {
      this.focusMode = true;
      this.focusDuration = 4;
      this.focusCooldown = 14;
    }
  }

  update(
    dt: number,
    desiredLean: THREE.Vector2,
    pad: Gamepad | null,
    keys: Record<string, boolean>,
    rightStickX = 0,
  ): { clampingLegs: boolean } {
    this.recoveryCooldown = Math.max(0, this.recoveryCooldown - dt);
    this.focusCooldown = Math.max(0, this.focusCooldown - dt);
    this.recoveryAssist = Math.max(0, this.recoveryAssist - dt * 0.12);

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
      Math.max(padLeftSpur, keys['KeyQ'] ? 0.9 : 0),
      Math.min(1, dt * 18),
    );
    this.rightSpur = MathUtils.lerp(
      this.rightSpur,
      Math.max(padRightSpur, keys['KeyE'] ? 0.9 : 0),
      Math.min(1, dt * 18),
    );

    // Knees Up & Squeeze: LB (button 4) / Z, RB (button 5) / X, or Space / Shift for both
    const bothKneesKey = !!keys['Space'] || !!keys['ShiftLeft'] || !!keys['ShiftRight'];
    const leftKneeTarget =
      this.readButton(pad, 4) > 0.5 || !!keys['KeyZ'] || bothKneesKey ? 1.0 : 0.0;
    const rightKneeTarget =
      this.readButton(pad, 5) > 0.5 || !!keys['KeyX'] || bothKneesKey ? 1.0 : 0.0;

    const kneeRamp = Math.min(1, dt * 14);
    this.leftKneeLift = MathUtils.lerp(this.leftKneeLift, leftKneeTarget, kneeRamp);
    this.rightKneeLift = MathUtils.lerp(this.rightKneeLift, rightKneeTarget, kneeRamp);
    this.kneeSqueeze = (this.leftKneeLift + this.rightKneeLift) * 0.5;

    // Full leg clamp: Gamepad A (button 0) or V (or squeezing knees strongly also engages clamp)
    this.legClamp = !!keys['KeyV'] || this.readButton(pad, 0) > 0.5;

    // Optional Right Stick X for manual free-arm counterbalance
    this.counterBalanceDirection =
      Math.abs(rightStickX) > 0.2 ? Math.sign(rightStickX) : 0;

    // Recenter: Gamepad X (button 2) or Keyboard C
    if (this.readButton(pad, 2) > 0.5 || keys['KeyC']) {
      const recenterAmount = Math.min(1, dt * 1.8);
      desiredLean.x = MathUtils.lerp(desiredLean.x, 0, recenterAmount);
      desiredLean.y = MathUtils.lerp(desiredLean.y, 0, recenterAmount);
    }

    // Recovery boost: Gamepad B (button 1) or Keyboard R
    const recoveryPressed = this.readButton(pad, 1) > 0.5 || !!keys['KeyR'];
    if (recoveryPressed && !this.prevRecoveryPressed) {
      this.triggerRecovery();
    }
    this.prevRecoveryPressed = recoveryPressed;

    // Focus mode: Gamepad Y (button 3) or Keyboard F
    const focusPressed = this.readButton(pad, 3) > 0.5 || !!keys['KeyF'];
    if (focusPressed && !this.prevFocusPressed) {
      this.triggerFocus();
    }
    this.prevFocusPressed = focusPressed;

    return { clampingLegs: this.legClamp || this.kneeSqueeze > 0.55 };
  }
}
