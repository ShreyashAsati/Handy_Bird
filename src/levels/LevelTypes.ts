import type { BirdConfig } from '../entities/Bird';
import type { BlockConfig } from '../entities/Block';
import type { PigConfig } from '../entities/Pig';
import type { Vec2 } from '../utils/math';

export interface ScoringConfig {
  unusedBirdBonus: number;
  starThresholds: [number, number, number];
}

export interface LevelBackgroundConfig {
  overlayOpacity: number;
  groundColor: string;
  grassColor: string;
}

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  difficulty: 'easy' | 'medium' | 'hard';
  slingshotAnchor: Vec2;
  birds: BirdConfig[];
  pigs: PigConfig[];
  blocks: BlockConfig[];
  scoring: ScoringConfig;
  background: LevelBackgroundConfig;
}
