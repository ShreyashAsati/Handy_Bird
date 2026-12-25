import { describe, expect, it } from 'vitest';
import { mapLandmarkToLogical } from '../camera/coordinateMapper';
import { GestureRecognizer } from '../handTracking/GestureRecognizer';
import { LevelManager } from '../levels/LevelManager';
import { DamageManager } from '../physics/DamageManager';
import { PhysicsManager } from '../physics/PhysicsManager';
import { ScoreManager } from '../scoring/ScoreManager';
import { SlingshotController } from '../slingshot/SlingshotController';
import { predictTrajectory } from '../slingshot/TrajectoryPredictor';
import { clientToLogical, computeCoverCrop } from '../utils/coordinateUtils';

describe('Coordinate mapping & mirroring', () => {
  it('mirrors normalized x coordinates to match horizontally flipped video', () => {
    const pos = mapLandmarkToLogical(
      { x: 0.25, y: 0.5 },
      { videoWidth: 1280, videoHeight: 720, stageWidth: 1280, stageHeight: 720, mirror: true }
    );
    expect(pos.x).toBeCloseTo(960, 1);
    expect(pos.y).toBeCloseTo(360, 1);
  });

  it('accounts for object-fit: cover cropping on 4:3 video in 16:9 stage', () => {
    const crop = computeCoverCrop(640, 480, 1280, 720);
    expect(crop.visibleWidth).toBeCloseTo(1, 3);
    expect(crop.visibleHeight).toBeCloseTo(0.75, 3);
    expect(crop.offsetY).toBeCloseTo(0.125, 3);

    // Top visible edge in cropped 4:3 frame should map to y = 0
    const topPos = mapLandmarkToLogical(
      { x: 0.5, y: 0.125 },
      { videoWidth: 640, videoHeight: 480, stageWidth: 1280, stageHeight: 720, mirror: true }
    );
    expect(topPos.y).toBeCloseTo(0, 1);
    expect(topPos.x).toBeCloseTo(640, 1);
  });

  it('converts client pointer coordinates to logical 1280x720', () => {
    const pos = clientToLogical(400, 225, { left: 0, top: 0, width: 640, height: 360 });
    expect(pos.x).toBeCloseTo(800, 1);
    expect(pos.y).toBeCloseTo(450, 1);
  });
});

describe('GestureRecognizer FSM', () => {
  const birdPos = { x: 245, y: 540 };
  const makeRecognizer = () =>
    new GestureRecognizer({
      pinchStartThreshold: 0.30,
      pinchReleaseThreshold: 0.45,
      grabRadius: 70,
      trackingLostTimeoutMs: 400,
    });

  it('computes palm-normalized pinch ratio', () => {
    const ratio = GestureRecognizer.computePinchRatio(
      { x: 10, y: 10 },
      { x: 30, y: 10 },
      { x: 0, y: 0 },
      { x: 100, y: 0 }
    );
    expect(ratio).toBeCloseTo(0.2, 4);
  });

  it('ignores pinch when cursor is far from bird', () => {
    const r = makeRecognizer();
    const ev = r.update({
      handDetected: true,
      cursor: { x: 900, y: 200 },
      pinchRatio: 0.2,
      timestampMs: 100,
      birdPosition: birdPos,
      canGrab: true,
    });
    expect(ev).toBeNull();
    expect(r.getState()).toBe('PINCH_DETECTED');
  });

  it('applies hysteresis between pinch start and release', () => {
    const r = makeRecognizer();
    const grab = r.update({
      handDetected: true,
      cursor: { x: 245, y: 540 },
      pinchRatio: 0.25,
      timestampMs: 100,
      birdPosition: birdPos,
      canGrab: true,
    });
    expect(grab?.type).toBe('GRAB');
    expect(r.getState()).toBe('DRAGGING');

    // Noise in hysteresis band (0.38 is between 0.30 and 0.45) must stay DRAGGING
    const hold = r.update({
      handDetected: true,
      cursor: { x: 180, y: 560 },
      pinchRatio: 0.38,
      timestampMs: 130,
      birdPosition: birdPos,
      canGrab: false,
    });
    expect(hold?.type).toBe('DRAG');
    expect(r.getState()).toBe('DRAGGING');

    // Crossing above release threshold fires exactly one RELEASE event
    const release = r.update({
      handDetected: true,
      cursor: { x: 180, y: 560 },
      pinchRatio: 0.5,
      timestampMs: 160,
      birdPosition: birdPos,
      canGrab: false,
    });
    expect(release?.type).toBe('RELEASE');
    expect(r.getState()).toBe('RELEASED');

    // Subsequent frame still unpinched returns to IDLE with no duplicate release
    const after = r.update({
      handDetected: true,
      cursor: { x: 180, y: 560 },
      pinchRatio: 0.6,
      timestampMs: 190,
      birdPosition: birdPos,
      canGrab: false,
    });
    expect(after).toBeNull();
    expect(r.getState()).toBe('IDLE');
  });

  it('cancels drag safely without launching when tracking is lost past timeout', () => {
    const r = makeRecognizer();
    r.update({
      handDetected: true,
      cursor: { x: 245, y: 540 },
      pinchRatio: 0.2,
      timestampMs: 100,
      birdPosition: birdPos,
      canGrab: true,
    });

    const lostEarly = r.update({
      handDetected: false,
      cursor: { x: 0, y: 0 },
      pinchRatio: 1,
      timestampMs: 250,
      birdPosition: birdPos,
      canGrab: false,
    });
    expect(lostEarly).toBeNull();
    expect(r.getState()).toBe('TRACKING_LOST');

    const lostExpired = r.update({
      handDetected: false,
      cursor: { x: 0, y: 0 },
      pinchRatio: 1,
      timestampMs: 700,
      birdPosition: birdPos,
      canGrab: false,
    });
    expect(lostExpired?.type).toBe('CANCEL');
    expect(r.getState()).toBe('IDLE');
  });
});

