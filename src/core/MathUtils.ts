import * as THREE from 'three';

const _eulerScratch = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Vector / Quaternion math, dampeners, and angle extraction helpers.
 * Uses module-level scratch Euler to prevent per-frame GC allocations.
 */
export class MathUtils {
  static clamp(val: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, val));
  }

  static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  static damp(a: number, b: number, lambda: number, dt: number): number {
    return THREE.MathUtils.damp(a, b, lambda, dt);
  }

  static getPitch(quat: THREE.Quaternion): number {
    _eulerScratch.setFromQuaternion(quat, 'YXZ');
    return _eulerScratch.x;
  }

  static getRoll(quat: THREE.Quaternion): number {
    _eulerScratch.setFromQuaternion(quat, 'YXZ');
    return _eulerScratch.z;
  }

  static getYaw(quat: THREE.Quaternion): number {
    _eulerScratch.setFromQuaternion(quat, 'YXZ');
    return _eulerScratch.y;
  }
}
