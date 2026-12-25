import type { Vec2 } from '../utils/math';
import { distance } from '../utils/math';
import type { GestureConfig, GestureEvent, GestureState } from './GestureTypes';

export interface GestureFrameInput {
  handDetected: boolean;
  cursor: Vec2;
  pinchRatio: number;
  timestampMs: number;
  /** Position of the currently loaded bird in logical coordinates, or null if none loaded */
  birdPosition: Vec2 | null;
  /** Whether the slingshot is currently ready to accept a grab */
  canGrab: boolean;
}

export class GestureRecognizer {
  private state: GestureState = 'IDLE';
  private config: GestureConfig;
  private isPinching = false;
  private grabStartPosition: Vec2 | null = null;
  private lastValidPosition: Vec2 | null = null;
  private trackingLostSinceMs: number | null = null;
  private releaseConsumed = false;

  constructor(config: GestureConfig) {
    this.config = { ...config };
  }

  public getState(): GestureState {
    return this.state;
  }

  public isCurrentlyPinching(): boolean {
    return this.isPinching;
  }

  public updateConfig(partial: Partial<GestureConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  public reset(): void {
    this.state = 'IDLE';
    this.isPinching = false;
    this.grabStartPosition = null;
    this.lastValidPosition = null;
    this.trackingLostSinceMs = null;
    this.releaseConsumed = false;
  }

  /**
   * Computes pinch ratio normalized by palm width (distance from index MCP to pinky MCP).
   */
  public static computePinchRatio(
    thumbTip: Vec2,
    indexTip: Vec2,
    indexMcp: Vec2,
    pinkyMcp: Vec2
  ): number {
    const palmSize = Math.max(distance(indexMcp, pinkyMcp), 1e-4);
    return distance(thumbTip, indexTip) / palmSize;
  }

  public update(input: GestureFrameInput): GestureEvent | null {
    const { handDetected, cursor, pinchRatio, timestampMs, birdPosition, canGrab } = input;

    // --- Handle tracking loss ---
    if (!handDetected) {
      if (this.state === 'DRAGGING' || this.state === 'TRACKING_LOST') {
        if (this.trackingLostSinceMs === null) {
          this.trackingLostSinceMs = timestampMs;
          this.state = 'TRACKING_LOST';
        }
        const elapsed = timestampMs - this.trackingLostSinceMs;
        if (elapsed >= this.config.trackingLostTimeoutMs) {
          const cancelPos = this.lastValidPosition ?? this.grabStartPosition ?? { x: 0, y: 0 };
          this.state = 'IDLE';
          this.isPinching = false;
          this.grabStartPosition = null;
          this.trackingLostSinceMs = null;
          this.releaseConsumed = false;
          return { type: 'CANCEL', position: cancelPos };
        }
        return null;
      }

      this.isPinching = false;
      this.releaseConsumed = false;
      this.state = 'IDLE';
      this.trackingLostSinceMs = null;
      return null;
    }

    // --- Hand is detected ---
    this.trackingLostSinceMs = null;
    this.lastValidPosition = { x: cursor.x, y: cursor.y };

    // Hysteresis pinch detection
    const wasPinching = this.isPinching;
    if (!this.isPinching && pinchRatio < this.config.pinchStartThreshold) {
      this.isPinching = true;
    } else if (this.isPinching && pinchRatio > this.config.pinchReleaseThreshold) {
      this.isPinching = false;
    }

    // Recover from temporary tracking loss while dragging
    if (this.state === 'TRACKING_LOST') {
      if (this.isPinching && this.grabStartPosition) {
        this.state = 'DRAGGING';
        return { type: 'DRAG', position: { x: cursor.x, y: cursor.y }, startPosition: this.grabStartPosition };
      } else {
        // Released or opened hand during loss -> safely cancel instead of accidental launch
        const cancelPos = this.lastValidPosition ?? this.grabStartPosition ?? { x: 0, y: 0 };
        this.state = 'IDLE';
        this.grabStartPosition = null;
        this.releaseConsumed = false;
        return { type: 'CANCEL', position: cancelPos };
      }
    }

    // One-shot transition after RELEASED
    if (this.state === 'RELEASED') {
      if (!this.isPinching) {
        this.state = 'IDLE';
        this.releaseConsumed = false;
      }
      return null;
    }

    // --- State machine ---
    if (this.state === 'IDLE') {
      if (this.isPinching && !wasPinching) {
        const nearBird =
          canGrab &&
          birdPosition !== null &&
          distance(cursor, birdPosition) <= this.config.grabRadius;

        if (nearBird && birdPosition) {
          this.state = 'DRAGGING';
          this.grabStartPosition = { x: birdPosition.x, y: birdPosition.y };
          this.releaseConsumed = false;
          return {
            type: 'GRAB',
            position: { x: cursor.x, y: cursor.y },
            startPosition: { x: birdPosition.x, y: birdPosition.y },
          };
        } else {
          this.state = 'PINCH_DETECTED';
        }
      }
      return null;
    }

    if (this.state === 'PINCH_DETECTED') {
      if (!this.isPinching) {
        this.state = 'IDLE';
        return null;
      }
      return null;
    }

    if (this.state === 'DRAGGING') {
      if (!this.isPinching && !this.releaseConsumed) {
        this.releaseConsumed = true;
        this.state = 'RELEASED';
        const startPos = this.grabStartPosition ?? { x: cursor.x, y: cursor.y };
        this.grabStartPosition = null;
        return {
          type: 'RELEASE',
          position: { x: cursor.x, y: cursor.y },
          startPosition: startPos,
        };
      }
      return {
        type: 'DRAG',
        position: { x: cursor.x, y: cursor.y },
        startPosition: this.grabStartPosition ?? undefined,
      };
    }

    return null;
  }
}
