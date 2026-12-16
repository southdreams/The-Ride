import { MathUtils } from '../core/MathUtils';
import {
  BASE_MOVES,
  BULL_PROFILES,
  BullPersonality,
  BullProfileData,
  MoveDefinition,
  MoveName,
} from './BullProfiles';

export interface SampledBullPose {
  pitch: number;
  roll: number;
  heave: number;
  surge: number;
  yaw: number;
  frontLegPhase: number; // + = front legs tuck/rear, - = plant
  hindLegPhase: number;  // + = hind legs kick high/back, - = plant
  headWhipPitch: number; // head/neck pitch offset
  t: number;
}

/**
 * Finite, shaped movement profiles making each buck and spin a discrete action
 * with realistic front-plant / hind-kick timing, air time, and landing compression.
 */
export class BullMoveLibrary {
  profileId: BullPersonality = 'DustDevil';
  activeProfile: BullProfileData = BULL_PROFILES.DustDevil;
  readonly moves: Record<MoveName, MoveDefinition> = BASE_MOVES;
  readonly profiles: Record<BullPersonality, BullProfileData> = BULL_PROFILES;

  setProfile(profileId: BullPersonality): BullProfileData {
    const profile = this.profiles[profileId];
    if (!profile) {
      throw new Error(`Unknown bull motion profile: ${profileId}`);
    }
    this.profileId = profileId;
    this.activeProfile = profile;
    return profile;
  }

  getMoveNames(): MoveName[] {
    return Object.keys(this.moves) as MoveName[];
  }

  getProfile(moveName: MoveName, personality: BullPersonality = 'DustDevil'): MoveDefinition {
    const profile = this.activeProfile?.moves?.[moveName] ?? this.moves[moveName];
    if (!profile) {
      throw new Error(`Unknown bull move: ${moveName}`);
    }
    const result: MoveDefinition = { ...profile };
    const motionPersonality = this.activeProfile?.personality ?? personality;

    if (motionPersonality === 'DustDevil' && profile.shape === 'spin' && result.yaw !== undefined) {
      result.yaw *= 1.12;
    }
    if (motionPersonality === 'LittleYellowJacket' && profile.shape === 'spin' && result.yaw !== undefined) {
      result.yaw *= 1.1;
    }
    if (motionPersonality === 'Hangman' && moveName === 'HIGH_JUMP') {
      result.heave *= 1.25;
    }
    if (motionPersonality === 'Hangman' && moveName === 'HARD_KICK') {
      result.pitch *= 1.15;
    }
    return result;
  }

  getPersonalityWeights(personality: BullPersonality): Partial<Record<MoveName, number>> {
    return {
      ...(this.profiles[personality]?.personalityWeights ?? {}),
      ...(this.activeProfile?.personalityWeights ?? {}),
    };
  }

