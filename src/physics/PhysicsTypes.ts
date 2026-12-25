import type Matter from 'matter-js';

export type MaterialType = 'WOOD' | 'STONE' | 'GLASS';

export type EntityKind = 'bird' | 'pig' | 'block' | 'ground';

export interface MaterialProperties {
  density: number;
  friction: number;
  restitution: number;
  durability: number;
  damageThreshold: number;
  scoreValue: number;
  fillColor: string;
  strokeColor: string;
  highlightColor: string;
}

export const MATERIAL_PROPERTIES: Record<MaterialType, MaterialProperties> = {
  WOOD: {
    density: 0.0022,
    friction: 0.65,
    restitution: 0.15,
    durability: 60,
    damageThreshold: 2.2,
    scoreValue: 500,
    fillColor: '#C68B45',
    strokeColor: '#6B421A',
    highlightColor: '#E3B06B',
  },
  STONE: {
    density: 0.0046,
    friction: 0.8,
    restitution: 0.08,
    durability: 210,
    damageThreshold: 5.5,
    scoreValue: 800,
    fillColor: '#8B95A1',
    strokeColor: '#47505A',
    highlightColor: '#B3BDC8',
  },
  GLASS: {
    density: 0.0014,
    friction: 0.35,
    restitution: 0.2,
    durability: 45,
    damageThreshold: 2.0,
    scoreValue: 400,
    fillColor: 'rgba(135, 212, 245, 0.72)',
    strokeColor: '#3C8DAD',
    highlightColor: 'rgba(225, 248, 255, 0.9)',
  },
};

export interface PhysicsBodyMeta {
  id: string;
  kind: EntityKind;
  material?: MaterialType;
}

export type TaggedBody = Matter.Body & {
  meta?: PhysicsBodyMeta;
};
