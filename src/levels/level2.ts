import { DEFAULT_BIRD_CONFIG } from '../entities/Bird';
import { DEFAULT_PIG_STATS } from '../entities/Pig';
import { GAME_CONFIG } from '../game/GameConfig';
import type { LevelDefinition } from './LevelTypes';

const G = GAME_CONFIG.groundY; // 642

/**
 * Level 2: Twin Watchtowers
 * Two separate towers bridged by a fragile glass walkway, housing 4 pigs.
 */
export const level2: LevelDefinition = {
  id: 2,
  name: 'Twin Watchtowers',
  subtitle: 'Collapse both towers across the glass skybridge',
  difficulty: 'easy',
  slingshotAnchor: { x: 245, y: G },
  birds: [
    { id: 'l2-bird-1', ...DEFAULT_BIRD_CONFIG },
    { id: 'l2-bird-2', ...DEFAULT_BIRD_CONFIG },
    { id: 'l2-bird-3', ...DEFAULT_BIRD_CONFIG },
    { id: 'l2-bird-4', ...DEFAULT_BIRD_CONFIG },
  ],
  blocks: [
    // Left tower foundation
    { id: 'l2-s1', x: 740, y: G - 18, width: 52, height: 36, material: 'STONE' },
    { id: 'l2-s2', x: 840, y: G - 18, width: 52, height: 36, material: 'STONE' },
    // Left tower pillars (on top of G - 36 = 606)
    { id: 'l2-wp1', x: 740, y: G - 36 - 50, width: 22, height: 100, material: 'WOOD' },
    { id: 'l2-wp2', x: 840, y: G - 36 - 50, width: 22, height: 100, material: 'WOOD' },
    // Left tower deck (on top of G - 136 = 506)
    { id: 'l2-wb1', x: 790, y: G - 136 - 11, width: 136, height: 22, material: 'WOOD' },
    // Left tower upper glass frame (on top of G - 158 = 484)
    { id: 'l2-gp1', x: 746, y: G - 158 - 40, width: 18, height: 80, material: 'GLASS' },
    { id: 'l2-gp2', x: 834, y: G - 158 - 40, width: 18, height: 80, material: 'GLASS' },
    { id: 'l2-wb2', x: 790, y: G - 238 - 10, width: 120, height: 20, material: 'WOOD' },

    // Right tower foundation
    { id: 'l2-s3', x: 980, y: G - 18, width: 52, height: 36, material: 'STONE' },
    { id: 'l2-s4', x: 1080, y: G - 18, width: 52, height: 36, material: 'STONE' },
    // Right tower pillars (on top of G - 36 = 606)
    { id: 'l2-wp3', x: 980, y: G - 36 - 50, width: 22, height: 100, material: 'WOOD' },
    { id: 'l2-wp4', x: 1080, y: G - 36 - 50, width: 22, height: 100, material: 'WOOD' },
    // Right tower deck (on top of G - 136 = 506)
    { id: 'l2-wb3', x: 1030, y: G - 136 - 11, width: 136, height: 22, material: 'WOOD' },
    // Right tower upper wooden frame (on top of G - 158 = 484)
    { id: 'l2-wp5', x: 986, y: G - 158 - 40, width: 20, height: 80, material: 'WOOD' },
    { id: 'l2-wp6', x: 1074, y: G - 158 - 40, width: 20, height: 80, material: 'WOOD' },
    { id: 'l2-wb4', x: 1030, y: G - 238 - 10, width: 120, height: 20, material: 'WOOD' },

    // Glass skybridge between the two tower decks (resting cleanly at G - 158 with 2px gap each side)
    { id: 'l2-bridge', x: 910, y: G - 158 - 9, width: 102, height: 18, material: 'GLASS' },
  ],
  pigs: [
    { id: 'l2-pig-1', x: 790, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l2-pig-2', x: 790, y: G - 158 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l2-pig-3', x: 1030, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l2-pig-4', x: 1030, y: G - 158 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
  ],
  scoring: {
    unusedBirdBonus: 10000,
    starThresholds: [18000, 30000, 42000],
  },
  background: {
    overlayOpacity: 0.28,
    groundColor: '#5B3A24',
    grassColor: '#4FA838',
  },
};
