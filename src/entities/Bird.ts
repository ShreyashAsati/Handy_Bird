import type Matter from 'matter-js';
import type { Vec2 } from '../utils/math';

export type BirdType = 'standard';

export type BirdState = 'queued' | 'loaded' | 'dragging' | 'launched' | 'removed';

export interface BirdConfig {
  id: string;
  type: BirdType;
  radius: number;
  density: number;
  friction: number;
  restitution: number;
}

export interface BirdEntity {
  id: string;
  type: BirdType;
  radius: number;
  body: Matter.Body;
  state: BirdState;
  trail: Vec2[];
  launchedAtMs: number | null;
  expression: 'determined' | 'excited' | 'dizzy';
}

export const DEFAULT_BIRD_CONFIG: Omit<BirdConfig, 'id'> = {
  type: 'standard',
  radius: 23,
  density: 0.0042,
  friction: 0.55,
  restitution: 0.38,
};
