import Matter from 'matter-js';
import { GAME_CONFIG } from '../game/GameConfig';
import { CollisionManager } from './CollisionManager';
import type { TaggedBody } from './PhysicsTypes';
import type { Vec2 } from '../utils/math';

export class PhysicsManager {
  public readonly engine: Matter.Engine;
  public readonly world: Matter.World;
  public readonly collisions: CollisionManager;
  private groundBody: Matter.Body | null = null;
  private accumulatorMs = 0;
  private readonly fixedStepMs = 1000 / 60;

  constructor() {
    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: GAME_CONFIG.gravity, scale: 0.001 },
      positionIterations: 8,
      velocityIterations: 6,
    });
    this.world = this.engine.world;
    this.collisions = new CollisionManager();
    this.collisions.attach(this.engine);
    this.createGround();
  }

  private createGround(): void {
    const groundWidth = GAME_CONFIG.logicalWidth * 2.4;
    const ground = Matter.Bodies.rectangle(
      GAME_CONFIG.logicalWidth * 0.5,
      GAME_CONFIG.groundY + GAME_CONFIG.groundHeight * 0.5,
      groundWidth,
      GAME_CONFIG.groundHeight,
      {
        isStatic: true,
        friction: 0.85,
        restitution: 0.1,
        label: 'ground',
      }
    ) as TaggedBody;
    ground.meta = { id: 'ground', kind: 'ground' };
    this.groundBody = ground;
    Matter.Composite.add(this.world, ground);
  }

  public addBody(body: Matter.Body): void {
    Matter.Composite.add(this.world, body);
  }

  public removeBody(body: Matter.Body): void {
    Matter.Composite.remove(this.world, body);
  }

  public setBodyStatic(body: Matter.Body, isStatic: boolean): void {
    Matter.Body.setStatic(body, isStatic);
  }

  public setBodyPosition(body: Matter.Body, pos: Vec2): void {
    Matter.Body.setPosition(body, pos);
    Matter.Body.setVelocity(body, { x: 0, y: 0 });
    Matter.Body.setAngularVelocity(body, 0);
  }

  public launchBody(body: Matter.Body, velocity: Vec2): void {
    Matter.Body.setStatic(body, false);
    if (!Number.isFinite(body.mass) || body.mass <= 0) {
      Matter.Body.setDensity(body, 0.0042);
    }
    Matter.Body.setVelocity(body, velocity);
    Matter.Body.setAngularVelocity(body, velocity.x * 0.008);
  }

  public step(deltaSeconds: number): void {
    // Fixed timestep accumulator so Matter.js physics & trajectory preview match
    // on both 60Hz and 120Hz displays.
    const clampedMs = Math.min(deltaSeconds, GAME_CONFIG.maxDelta) * 1000;
    this.accumulatorMs += clampedMs;
    let steps = 0;
    while (this.accumulatorMs >= this.fixedStepMs && steps < 4) {
      Matter.Engine.update(this.engine, this.fixedStepMs);
      this.accumulatorMs -= this.fixedStepMs;
      steps++;
    }
  }

  public isWorldSettled(dynamicBodies: Matter.Body[]): boolean {
    const linThresh = GAME_CONFIG.settling.linearVelocityThreshold;
    const angThresh = GAME_CONFIG.settling.angularVelocityThreshold;

    for (const body of dynamicBodies) {
      if (body.isStatic) continue;
      const speed = Math.hypot(body.velocity.x, body.velocity.y);
      if (speed > linThresh || Math.abs(body.angularVelocity) > angThresh) {
        return false;
      }
    }
    return true;
  }

  public clearDynamicBodies(): void {
    this.accumulatorMs = 0;
    const allBodies = Matter.Composite.allBodies(this.world);
    for (const body of allBodies) {
      if (body !== this.groundBody) {
        Matter.Composite.remove(this.world, body);
      }
    }
  }

  public dispose(): void {
    this.collisions.detach();
    Matter.Composite.clear(this.world, false);
    Matter.Engine.clear(this.engine);
  }
}
