import { DEFAULT_BIRD_CONFIG } from '../entities/Bird';
import { DEFAULT_PIG_STATS } from '../entities/Pig';
import { GAME_CONFIG } from '../game/GameConfig';
import type { LevelDefinition } from './LevelTypes';

const G = GAME_CONFIG.groundY; // 642

/**
 * Level 3: Glass Citadel
 * A stepped fortress shielded by a stone front wall and delicate glass interior vaults.
 */
export const level3: LevelDefinition = {
  id: 3,
  name: 'Glass Citadel',
  subtitle: 'Arc over the stone barrier to shatter the glass vaults',
  difficulty: 'medium',
  slingshotAnchor: { x: 245, y: G },
  birds: [
    { id: 'l3-bird-1', ...DEFAULT_BIRD_CONFIG },
    { id: 'l3-bird-2', ...DEFAULT_BIRD_CONFIG },
    { id: 'l3-bird-3', ...DEFAULT_BIRD_CONFIG },
    { id: 'l3-bird-4', ...DEFAULT_BIRD_CONFIG },
  ],
  blocks: [
    // Front stone shield wall
    { id: 'l3-shield-1', x: 700, y: G - 55, width: 32, height: 110, material: 'STONE' },
    { id: 'l3-shield-cap', x: 700, y: G - 110 - 14, width: 44, height: 28, material: 'WOOD' },

    // Main ground stone piers
    { id: 'l3-sp1', x: 800, y: G - 48, width: 26, height: 96, material: 'STONE' },
    { id: 'l3-sp2', x: 920, y: G - 48, width: 26, height: 96, material: 'GLASS' },
    { id: 'l3-sp3', x: 1040, y: G - 48, width: 26, height: 96, material: 'STONE' },

    // First-floor wide wooden deck (on top of G - 96 = 546)
    { id: 'l3-deck-1', x: 920, y: G - 96 - 11, width: 280, height: 22, material: 'WOOD' },

    // Second-floor glass columns (on top of G - 118 = 524)
    { id: 'l3-gp1', x: 820, y: G - 118 - 45, width: 20, height: 90, material: 'GLASS' },
    { id: 'l3-gp2', x: 920, y: G - 118 - 45, width: 20, height: 90, material: 'WOOD' },
    { id: 'l3-gp3', x: 1020, y: G - 118 - 45, width: 20, height: 90, material: 'GLASS' },

    // Second-floor deck (on top of G - 208 = 434)
    { id: 'l3-deck-2', x: 920, y: G - 208 - 11, width: 236, height: 22, material: 'WOOD' },

    // Third-floor spire (on top of G - 230 = 412)
    { id: 'l3-tp1', x: 876, y: G - 230 - 38, width: 18, height: 76, material: 'GLASS' },
    { id: 'l3-tp2', x: 964, y: G - 230 - 38, width: 18, height: 76, material: 'GLASS' },
    { id: 'l3-roof', x: 920, y: G - 306 - 12, width: 124, height: 24, material: 'STONE' },
  ],
  pigs: [
    { id: 'l3-pig-1', x: 860, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l3-pig-2', x: 980, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l3-pig-3', x: 870, y: G - 118 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l3-pig-4', x: 920, y: G - 230 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
  ],
  scoring: {
    unusedBirdBonus: 10000,
    starThresholds: [20000, 32000, 44000],
  },
  background: {
    overlayOpacity: 0.30,
    groundColor: '#4A3628',
    grassColor: '#3E9A48',
  },
};
