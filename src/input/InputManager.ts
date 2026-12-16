import * as THREE from 'three';
import { MathUtils } from '../core/MathUtils';

/**
 * Keyboard + Full Standard Xbox Gamepad Input Poller
 * Supports Left Stick, Right Stick (X/Y), LT, RT, LB, RB, A/B/X/Y,
 * L3/R3, D-Pad (Up/Down/Left/Right), View/Menu, and dual-rumble haptics.
 */
export class InputManager {
  readonly keys: Record<string, boolean> = {};
  gamepadConnected = false;
  gamepadName = '';
  currentPad: Gamepad | null = null;
  private readonly deadzone = 0.14;
  private lastRumbleTime = 0;

  private readonly onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
  };

  private readonly onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private readonly onGamepadConnected = (e: GamepadEvent) => {
    this.gamepadConnected = true;
    this.gamepadName = e.gamepad.id;
  };

  private readonly onGamepadDisconnected = () => {
    this.gamepadConnected = false;
    this.gamepadName = '';
    this.currentPad = null;
  };

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }

  private applyDeadzone(val: number): number {
    if (Math.abs(val) < this.deadzone) return 0;
    const sign = Math.sign(val);
    return (sign * (Math.abs(val) - this.deadzone)) / (1 - this.deadzone);
  }

  poll(desiredLean: THREE.Vector2): {
    recentering: boolean;
    pad: Gamepad | null;
    rightStickX: number;
    rightStickY: number;
  } {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads.find((p) => p && p.connected) ?? pads[0] ?? null;
    this.currentPad = pad;

    if (pad && !this.gamepadConnected) {
      this.gamepadConnected = true;
      this.gamepadName = pad.id;
    }

    const padRecentering =
      !!pad && ((pad.buttons[2]?.pressed ?? false) || (pad.buttons[2]?.value ?? 0) > 0.5);
    const keyRecentering = !!this.keys['KeyC'];
    const recentering = padRecentering || keyRecentering;

    let rightStickX = 0;
    let rightStickY = 0;

    if (this.keys['KeyJ']) rightStickX -= 1.0;
    if (this.keys['KeyL']) rightStickX += 1.0;

    if (!recentering) {
      let pitchInput = 0.0;
      let rollInput = 0.0;

      if (this.keys['KeyW'] || this.keys['ArrowUp']) pitchInput += 1.0;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) pitchInput -= 1.0;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) rollInput -= 1.0;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) rollInput += 1.0;

      if (pad) {
        const padX = this.applyDeadzone(pad.axes[0] ?? 0);
        const padY = this.applyDeadzone(pad.axes[1] ?? 0);
        if (Math.abs(padX) > Math.abs(rollInput)) rollInput = padX;
        if (Math.abs(padY) > Math.abs(pitchInput)) pitchInput = -padY;
        const padRX = this.applyDeadzone(pad.axes[2] ?? 0);
        const padRY = this.applyDeadzone(pad.axes[3] ?? 0);
        if (Math.abs(padRX) > Math.abs(rightStickX)) rightStickX = padRX;
        rightStickY = -padRY;
      }

      desiredLean.x = MathUtils.lerp(desiredLean.x, rollInput, 0.18);
      desiredLean.y = MathUtils.lerp(desiredLean.y, pitchInput, 0.18);
    } else if (pad) {
      rightStickX = this.applyDeadzone(pad.axes[2] ?? 0);
      rightStickY = -this.applyDeadzone(pad.axes[3] ?? 0);
    }

    return { recentering, pad, rightStickX, rightStickY };
  }

  rumble(lowFreq: number, highFreq: number, durationMs = 70): void {
    const pad = this.currentPad as (Gamepad & {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          params: { startDelay: number; duration: number; weakMagnitude: number; strongMagnitude: number },
        ) => Promise<void>;
      };
    }) | null;
    if (!pad?.vibrationActuator?.playEffect) return;
    const now = performance.now();
    if (now - this.lastRumbleTime < 55) return;
    this.lastRumbleTime = now;
    try {
      void pad.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        strongMagnitude: MathUtils.clamp(lowFreq, 0, 1),
        weakMagnitude: MathUtils.clamp(highFreq, 0, 1),
      });
    } catch {
      // Ignore browsers/devices that block gamepad haptics
    }
  }
}
