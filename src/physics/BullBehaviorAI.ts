import { MathUtils } from '../core/MathUtils';
import { BullKinematics } from './BullKinematics';
import { MoveName } from './BullProfiles';
import { RiderBiomechanics } from './RiderBiomechanics';
import { RiderPressureAnalysis } from './RiderPressureAnalysis';

export type BullAIState = 'CALM' | 'PRESSURE' | 'ATTACK' | 'FINISH';

interface BehaviorMultipliers {
  intensity: number;
  spinRate: number;
  frequency: number;
}

/**
 * Bull Behavior AI
 * Continuously chains bucking, dropping, hopping, and spinning moves into
 * each other with overlapping crossfade timing so the bull never stalls flat.
 */
export class BullBehaviorAI {
  private readonly bull: BullKinematics;
  state: BullAIState = 'CALM';
  activeMove: MoveName = 'BUCK';
  currentMove: MoveName = 'BUCK';
  nextMove: MoveName = 'DOUBLE_BUCK';
  moveTimeRemaining = 0;
  previousMove: MoveName | null = null;
  recentMoves: MoveName[] = [];

  baseBehavior: BehaviorMultipliers;

  private readonly stateMultipliers: Record<BullAIState, BehaviorMultipliers> = {
    CALM: { intensity: 0.78, spinRate: 0.75, frequency: 0.85 },
    PRESSURE: { intensity: 1.0, spinRate: 1.0, frequency: 1.0 },
    ATTACK: { intensity: 1.3, spinRate: 1.35, frequency: 1.15 },
    FINISH: { intensity: 1.65, spinRate: 1.7, frequency: 1.35 },
  };

  onMoveStarted?: (moveName: MoveName, state: BullAIState) => void;

  constructor(bull: BullKinematics) {
    this.bull = bull;
    this.baseBehavior = {
      intensity: bull.intensity,
      spinRate: bull.spinRate,
      frequency: bull.frequency,
    };
    this.reset();
  }

  reset(): void {
    this.state = 'CALM';
    this.activeMove = 'BUCK';
    this.currentMove = 'BUCK';
    this.previousMove = null;
    this.recentMoves = [];
    this.bull.startMove(this.currentMove, false);
    this.nextMove = this.selectMove({
      leftBias: 0,
      rightBias: 0,
      backwardBias: 0,
      throwOpportunity: 0,
    });
    this.scheduleNextMove();
  }

  setBaseline(property: keyof BehaviorMultipliers, value: number): void {
    this.baseBehavior[property] = value;
    this.bull[property] = value;
  }

  update(dt: number, analysis: RiderPressureAnalysis, rider: RiderBiomechanics): void {
    if (this.bull.ridePhase !== 'RIDING') {
      this.state = 'CALM';
      return;
    }

    const pressure = MathUtils.clamp(analysis.throwOpportunity, 0, 1);

    if (pressure >= 0.72 || rider.stability <= 0.15) {
      this.state = 'FINISH';
    } else if (pressure >= 0.48 || rider.stability <= 0.35) {
      this.state = 'ATTACK';
    } else if (pressure >= 0.22) {
      this.state = 'PRESSURE';
    } else {
      this.state = 'CALM';
    }

    this.moveTimeRemaining -= dt;
    if (this.moveTimeRemaining <= 0 && !rider.isBuckedOff && !rider.isDisqualified) {
      this.startPlannedMove(analysis);
    }

    this.applyBehavior();
  }

  private selectMove(
    analysis: Pick<
      RiderPressureAnalysis,
      'leftBias' | 'rightBias' | 'backwardBias' | 'throwOpportunity'
    >,
  ): MoveName {
    const names = this.bull.moveLibrary.getMoveNames();
    const personalityWeights = this.bull.moveLibrary.getPersonalityWeights(
      this.bull.personality,
    );
    const leftBias = analysis.leftBias || 0;
    const rightBias = analysis.rightBias || 0;
    const backwardBias = analysis.backwardBias || 0;
    const throwOpportunity = MathUtils.clamp(analysis.throwOpportunity || 0, 0, 1);

    const weights = names.map((name) => {
      let weight = personalityWeights[name] ?? 1;
      if (name === 'LEFT_DROP') weight *= 1 + leftBias * 5;
      if (name === 'RIGHT_DROP') weight *= 1 + rightBias * 5;
      if (name === 'HARD_KICK') weight *= 1 + backwardBias * 4;
      if (name === 'SPIN_REVERSAL' || name === 'DOUBLE_BUCK') {
        weight *= 1 + throwOpportunity * 3.5;
      }
      if (name === this.previousMove) weight *= 0.1;
      if (this.recentMoves.includes(name)) weight *= 0.52;

      const chainVariation =
        this.bull.personality === 'Widowmaker'
          ? 0.35 + Math.random() * 1.5
          : 0.75 + Math.random() * 0.5;

      return weight * chainVariation;
    });

    const total = weights.reduce((sum, w) => sum + w, 0);
    let selection = Math.random() * total;
    for (let i = 0; i < names.length; i++) {
      selection -= weights[i];
      if (selection <= 0) return names[i];
    }
    return names[names.length - 1];
  }

  /**
   * Triggers the next move around 76%-84% through the current move so the
   * crossfader blends the landing directly into the next explosive action.
   */
  private scheduleNextMove(): void {
    const speedScale = MathUtils.clamp(this.bull.frequency / 1.8, 0.65, 1.5);
    const overlapRatio = 0.68 + Math.random() * 0.08;
    this.moveTimeRemaining = (this.bull.moveDuration / speedScale) * overlapRatio;
  }

  private startPlannedMove(analysis: RiderPressureAnalysis): void {
    this.currentMove = this.nextMove;
    this.activeMove = this.currentMove;
    this.bull.startMove(this.currentMove, true);
    this.previousMove = this.currentMove;
    this.recentMoves.push(this.currentMove);
    if (this.recentMoves.length > 3) {
      this.recentMoves.shift();
    }
    this.onMoveStarted?.(this.currentMove, this.state);
    this.nextMove = this.selectMove(analysis);
    this.scheduleNextMove();
  }

  private applyBehavior(): void {
    const mult = this.stateMultipliers[this.state];
    this.bull.intensity = MathUtils.clamp(
      this.baseBehavior.intensity * mult.intensity,
      0.2,
      2.5,
    );
    this.bull.frequency = MathUtils.clamp(
      this.baseBehavior.frequency * mult.frequency,
      0.5,
      3.5,
    );
    this.bull.spinRate = MathUtils.clamp(
      this.baseBehavior.spinRate * mult.spinRate,
      -6,
      6,
    );
  }
}
