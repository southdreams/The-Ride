import * as THREE from 'three';
import { MathUtils } from '../core/MathUtils';

/**
 * Keyboard + Analog Gamepad Input Poller
 * Left Stick (axes 0, 1) or WASD/Arrows controls rider body lean.
 */
export class InputManager {
  readonly keys: Record<string, boolean> = {};
  gamepadConnected = false;
  gamepadName = '';
  currentPad: Gamepad | null = null;
  private readonly deadzone = 0.14;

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
  } {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0] ?? null;
    this.currentPad = pad;

    const padRecentering =
      !!pad && ((pad.buttons[2]?.pressed ?? false) || (pad.buttons[2]?.value ?? 0) > 0.5);
    const keyRecentering = !!this.keys['KeyC'];
    const recentering = padRecentering || keyRecentering;

    let rightStickX = 0;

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
        rightStickX = this.applyDeadzone(pad.axes[2] ?? 0);
      }

      desiredLean.x = MathUtils.lerp(desiredLean.x, rollInput, 0.18);
      desiredLean.y = MathUtils.lerp(desiredLean.y, pitchInput, 0.18);
    }

    return { recentering, pad, rightStickX };
  }
}
