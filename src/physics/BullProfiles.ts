export type MoveShape = 'buck' | 'kick' | 'drop' | 'hop' | 'jump' | 'spin';

export type MoveName =
  | 'BUCK'
  | 'HARD_KICK'
  | 'DOUBLE_BUCK'
  | 'LEFT_DROP'
  | 'RIGHT_DROP'
  | 'SIDE_HOP_LEFT'
  | 'SIDE_HOP_RIGHT'
  | 'HIGH_JUMP'
  | 'SPIN_LEFT'
  | 'SPIN_RIGHT'
  | 'SPIN_REVERSAL';

export type BullPersonality =
  | 'DustDevil'
  | 'LittleYellowJacket'
  | 'Hangman'
  | 'Widowmaker';

export interface MoveDefinition {
  duration: number;
  pitch: number;
  roll: number;
  heave: number;
  surge: number;
  cycles: number;
  shape: MoveShape;
  yaw?: number;
  reversal?: boolean;
}

export interface BullProfileData {
  id: BullPersonality;
  name: string;
  tagline: string;
  personality: BullPersonality;
  hideColor: string;
  hornColor: string;
  personalityWeights: Partial<Record<MoveName, number>>;
  moves: Record<MoveName, MoveDefinition>;
}

export const BASE_MOVES: Record<MoveName, MoveDefinition> = {
  BUCK: { duration: 1.05, pitch: 0.72, roll: 0.18, heave: 0.24, surge: 0.08, cycles: 1, shape: 'buck' },
  HARD_KICK: { duration: 1.0, pitch: 0.95, roll: 0.22, heave: 0.3, surge: 0.12, cycles: 1, shape: 'kick' },
  DOUBLE_BUCK: { duration: 1.35, pitch: 0.68, roll: 0.22, heave: 0.22, surge: 0.1, cycles: 2, shape: 'buck' },
  LEFT_DROP: { duration: 1.0, pitch: 0.45, roll: 0.62, heave: 0.12, surge: -0.15, cycles: 1, shape: 'drop' },
  RIGHT_DROP: { duration: 1.0, pitch: 0.45, roll: 0.62, heave: 0.12, surge: 0.15, cycles: 1, shape: 'drop' },
  SIDE_HOP_LEFT: { duration: 0.95, pitch: 0.3, roll: 0.48, heave: 0.2, surge: -0.2, cycles: 1, shape: 'hop' },
  SIDE_HOP_RIGHT: { duration: 0.95, pitch: 0.3, roll: 0.48, heave: 0.2, surge: 0.2, cycles: 1, shape: 'hop' },
  HIGH_JUMP: { duration: 1.2, pitch: 0.35, roll: 0.12, heave: 0.52, surge: 0.08, cycles: 1, shape: 'jump' },
  SPIN_LEFT: { duration: 1.35, pitch: 0.35, roll: 0.3, heave: 0.08, surge: 0.06, yaw: 2.35, cycles: 1, shape: 'spin' },
  SPIN_RIGHT: { duration: 1.35, pitch: 0.35, roll: 0.3, heave: 0.08, surge: 0.06, yaw: -2.35, cycles: 1, shape: 'spin' },
  SPIN_REVERSAL: { duration: 1.25, pitch: 0.42, roll: 0.36, heave: 0.1, surge: 0.08, yaw: 2.7, cycles: 1, shape: 'spin', reversal: true },
};

