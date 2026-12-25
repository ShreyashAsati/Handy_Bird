import { DEFAULT_BIRD_CONFIG } from '../entities/Bird';
import { DEFAULT_PIG_STATS } from '../entities/Pig';
import { GAME_CONFIG } from '../game/GameConfig';
import type { LevelDefinition } from './LevelTypes';

const G = GAME_CONFIG.groundY; // 642

/**
 * Level 1: Timber Fortress
 * A physically supported two-story wooden tower reinforced with stone foundation blocks
 * and a glass skylight, housing 3 cartoon pigs.
 */
export const level1: LevelDefinition = {
  id: 1,
  name: 'Timber Fortress',
  subtitle: 'Knock down the wooden tower to clear all 3 pigs',
  difficulty: 'easy',
  slingshotAnchor: { x: 245, y: G },
  birds: [
    { id: 'bird-1', ...DEFAULT_BIRD_CONFIG },
    { id: 'bird-2', ...DEFAULT_BIRD_CONFIG },
    { id: 'bird-3', ...DEFAULT_BIRD_CONFIG },
  ],
  blocks: [
    // Stone foundation plinths (resting squarely on ground G = 642)
    { id: 's-left', x: 800, y: G - 18, width: 64, height: 36, material: 'STONE' },
    { id: 's-mid', x: 915, y: G - 18, width: 64, height: 36, material: 'STONE' },
    { id: 's-right', x: 1030, y: G - 18, width: 64, height: 36, material: 'STONE' },

    // First-floor wooden pillars (resting on top of stone plinths at G - 36 = 606)
    { id: 'w-p1', x: 800, y: G - 36 - 52, width: 22, height: 104, material: 'WOOD' },
    { id: 'w-p2', x: 915, y: G - 36 - 52, width: 22, height: 104, material: 'WOOD' },
    { id: 'w-p3', x: 1030, y: G - 36 - 52, width: 22, height: 104, material: 'WOOD' },

    // Single continuous first-floor wooden deck (resting squarely on all 3 pillars at G - 140 = 502)
    // Zero overlap, rock-solid flat surface for Pig 3 and the second floor!
    { id: 'w-deck', x: 915, y: G - 140 - 11, width: 256, height: 22, material: 'WOOD' },

    // Second-floor wooden pillars (resting cleanly on deck at G - 162 = 480)
    { id: 'w-p4', x: 857, y: G - 162 - 46, width: 20, height: 92, material: 'WOOD' },
    { id: 'w-p5', x: 973, y: G - 162 - 46, width: 20, height: 92, material: 'WOOD' },

    // Glass accent panels on the flanks
    { id: 'g-1', x: 752, y: G - 42, width: 20, height: 84, material: 'GLASS' },
    { id: 'g-2', x: 1078, y: G - 42, width: 20, height: 84, material: 'GLASS' },

    // Second-floor top beam (resting on w-p4 & w-p5 at G - 254 = 388)
    { id: 'w-top', x: 915, y: G - 254 - 11, width: 150, height: 22, material: 'WOOD' },

    // Roof cap glass block
    { id: 'g-cap', x: 915, y: G - 276 - 16, width: 72, height: 32, material: 'GLASS' },
  ],
  pigs: [
    // Pig 1: left ground bay (resting squarely on ground G = 642)
    {
      id: 'pig-1',
      x: 857,
      y: G - DEFAULT_PIG_STATS.radius,
      ...DEFAULT_PIG_STATS,
    },
    // Pig 2: right ground bay (resting squarely on ground G = 642)
    {
      id: 'pig-2',
      x: 973,
      y: G - DEFAULT_PIG_STATS.radius,
      ...DEFAULT_PIG_STATS,
    },
    // Pig 3: perched flat on the second-floor deck (top at G - 162 = 480)
    {
      id: 'pig-3',
      x: 915,
      y: G - 162 - DEFAULT_PIG_STATS.radius,
      ...DEFAULT_PIG_STATS,
    },
  ],
  scoring: {
    unusedBirdBonus: 10000,
    starThresholds: [12000, 22000, 32000],
  },
  background: {
    overlayOpacity: 0.28,
    groundColor: '#5B3A24',
    grassColor: '#4FA838',
  },
};
