/**
 * Fixed-step physics accumulator loop (120Hz) with spiral-of-death clamping
 * and render interpolation alpha.
 */
export class TimeStep {
  readonly fixedDt: number;
  private accumulator = 0;
  private lastTime = 0;
  timeScale = 1.0;
  paused = false;

  constructor(physicsHz = 120) {
    this.fixedDt = 1 / physicsHz;
    this.lastTime = performance.now();
  }

  reset(now = performance.now()): void {
    this.accumulator = 0;
    this.lastTime = now;
  }

  /**
   * Advances the accumulator and invokes stepFn for each fixed physics tick.
   * Returns the normalized interpolation alpha [0, 1).
   */
  step(now: number, stepFn: (dt: number) => void): number {
    const rawDt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (!this.paused && this.timeScale > 0) {
      this.accumulator += rawDt * this.timeScale;
      let substeps = 0;
      const maxSubsteps = 16;

      while (this.accumulator >= this.fixedDt && substeps < maxSubsteps) {
        stepFn(this.fixedDt);
        this.accumulator -= this.fixedDt;
        substeps++;
      }

      if (substeps >= maxSubsteps) {
        this.accumulator = 0;
      }
    }

    return this.accumulator / this.fixedDt;
  }
}