export const BULL_PROFILES: Record<BullPersonality, BullProfileData> = {
  DustDevil: {
    id: 'DustDevil',
    name: 'Dust Devil',
    tagline: 'Rapid tight-vortex spinner with sharp lateral hops',
    personality: 'DustDevil',
    hideColor: '#2a2018',
    hornColor: '#ede8dc',
    personalityWeights: {
      SPIN_LEFT: 2.1,
      SPIN_RIGHT: 2.1,
      SPIN_REVERSAL: 1.25,
      SIDE_HOP_LEFT: 1.8,
      SIDE_HOP_RIGHT: 1.8,
    },
    moves: {
      ...BASE_MOVES,
      SPIN_LEFT: { ...BASE_MOVES.SPIN_LEFT, duration: 1.25, yaw: 2.55 },
      SPIN_RIGHT: { ...BASE_MOVES.SPIN_RIGHT, duration: 1.25, yaw: -2.55 },
      SIDE_HOP_LEFT: { ...BASE_MOVES.SIDE_HOP_LEFT, roll: 0.54, surge: -0.24 },
      SIDE_HOP_RIGHT: { ...BASE_MOVES.SIDE_HOP_RIGHT, roll: 0.54, surge: 0.24 },
    },
  },
  LittleYellowJacket: {
    id: 'LittleYellowJacket',
    name: 'Little Yellow Jacket',
    tagline: '3x World Champ: relentless spin-kick combos & steep front drops',
    personality: 'LittleYellowJacket',
    hideColor: '#7a4b26',
    hornColor: '#ede4d3',
    personalityWeights: {
      SPIN_LEFT: 1.95,
      SPIN_RIGHT: 1.95,
      SPIN_REVERSAL: 1.9,
      HARD_KICK: 1.75,
      LEFT_DROP: 1.4,
      RIGHT_DROP: 1.4,
    },
    moves: {
      ...BASE_MOVES,
      HARD_KICK: { ...BASE_MOVES.HARD_KICK, duration: 0.94, pitch: 1.02, heave: 0.34 },
      SPIN_LEFT: { ...BASE_MOVES.SPIN_LEFT, duration: 1.24, pitch: 0.42, roll: 0.38, yaw: 2.65 },
      SPIN_RIGHT: { ...BASE_MOVES.SPIN_RIGHT, duration: 1.24, pitch: 0.42, roll: 0.38, yaw: -2.65 },
      SPIN_REVERSAL: { ...BASE_MOVES.SPIN_REVERSAL, duration: 1.16, pitch: 0.48, roll: 0.42, yaw: 2.9 },
    },
  },
  Hangman: {
    id: 'Hangman',
    name: 'Hangman',
    tagline: 'Heavy vertical mule-kicker with punishing front dives',
    personality: 'Hangman',
    hideColor: '#1a1716',
    hornColor: '#d9d3c5',
    personalityWeights: {
      HARD_KICK: 2.2,
      DOUBLE_BUCK: 1.35,
      HIGH_JUMP: 2.1,
    },
    moves: {
      ...BASE_MOVES,
      HARD_KICK: { ...BASE_MOVES.HARD_KICK, pitch: 1.05, heave: 0.36 },
      HIGH_JUMP: { ...BASE_MOVES.HIGH_JUMP, heave: 0.62, pitch: 0.42 },
      DOUBLE_BUCK: { ...BASE_MOVES.DOUBLE_BUCK, pitch: 0.76, heave: 0.28 },
    },
  },
  Widowmaker: {
    id: 'Widowmaker',
    name: 'Widowmaker',
    tagline: 'Unpredictable spin-reversal specialist targeting rider lean',
    personality: 'Widowmaker',
    hideColor: '#3a1d17',
    hornColor: '#e6dfd3',
    personalityWeights: {
      SPIN_REVERSAL: 2.7,
      SPIN_LEFT: 1.4,
      SPIN_RIGHT: 1.4,
      DOUBLE_BUCK: 1.25,
    },
    moves: {
      ...BASE_MOVES,
      SPIN_REVERSAL: { ...BASE_MOVES.SPIN_REVERSAL, duration: 1.18, yaw: 2.95, roll: 0.42 },
      LEFT_DROP: { ...BASE_MOVES.LEFT_DROP, roll: 0.7, pitch: 0.5 },
      RIGHT_DROP: { ...BASE_MOVES.RIGHT_DROP, roll: 0.7, pitch: 0.5 },
    },
  },
};
