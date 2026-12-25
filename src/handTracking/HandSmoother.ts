import type { Vec2 } from '../utils/math';
import { clamp, lerp } from '../utils/math';

/**
 * Exponential moving average smoother for hand cursor coordinates and pinch ratio.
 * `smoothing` ranges from 0 (no smoothing / instant) to 0.95 (very smooth / slower).
 */
export class HandSmoother {
  private smoothedPos: Vec2 | null = null;
  private smoothedRatio: number | null = null;
  private smoothing: number;

  constructor(smoothing = 0.35) {
    this.smoothing = clamp(smoothing, 0, 0.95);
  }

  public setSmoothing(smoothing: number): void {
    this.smoothing = clamp(smoothing, 0, 0.95);
  }

  public smoothPosition(raw: Vec2): Vec2 {
    if (!this.smoothedPos) {
      this.smoothedPos = { x: raw.x, y: raw.y };
      return { x: raw.x, y: raw.y };
    }
    const alpha = 1 - this.smoothing;
    this.smoothedPos = {
      x: lerp(this.smoothedPos.x, raw.x, alpha),
      y: lerp(this.smoothedPos.y, raw.y, alpha),
    };
    return { x: this.smoothedPos.x, y: this.smoothedPos.y };
  }

  public smoothRatio(raw: number): number {
    if (this.smoothedRatio === null) {
      this.smoothedRatio = raw;
      return raw;
    }
    const alpha = 1 - this.smoothing * 0.85;
    this.smoothedRatio = lerp(this.smoothedRatio, raw, alpha);
    return this.smoothedRatio;
  }

  public reset(): void {
    this.smoothedPos = null;
    this.smoothedRatio = null;
  }
}
