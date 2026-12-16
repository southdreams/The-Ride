import { MathUtils } from '../core/MathUtils';
import { BullAIState } from './BullBehaviorAI';
import { MoveName } from './BullProfiles';

export type RiderPostureState = 'GOOD' | 'STRETCHED' | 'OFF_BALANCE' | 'FALLING';

/**
 * Real-time PBR-style 100-point scoring system (50 Bull + 50 Rider)
 * and 4-stage Rider Posture classification.
 */
export class ScoringSystem {
  bullScore = 22.0;
  riderScore = 25.0;
  totalScore = 47.0;
  postureState: RiderPostureState = 'GOOD';

  private bullIntensityIntegral = 0;
  private riderControlIntegral = 0;
  private spurBonusIntegral = 0;
  private elapsedScored = 0;

  reset(): void {
    this.bullScore = 22.0;
    this.riderScore = 25.0;
    this.totalScore = 47.0;
    this.postureState = 'GOOD';
    this.bullIntensityIntegral = 0;
    this.riderControlIntegral = 0;
    this.spurBonusIntegral = 0;
    this.elapsedScored = 0;
  }

  update(
    dt: number,
    timeElapsed: number,
    stability: number,
    grip: number,
    bullPitchVel: number,
    bullYawRate: number,
    bullRollVel: number,
    verticalAccel: number,
    aiState: BullAIState,
    currentMove: MoveName,
    leftSpur: number,
    rightSpur: number,
    kneeSqueeze: number,
    dangerActive: boolean,
    headButtWarning: boolean,
    isDisqualified: boolean,
    isBuckedOff: boolean,
  ): void {
    if (isDisqualified || isBuckedOff) {
      this.postureState = 'FALLING';
      if (isDisqualified) {
        this.riderScore = 0;
      }
      this.totalScore = Math.round((this.bullScore + this.riderScore) * 10) / 10;
      return;
    }

    if (timeElapsed <= 0.001) {
      this.postureState = 'GOOD';
      return;
    }

    // Classify 4-stage Rider Posture State
    if (stability < 0.25 || grip < 0.25) {
      this.postureState = 'FALLING';
    } else if (stability < 0.52 || dangerActive || headButtWarning) {
      this.postureState = 'OFF_BALANCE';
    } else if (stability < 0.78) {
      this.postureState = 'STRETCHED';
    } else {
      this.postureState = 'GOOD';
    }

    this.elapsedScored += dt;

    // 1. Bull Score (out of 50): rewards explosiveness, spin speed, vertical drop, & move difficulty
    const angularPower =
      Math.abs(bullPitchVel) * 0.28 +
      Math.abs(bullYawRate) * 0.34 +
      Math.abs(bullRollVel) * 0.24 +
      Math.min(1.5, Math.abs(verticalAccel) / 12);

    const moveDifficulty =
      currentMove === 'SPIN_REVERSAL' || currentMove === 'HARD_KICK'
        ? 1.25
        : currentMove === 'HIGH_JUMP' || currentMove === 'DOUBLE_BUCK'
          ? 1.15
          : 1.0;

    const aiBonus =
      aiState === 'FINISH'
        ? 1.25
        : aiState === 'ATTACK'
          ? 1.12
          : aiState === 'PRESSURE'
            ? 1.0
            : 0.85;

    const instantBullRate = MathUtils.clamp(angularPower * moveDifficulty * aiBonus, 0.35, 2.2);
    this.bullIntensityIntegral += instantBullRate * dt;

    const avgBullRate = this.bullIntensityIntegral / Math.max(0.25, this.elapsedScored);
    const targetBullScore = MathUtils.clamp(19.5 + avgBullRate * 14.2, 16, 49.5);
    this.bullScore = MathUtils.lerp(this.bullScore, targetBullScore, Math.min(1, dt * 2.5));

    // 2. Rider Score (out of 50): rewards balance control, rhythmic spurring, & knee-brace survival
    const spurAction = (leftSpur + rightSpur) * 0.5;
    const spurStyle = spurAction > 0.2 && stability > 0.45 ? spurAction * 0.35 : 0;
    const spinSaveBonus =
      Math.abs(bullYawRate) > 1.8 && kneeSqueeze > 0.35 ? 0.28 : 0;

    const instantRiderQuality = MathUtils.clamp(
      stability * 0.75 + grip * 0.25 + spinSaveBonus - (dangerActive ? 0.15 : 0),
      0.1,
      1.3,
    );

    this.riderControlIntegral += instantRiderQuality * dt;
    this.spurBonusIntegral += spurStyle * dt;

    const avgRiderQuality = this.riderControlIntegral / Math.max(0.25, this.elapsedScored);
    const spurScoreBonus = Math.min(6.5, (this.spurBonusIntegral / Math.max(0.5, timeElapsed)) * 18);
    const targetRiderScore = MathUtils.clamp(
      17.0 + avgRiderQuality * 25.0 + spurScoreBonus,
      10,
      49.5,
    );
    this.riderScore = MathUtils.lerp(this.riderScore, targetRiderScore, Math.min(1, dt * 2.5));

    this.totalScore = Math.round((this.bullScore + this.riderScore) * 10) / 10;
  }
}
