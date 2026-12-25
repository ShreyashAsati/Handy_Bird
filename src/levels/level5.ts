import { DEFAULT_BIRD_CONFIG } from '../entities/Bird';
import { DEFAULT_PIG_STATS } from '../entities/Pig';
import { GAME_CONFIG } from '../game/GameConfig';
import type { LevelDefinition } from './LevelTypes';

const G = GAME_CONFIG.groundY; // 642

/**
 * Level 5: Grand Fortress
 * Multi-tier three-bay stronghold with stone shields, glass skylights, and 6 pigs.
 */
export const level5: LevelDefinition = {
  id: 5,
  name: 'Grand Fortress',
  subtitle: 'Take down the towering 6-pig stronghold',
  difficulty: 'hard',
  slingshotAnchor: { x: 245, y: G },
  birds: [
    { id: 'l5-bird-1', ...DEFAULT_BIRD_CONFIG },
    { id: 'l5-bird-2', ...DEFAULT_BIRD_CONFIG },
    { id: 'l5-bird-3', ...DEFAULT_BIRD_CONFIG },
    { id: 'l5-bird-4', ...DEFAULT_BIRD_CONFIG },
    { id: 'l5-bird-5', ...DEFAULT_BIRD_CONFIG },
  ],
  blocks: [
    // Front stone bastion pillar
    { id: 'l5-front-s', x: 675, y: G - 44, width: 32, height: 88, material: 'STONE' },
    { id: 'l5-front-g', x: 675, y: G - 88 - 28, width: 22, height: 56, material: 'GLASS' },

    // Ground stone foundation blocks (3 bays)
    { id: 'l5-f1', x: 760, y: G - 18, width: 52, height: 36, material: 'STONE' },
    { id: 'l5-f2', x: 870, y: G - 18, width: 52, height: 36, material: 'STONE' },
    { id: 'l5-f3', x: 980, y: G - 18, width: 52, height: 36, material: 'STONE' },
    { id: 'l5-f4', x: 1090, y: G - 18, width: 52, height: 36, material: 'STONE' },

    // First-floor pillars (G - 36 = 606)
    { id: 'l5-p1', x: 760, y: G - 36 - 48, width: 22, height: 96, material: 'WOOD' },
    { id: 'l5-p2', x: 870, y: G - 36 - 48, width: 22, height: 96, material: 'STONE' },
    { id: 'l5-p3', x: 980, y: G - 36 - 48, width: 22, height: 96, material: 'STONE' },
    { id: 'l5-p4', x: 1090, y: G - 36 - 48, width: 22, height: 96, material: 'WOOD' },

    // First-floor continuous wide wooden deck (G - 132 = 510)
    { id: 'l5-deck-1', x: 925, y: G - 132 - 11, width: 374, height: 22, material: 'WOOD' },

    // Second-floor pillars (G - 154 = 488)
    { id: 'l5-p5', x: 785, y: G - 154 - 44, width: 20, height: 88, material: 'GLASS' },
    { id: 'l5-p6', x: 875, y: G - 154 - 44, width: 20, height: 88, material: 'WOOD' },
    { id: 'l5-p7', x: 975, y: G - 154 - 44, width: 20, height: 88, material: 'WOOD' },
    { id: 'l5-p8', x: 1065, y: G - 154 - 44, width: 20, height: 88, material: 'GLASS' },

    // Second-floor deck (G - 242 = 400)
    { id: 'l5-deck-2', x: 925, y: G - 242 - 11, width: 318, height: 22, material: 'WOOD' },

    // Third-floor central sanctum (G - 264 = 378)
    { id: 'l5-p9', x: 870, y: G - 264 - 40, width: 20, height: 80, material: 'WOOD' },
    { id: 'l5-p10', x: 980, y: G - 264 - 40, width: 20, height: 80, material: 'WOOD' },
    { id: 'l5-top', x: 925, y: G - 344 - 11, width: 150, height: 22, material: 'STONE' },
    { id: 'l5-spire', x: 925, y: G - 366 - 16, width: 52, height: 32, material: 'GLASS' },
  ],
  pigs: [
    // Ground floor (3 pigs)
    { id: 'l5-pig-1', x: 815, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l5-pig-2', x: 925, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l5-pig-3', x: 1035, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    // Second floor (2 pigs)
    { id: 'l5-pig-4', x: 830, y: G - 154 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l5-pig-5', x: 1020, y: G - 154 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    // Third floor crown (1 pig)
    { id: 'l5-pig-6', x: 925, y: G - 264 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
  ],
  scoring: {
    unusedBirdBonus: 10000,
    starThresholds: [32000, 48000, 62000],
  },
  background: {
    overlayOpacity: 0.32,
    groundColor: '#3B2F2F',
    grassColor: '#3A8235',
  },
};
