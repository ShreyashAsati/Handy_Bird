import { GAME_CONFIG } from '../game/GameConfig';
import type { Vec2 } from '../utils/math';

export interface TrajectoryPoint {
  x: number;
  y: number;
  alpha: number;
  radius: number;
}

/**
 * Predicts approximate parabolic trajectory dots matching Matter.js gravity step
 * (gravity.y * gravity.scale * dt^2 where dt = 1000/60 ms).
 * Pure function — never mutates physics state.
 */
export function predictTrajectory(
  startPos: Vec2,
  initialVelocity: Vec2,
  dotCount: number = GAME_CONFIG.slingshot.trajectoryDotCount,
  stepTicks: number = GAME_CONFIG.slingshot.trajectoryStepTicks
): TrajectoryPoint[] {
  const points: TrajectoryPoint[] = [];
  if (Math.hypot(initialVelocity.x, initialVelocity.y) < 0.5) {
    return points;
  }

  const dtMs = 1000 / 60;
  // Exact match to Matter.js fixed step: dv = gravity.y * gravity.scale * dtMs^2
  const gravityPerTick = GAME_CONFIG.gravity * 0.001 * dtMs * dtMs;
  const airFriction = 0.008; // Matches bird's frictionAir in LevelManager

  let x = startPos.x;
  let y = startPos.y;
  let vx = initialVelocity.x;
  let vy = initialVelocity.y;

  const totalTicks = Math.ceil(dotCount * stepTicks);
  for (let tick = 1; tick <= totalTicks; tick++) {
    vx *= 1 - airFriction;
    vy = vy * (1 - airFriction) + gravityPerTick;
    x += vx;
    y += vy;

    if (y > GAME_CONFIG.groundY) break;

    if (tick % Math.round(stepTicks) === 0 || points.length === 0) {
      const idx = points.length;
      if (idx >= dotCount) break;
      const t = idx / Math.max(dotCount - 1, 1);
      points.push({
        x,
        y,
        alpha: Math.max(0.18, 0.92 - t * 0.72),
        radius: Math.max(3, 6.2 - t * 3.0),
      });
    }
  }

  return points;
}
