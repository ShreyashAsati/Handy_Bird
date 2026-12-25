import Matter from 'matter-js';
import type { BirdEntity } from '../entities/Bird';
import type { BlockEntity } from '../entities/Block';
import type { PigEntity } from '../entities/Pig';
import { DEFAULT_PIG_STATS } from '../entities/Pig';
import { MATERIAL_PROPERTIES, type TaggedBody } from '../physics/PhysicsTypes';
import type { PhysicsManager } from '../physics/PhysicsManager';
import { LEVELS } from './index';
import type { LevelDefinition } from './LevelTypes';

export interface LoadedLevelEntities {
  level: LevelDefinition;
  birds: BirdEntity[];
  pigs: PigEntity[];
  blocks: BlockEntity[];
}

export class LevelManager {
  private currentLevelIndex = 0;

  public getLevels(): ReadonlyArray<LevelDefinition> {
    return LEVELS;
  }

  public getCurrentLevel(): LevelDefinition {
    return LEVELS[this.currentLevelIndex];
  }

  public hasNextLevel(): boolean {
    return this.currentLevelIndex + 1 < LEVELS.length;
  }

  public selectLevel(index: number): LevelDefinition {
    const safeIdx = Math.max(0, Math.min(index, LEVELS.length - 1));
    this.currentLevelIndex = safeIdx;
    return LEVELS[safeIdx];
  }

  public prepareNextLevel(): LevelDefinition | null {
    if (!this.hasNextLevel()) return null;
    this.currentLevelIndex += 1;
    return LEVELS[this.currentLevelIndex];
  }

  /**
   * Builds all Matter.js rigid bodies and entity wrappers from the level definition.
   */
  public loadLevelIntoPhysics(
    physics: PhysicsManager,
    level: LevelDefinition = this.getCurrentLevel()
  ): LoadedLevelEntities {
    physics.clearDynamicBodies();

    const blocks: BlockEntity[] = level.blocks.map((cfg) => {
      const mat = MATERIAL_PROPERTIES[cfg.material];
      const body = Matter.Bodies.rectangle(cfg.x, cfg.y, cfg.width, cfg.height, {
        angle: cfg.angle ?? 0,
        density: mat.density,
        friction: mat.friction,
        frictionStatic: 0.9,
        restitution: mat.restitution,
        label: `block:${cfg.id}`,
      }) as TaggedBody;
      body.meta = { id: cfg.id, kind: 'block', material: cfg.material };
      physics.addBody(body);

      return {
        id: cfg.id,
        width: cfg.width,
        height: cfg.height,
        material: cfg.material,
        body,
        hp: mat.durability,
        maxHp: mat.durability,
        damageThreshold: mat.damageThreshold,
        scoreValue: mat.scoreValue,
        destroyed: false,
        hitFlashTimer: 0,
      };
    });

    const pigs: PigEntity[] = level.pigs.map((cfg, idx) => {
      const body = Matter.Bodies.circle(cfg.x, cfg.y, cfg.radius, {
        density: DEFAULT_PIG_STATS.density,
        friction: DEFAULT_PIG_STATS.friction,
        frictionStatic: 1.0,
        frictionAir: 0.025,
        restitution: DEFAULT_PIG_STATS.restitution,
        label: `pig:${cfg.id}`,
      }) as TaggedBody;
      body.meta = { id: cfg.id, kind: 'pig' };
      physics.addBody(body);

      return {
        id: cfg.id,
        radius: cfg.radius,
        body,
        hp: cfg.durability,
        maxHp: cfg.durability,
        damageThreshold: cfg.damageThreshold,
        scoreValue: cfg.scoreValue,
        eliminated: false,
        hitFlashTimer: 0,
        blinkPhase: idx * 2.1,
      };
    });

    const birds: BirdEntity[] = level.birds.map((cfg, idx) => {
      const queueX = level.slingshotAnchor.x - 95 - idx * 46;
      const queueY = level.slingshotAnchor.y - cfg.radius;
      // Create bird as dynamic FIRST so Matter.js records its finite mass/inertia
      // in `_original` before we freeze it with setStatic(true).
      const body = Matter.Bodies.circle(queueX, queueY, cfg.radius, {
        isStatic: false,
        density: cfg.density,
        friction: cfg.friction,
        restitution: cfg.restitution,
        frictionAir: 0.008,
        label: `bird:${cfg.id}`,
      }) as TaggedBody;
      Matter.Body.setStatic(body, true);
      body.meta = { id: cfg.id, kind: 'bird' };
      physics.addBody(body);

      return {
        id: cfg.id,
        type: cfg.type,
        radius: cfg.radius,
        body,
        state: 'queued',
        trail: [],
        launchedAtMs: null,
        expression: 'determined',
      };
    });

    return { level, birds, pigs, blocks };
  }
}
