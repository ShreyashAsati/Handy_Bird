import { GAME_CONFIG } from '../game/GameConfig';
import type { SlingshotState } from '../entities/Slingshot';
import {
  clampVectorLength,
  vecAdd,
  vecLength,
  vecScale,
  vecSub,
  type Vec2,
} from '../utils/math';

export interface LaunchResult {
  launched: boolean;
  velocity: Vec2;
  pullDistance: number;
}

export class SlingshotController {
  private state: SlingshotState;
  private maxPullRadius: number;
  private minPullDistance: number;
  private maxLaunchSpeed: number;
  private baseVelocityFactor: number;
  private launchSensitivity: number;

  private buildSlingshotState(anchor: Vec2): SlingshotState {
    const h = GAME_CONFIG.slingshot.heightOffset;
    const restPosition = { x: anchor.x, y: anchor.y - h };
    return {
      anchor: { ...anchor },
      backFork: { x: anchor.x + 20, y: anchor.y - h - 11 },
      frontFork: { x: anchor.x - 18, y: anchor.y - h - 7 },
      restPosition,
      currentPullPosition: { ...restPosition },
      isDragging: false,
      pullRatio: 0,
      snapBackTimer: 0,
      snapStartOffset: { x: 0, y: 0 },
    };
  }

  constructor(anchor: Vec2, launchSensitivity = 1.0) {
    this.maxPullRadius = GAME_CONFIG.slingshot.maxPullRadius;
    this.minPullDistance = GAME_CONFIG.slingshot.minPullDistance;
    this.maxLaunchSpeed = GAME_CONFIG.slingshot.maxLaunchSpeed;
    this.baseVelocityFactor = GAME_CONFIG.slingshot.baseVelocityFactor;
    this.launchSensitivity = launchSensitivity;
    this.state = this.buildSlingshotState(anchor);
  }

  public setAnchor(anchor: Vec2): void {
    this.state = this.buildSlingshotState(anchor);
  }

  public setLaunchSensitivity(sensitivity: number): void {
    this.launchSensitivity = Math.max(0.4, Math.min(2.0, sensitivity));
  }

  public getState(): SlingshotState {
    return this.state;
  }

  public getRestPosition(): Vec2 {
    return { ...this.state.restPosition };
  }

  public beginDrag(position?: Vec2): void {
    this.state.isDragging = true;
    this.state.snapBackTimer = 0;
    if (position) {
      this.updateDrag(position);
    }
  }

  public updateDrag(cursorPosition: Vec2): Vec2 {
    const rawOffset = vecSub(cursorPosition, this.state.restPosition);
    const clampedOffset = clampVectorLength(rawOffset, this.maxPullRadius);
    const pullPos = vecAdd(this.state.restPosition, clampedOffset);

    // Keep the pulled bird safely above the ground line
    const maxY = this.state.anchor.y - 32;
    if (pullPos.y > maxY) {
      pullPos.y = maxY;
    }

    this.state.currentPullPosition = pullPos;
    this.state.pullRatio = Math.min(1, vecLength(vecSub(pullPos, this.state.restPosition)) / this.maxPullRadius);
    return pullPos;
  }

  public computeLaunchVelocity(fromPosition = this.state.currentPullPosition): LaunchResult {
    const pullOffset = vecSub(fromPosition, this.state.restPosition);
    const pullDistance = vecLength(pullOffset);

    if (pullDistance < this.minPullDistance) {
      return {
        launched: false,
        velocity: { x: 0, y: 0 },
        pullDistance,
      };
    }

    // Launch opposite the pull direction
    const rawVelocity = vecScale(
      pullOffset,
      -this.baseVelocityFactor * this.launchSensitivity
    );
    const velocity = clampVectorLength(rawVelocity, this.maxLaunchSpeed);

    return {
      launched: true,
      velocity,
      pullDistance,
    };
  }

  public release(): LaunchResult {
    const result = this.computeLaunchVelocity(this.state.currentPullPosition);
    const releaseOffset = vecSub(this.state.currentPullPosition, this.state.restPosition);

    this.state.isDragging = false;
    this.state.pullRatio = 0;

    if (result.launched) {
      this.state.snapBackTimer = 0.28;
      this.state.snapStartOffset = releaseOffset;
    } else {
      this.state.snapBackTimer = 0.16;
      this.state.snapStartOffset = releaseOffset;
    }

    this.state.currentPullPosition = { ...this.state.restPosition };
    return result;
  }

  public cancelDrag(): void {
    const releaseOffset = vecSub(this.state.currentPullPosition, this.state.restPosition);
    this.state.isDragging = false;
    this.state.pullRatio = 0;
    this.state.snapBackTimer = 0.18;
    this.state.snapStartOffset = releaseOffset;
    this.state.currentPullPosition = { ...this.state.restPosition };
  }

  public update(deltaSeconds: number): void {
    if (this.state.snapBackTimer > 0) {
      this.state.snapBackTimer = Math.max(0, this.state.snapBackTimer - deltaSeconds);
    }
  }
}
