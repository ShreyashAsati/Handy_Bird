import Matter from 'matter-js';
import type { MaterialType, TaggedBody } from './PhysicsTypes';
import type { Vec2 } from '../utils/math';

export interface CollisionImpact {
  bodyA: TaggedBody;
  bodyB: TaggedBody;
  impactSpeed: number;
  point: Vec2;
  materialA?: MaterialType;
  materialB?: MaterialType;
}

type ImpactListener = (impact: CollisionImpact) => void;

export class CollisionManager {
  private listeners = new Set<ImpactListener>();
  private boundHandler: ((event: Matter.IEventCollision<Matter.Engine>) => void) | null = null;
  private attachedEngine: Matter.Engine | null = null;

  public subscribe(listener: ImpactListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public attach(engine: Matter.Engine): void {
    this.detach();
    this.attachedEngine = engine;
    this.boundHandler = (event) => this.handleCollisionStart(event);
    Matter.Events.on(engine, 'collisionStart', this.boundHandler);
  }

  public detach(): void {
    if (this.attachedEngine && this.boundHandler) {
      Matter.Events.off(this.attachedEngine, 'collisionStart', this.boundHandler);
    }
    this.attachedEngine = null;
    this.boundHandler = null;
  }

  private handleCollisionStart(event: Matter.IEventCollision<Matter.Engine>): void {
    for (const pair of event.pairs) {
      const bodyA = pair.bodyA as TaggedBody;
      const bodyB = pair.bodyB as TaggedBody;

      // Ignore insignificant velocity or sleeping static-on-static contacts
      if (bodyA.isStatic && bodyB.isStatic) continue;

      const relVx = bodyA.velocity.x - bodyB.velocity.x;
      const relVy = bodyA.velocity.y - bodyB.velocity.y;
      const impactSpeed = Math.hypot(relVx, relVy);

      const isBirdPigHit =
        (bodyA.meta?.kind === 'bird' && bodyB.meta?.kind === 'pig') ||
        (bodyA.meta?.kind === 'pig' && bodyB.meta?.kind === 'bird');

      if (!isBirdPigHit && impactSpeed < 1.2) continue;

      const supportPoint = pair.collision.supports?.[0];
      const point: Vec2 = supportPoint
        ? { x: supportPoint.x, y: supportPoint.y }
        : {
            x: (bodyA.position.x + bodyB.position.x) * 0.5,
            y: (bodyA.position.y + bodyB.position.y) * 0.5,
          };

      const impact: CollisionImpact = {
        bodyA,
        bodyB,
        impactSpeed,
        point,
        materialA: bodyA.meta?.material,
        materialB: bodyB.meta?.material,
      };

      this.listeners.forEach((listener) => listener(impact));
    }
  }
}