describe('SlingshotController', () => {
  it('clamps pull radius and launches opposite the pull direction', () => {
    const sling = new SlingshotController({ x: 245, y: 642 }, 1.0);
    const rest = sling.getRestPosition();
    sling.beginDrag();

    // Pull way far down-left
    const pulled = sling.updateDrag({ x: rest.x - 500, y: rest.y + 300 });
    const dist = Math.hypot(pulled.x - rest.x, pulled.y - rest.y);
    expect(dist).toBeLessThanOrEqual(125.01);

    const launch = sling.release();
    expect(launch.launched).toBe(true);
    expect(launch.velocity.x).toBeGreaterThan(0);
    expect(launch.velocity.y).toBeLessThan(0);
    expect(Math.hypot(launch.velocity.x, launch.velocity.y)).toBeLessThanOrEqual(22.01);
  });

  it('does not launch for tiny accidental pull below threshold', () => {
    const sling = new SlingshotController({ x: 245, y: 642 }, 1.0);
    const rest = sling.getRestPosition();
    sling.beginDrag();
    sling.updateDrag({ x: rest.x - 5, y: rest.y + 4 });
    const launch = sling.release();
    expect(launch.launched).toBe(false);
  });

  it('predicts trajectory points without throwing', () => {
    const pts = predictTrajectory({ x: 200, y: 500 }, { x: 14, y: -12 }, 10, 2);
    expect(pts.length).toBeGreaterThan(0);
    expect(pts[0].x).toBeGreaterThan(200);
  });
});

describe('Damage, Scoring, and LevelManager', () => {
  it('ignores insignificant contacts below damage threshold', () => {
    const res = DamageManager.applyDamage(100, 1.5, 3.2);
    expect(res.appliedDamage).toBe(0);
    expect(res.remainingHp).toBe(100);
    expect(res.destroyed).toBe(false);
  });

  it('destroys entity when damage exceeds hp', () => {
    const res = DamageManager.applyDamage(50, 10, 2, 10);
    expect(res.appliedDamage).toBe(80);
    expect(res.remainingHp).toBe(0);
    expect(res.destroyed).toBe(true);
  });

  it('calculates score, unused bird bonus, and stars', () => {
    const sm = new ScoreManager({
      unusedBirdBonus: 10000,
      starThresholds: [12000, 22000, 32000],
    });
    sm.addPoints(15000);
    expect(sm.calculateStars()).toBe(1);
    sm.applyUnusedBirdBonus(2);
    expect(sm.getScore()).toBe(35000);
    expect(sm.calculateStars()).toBe(3);
  });

  it('loads and resets Level 1 cleanly into PhysicsManager', () => {
    const physics = new PhysicsManager();
    const lm = new LevelManager();
    const loaded1 = lm.loadLevelIntoPhysics(physics);
    expect(loaded1.birds.length).toBe(3);
    expect(loaded1.pigs.length).toBe(3);
    expect(loaded1.blocks.length).toBeGreaterThan(8);

    const loaded2 = lm.loadLevelIntoPhysics(physics);
    expect(loaded2.birds.length).toBe(3);
    expect(loaded2.pigs.length).toBe(3);
    physics.dispose();
  });

  it('keeps pigs stable across all 5 levels without falling over 2 seconds of gravity', () => {
    const lm = new LevelManager();
    const levels = lm.getLevels();
    expect(levels.length).toBe(5);

    for (let lvlIdx = 0; lvlIdx < levels.length; lvlIdx++) {
      const physics = new PhysicsManager();
      const level = lm.selectLevel(lvlIdx);
      const loaded = lm.loadLevelIntoPhysics(physics, level);
      const initialY = loaded.pigs.map((p) => p.body.position.y);

      for (let i = 0; i < 120; i++) {
        physics.step(1 / 60);
      }

      loaded.pigs.forEach((pig, idx) => {
        // Every pig in every level must stay near its starting height
        expect(
          Math.abs(pig.body.position.y - initialY[idx]),
          `Level ${level.id} ${pig.id} moved unexpectedly`
        ).toBeLessThan(6);
      });
      physics.dispose();
    }
  });

  it('launches a previously static bird with finite coordinates along an arc', () => {
    const physics = new PhysicsManager();
    const lm = new LevelManager();
    const loaded = lm.loadLevelIntoPhysics(physics);
    const bird = loaded.birds[0];
    physics.setBodyPosition(bird.body, { x: 180, y: 500 });
    physics.launchBody(bird.body, { x: 14, y: -9 });

    expect(Number.isFinite(bird.body.mass)).toBe(true);
    expect(bird.body.inverseMass).toBeGreaterThan(0);

    for (let i = 0; i < 20; i++) {
      physics.step(1 / 60);
    }

    expect(Number.isFinite(bird.body.position.x)).toBe(true);
    expect(Number.isFinite(bird.body.position.y)).toBe(true);
    expect(bird.body.position.x).toBeGreaterThan(350);
    expect(bird.body.position.y).toBeLessThan(500);
    physics.dispose();
  });
});