  /**
   * Samples an asymmetric, physically grounded bucking wave:
   * real bulls stay loaded in motion across move boundaries (no flat idle gaps),
   * explode upward/forward, snap hindquarters sharply at apex, and compress into the next surge.
   */
  sample(
    moveName: MoveName,
    progress: number,
    personality: BullPersonality = 'DustDevil',
  ): SampledBullPose {
    const profile = this.getProfile(moveName, personality);
    const t = MathUtils.clamp(progress, 0, 1);

    // Broad, fluid carry-through envelope (minimum 0.28 carry at boundaries so transitions never stall)
    const bell = Math.sin(Math.PI * t) ** 1.08;
    const env = 0.28 + 0.72 * bell;
    // Compression dip at start (0..0.16) and landing (0.82..1.0)
    const preLoad = -0.07 * Math.sin(Math.PI * MathUtils.clamp(t / 0.16, 0, 1));
    const landingDip = -0.09 * Math.sin(Math.PI * MathUtils.clamp((t - 0.8) / 0.2, 0, 1));

    const cyclePhase = 2 * Math.PI * profile.cycles * t;
    // Sharpened buck wave using second harmonic for snappy apex whip
    const wave = Math.sin(cyclePhase) + 0.28 * Math.sin(2 * cyclePhase - 0.4);
    const direction = moveName.includes('LEFT') ? -1 : 1;

    let pitch = profile.pitch * wave * env;
    let roll = profile.roll * env * direction * Math.sin(cyclePhase * 0.5 + 0.4);
    let heave = profile.heave * bell + preLoad + landingDip;
    const surge = profile.surge * (0.25 + 0.75 * Math.sin(Math.PI * t));

    let frontLegPhase = 0;
    let hindLegPhase = 0;
    let headWhipPitch = 0;

    switch (profile.shape) {
      case 'kick': {
        // Front hooves plant, nose dives (+pitch), hindquarters snap violently skyward
        const snap = Math.sin(Math.PI * t) ** 1.2;
        pitch = profile.pitch * snap * (0.72 + 0.28 * Math.sin(Math.PI * t));
        heave = profile.heave * (snap * 0.9) + preLoad * 1.1 + landingDip * 1.2;
        frontLegPhase = -0.35 * snap;
        hindLegPhase = 1.25 * snap;
        headWhipPitch = -0.42 * snap;
        break;
      }
      case 'drop': {
        // Sharp front-shoulder dive (+pitch) + lateral roll twist
        const snap = Math.sin(Math.PI * t) ** 1.3;
        pitch = profile.pitch * snap;
        roll = direction * profile.roll * snap;
        frontLegPhase = -0.45 * snap;
        hindLegPhase = 0.75 * snap;
        headWhipPitch = -0.32 * snap;
        break;
      }
      case 'hop': {
        // Explosive 4-hoof lateral bound
        const bound = Math.sin(Math.PI * t);
        pitch = -profile.pitch * Math.sin(2 * Math.PI * t) * env;
        roll = direction * profile.roll * bound;
        heave = profile.heave * bound * 1.15 + preLoad + landingDip;
        frontLegPhase = 0.65 * bound;
        hindLegPhase = 0.65 * bound;
        headWhipPitch = -0.2 * bound;
        break;
      }
      case 'jump': {
        // Rears front end high (-pitch takeoff), tucks all four legs, slams nose-down (+pitch)
        const arc = Math.sin(Math.PI * t);
        pitch = -profile.pitch * Math.cos(Math.PI * t) * arc * 1.4;
        heave = profile.heave * (arc ** 1.1) + preLoad * 1.4 + landingDip * 1.5;
        frontLegPhase = 0.95 * arc;
        hindLegPhase = 0.85 * arc;
        headWhipPitch = -0.35 * Math.cos(Math.PI * t) * arc;
        break;
      }
      case 'spin': {
        // Tight circling spin with rhythmic shoulder dip (+pitch) & inside-leg drive
        const spinPulse = Math.sin(2 * Math.PI * t);
        pitch = profile.pitch * (0.38 * Math.sin(cyclePhase) + 0.35) * env;
        roll = direction * profile.roll * (0.65 + 0.35 * spinPulse) * env;
        heave = profile.heave * (0.5 + 0.5 * Math.abs(spinPulse)) * env;
        frontLegPhase = 0.45 * spinPulse * env;
        hindLegPhase = -0.45 * spinPulse * env;
        headWhipPitch = 0.2 * env;
        break;
      }
      default: {
        // Classic 2-phase buck: front rears up (-pitch, front tuck) -> nose dives (+pitch) & hind snap
        const rearToKick = Math.sin(cyclePhase);
        pitch = profile.pitch * (-rearToKick * 0.85 + 0.15) * env;
        roll *= Math.cos(Math.PI * t);
        frontLegPhase = Math.max(0, rearToKick) * 0.85 * env;
        hindLegPhase = Math.max(0, -rearToKick) * 1.05 * env;
        headWhipPitch = rearToKick * 0.25 * env;
        break;
      }
    }

    return {
      pitch,
      roll,
      heave,
      surge,
      yaw: profile.yaw ?? 0,
      frontLegPhase,
      hindLegPhase,
      headWhipPitch,
      t,
    };
  }
}
