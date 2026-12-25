import { DEFAULT_BIRD_CONFIG } from '../entities/Bird';
import { DEFAULT_PIG_STATS } from '../entities/Pig';
import { GAME_CONFIG } from '../game/GameConfig';
import type { LevelDefinition } from './LevelTypes';

const G = GAME_CONFIG.groundY; // 642

/**
 * Level 4: Stone Bastion
 * Heavy stone outer bunkers protecting wooden shelves and 5 pigs.
 */
export const level4: LevelDefinition = {
  id: 4,
  name: 'Stone Bastion',
  subtitle: 'Break through the wooden weak points of the stone bastion',
  difficulty: 'medium',
  slingshotAnchor: { x: 245, y: G },
  birds: [
    { id: 'l4-bird-1', ...DEFAULT_BIRD_CONFIG },
    { id: 'l4-bird-2', ...DEFAULT_BIRD_CONFIG },
    { id: 'l4-bird-3', ...DEFAULT_BIRD_CONFIG },
    { id: 'l4-bird-4', ...DEFAULT_BIRD_CONFIG },
  ],
  blocks: [
    // Front low stone wall + glass window
    { id: 'l4-s-front', x: 720, y: G - 34, width: 40, height: 68, material: 'STONE' },
    { id: 'l4-g-front', x: 720, y: G - 68 - 32, width: 22, height: 64, material: 'GLASS' },

    // Main bastion ground stone walls
    { id: 'l4-sw1', x: 800, y: G - 54, width: 28, height: 108, material: 'STONE' },
    { id: 'l4-ww2', x: 920, y: G - 54, width: 24, height: 108, material: 'WOOD' },
    { id: 'l4-sw3', x: 1040, y: G - 54, width: 28, height: 108, material: 'STONE' },
    { id: 'l4-sw4', x: 1150, y: G - 54, width: 26, height: 108, material: 'STONE' },

    // First-floor wide wooden shelf (G - 108 = 534)
    { id: 'l4-deck-1', x: 975, y: G - 108 - 11, width: 390, height: 22, material: 'WOOD' },

    // Second-floor bunkers (G - 130 = 512)
    { id: 'l4-wp1', x: 830, y: G - 130 - 44, width: 22, height: 88, material: 'WOOD' },
    { id: 'l4-wp2', x: 930, y: G - 130 - 44, width: 22, height: 88, material: 'WOOD' },
    { id: 'l4-deck-l', x: 880, y: G - 218 - 11, width: 136, height: 22, material: 'WOOD' },

    { id: 'l4-wp3', x: 1020, y: G - 130 - 44, width: 22, height: 88, material: 'STONE' },
    { id: 'l4-wp4', x: 1120, y: G - 130 - 44, width: 22, height: 88, material: 'WOOD' },
    { id: 'l4-deck-r', x: 1070, y: G - 218 - 11, width: 136, height: 22, material: 'WOOD' },

    // Top crown frame on right bunker (G - 240 = 402)
    { id: 'l4-gp1', x: 1030, y: G - 240 - 34, width: 18, height: 68, material: 'GLASS' },
    { id: 'l4-gp2', x: 1110, y: G - 240 - 34, width: 18, height: 68, material: 'GLASS' },
    { id: 'l4-crown', x: 1070, y: G - 308 - 11, width: 116, height: 22, material: 'STONE' },
  ],
  pigs: [
    { id: 'l4-pig-1', x: 860, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l4-pig-2', x: 980, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l4-pig-3', x: 1095, y: G - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l4-pig-4', x: 880, y: G - 130 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
    { id: 'l4-pig-5', x: 1070, y: G - 240 - DEFAULT_PIG_STATS.radius, ...DEFAULT_PIG_STATS },
  ],
  scoring: {
    unusedBirdBonus: 10000,
    starThresholds: [25000, 38000, 50000],
  },
  background: {
    overlayOpacity: 0.30,
    groundColor: '#463A32',
    grassColor: '#48913D',
  },
};
