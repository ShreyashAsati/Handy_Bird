import type { Vec2 } from '../utils/math';

export type GestureState =
  | 'IDLE'
  | 'PINCH_DETECTED'
  | 'DRAGGING'
  | 'RELEASED'
  | 'TRACKING_LOST';

export type TrackingStatus =
  | 'initializing'
  | 'searching'
  | 'detected'
  | 'ready'
  | 'error';

export interface HandLandmarkSet {
  /** Logical 1280x720 coordinates for all 21 landmarks (already mirrored) */
  points: Vec2[];
  /** Midpoint of thumb tip (4) and index tip (8) in logical coordinates */
  cursor: Vec2;
  thumbTip: Vec2;
  indexTip: Vec2;
  indexMcp: Vec2;
  pinkyMcp: Vec2;
  wrist: Vec2;
  /** Normalized pinch distance = dist(thumbTip, indexTip) / dist(indexMcp, pinkyMcp) */
  pinchRatio: number;
  timestampMs: number;
}

export interface GestureEvent {
  type: 'GRAB' | 'DRAG' | 'RELEASE' | 'CANCEL';
  position: Vec2;
  startPosition?: Vec2;
}

export interface GestureConfig {
  pinchStartThreshold: number;
  pinchReleaseThreshold: number;
  grabRadius: number;
  trackingLostTimeoutMs: number;
}

export const HAND_LANDMARK_INDICES = {
  WRIST: 0,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_TIP: 8,
  PINKY_MCP: 17,
} as const;

export const HAND_CONNECTIONS: ReadonlyArray<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];
