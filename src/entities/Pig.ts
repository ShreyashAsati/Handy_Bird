import type Matter from 'matter-js';

export type PigSize = 'small' | 'medium' | 'large';

export interface PigConfig {
  id: string;
  x: number;
  y: number;
  radius: number;
  durability: number;
  damageThreshold: number;
  scoreValue: number;
}

export interface PigEntity {
  id: string;
  radius: number;
  body: Matter.Body;
  hp: number;
  maxHp: number;
  damageThreshold: number;
  scoreValue: number;
  eliminated: boolean;
  hitFlashTimer: number;
  blinkPhase: number;
}

export const DEFAULT_PIG_STATS = {
  radius: 23,
  durability: 38,
  damageThreshold: 2.1,
  scoreValue: 5000,
  density: 0.0024,
  friction: 0.92,
  restitution: 0.05,
};
