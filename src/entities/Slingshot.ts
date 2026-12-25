import type { Vec2 } from '../utils/math';

export interface SlingshotState {
  anchor: Vec2;
  backFork: Vec2;
  frontFork: Vec2;
  restPosition: Vec2;
  currentPullPosition: Vec2;
  isDragging: boolean;
  pullRatio: number; // 0..1
  snapBackTimer: number; // >0 while animating elastic snap back
  snapStartOffset: Vec2;
}
