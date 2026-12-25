import type Matter from 'matter-js';
import type { MaterialType } from '../physics/PhysicsTypes';

export interface BlockConfig {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  material: MaterialType;
}

export interface BlockEntity {
  id: string;
  width: number;
  height: number;
  material: MaterialType;
  body: Matter.Body;
  hp: number;
  maxHp: number;
  damageThreshold: number;
  scoreValue: number;
  destroyed: boolean;
  hitFlashTimer: number;
}
