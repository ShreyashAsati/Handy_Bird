import type { AudioManager } from '../audio/AudioManager';
import type { CameraManager } from '../camera/CameraManager';
import type { BirdEntity } from '../entities/Bird';
import type { BlockEntity } from '../entities/Block';
import type { PigEntity } from '../entities/Pig';
import { GestureRecognizer } from '../handTracking/GestureRecognizer';
import type { HandTrackingManager } from '../handTracking/HandTrackingManager';
import { LevelManager } from '../levels/LevelManager';
import type { CollisionImpact } from '../physics/CollisionManager';
import { DamageManager } from '../physics/DamageManager';
import { PhysicsManager } from '../physics/PhysicsManager';
import { MATERIAL_PROPERTIES } from '../physics/PhysicsTypes';
import { ScoreManager } from '../scoring/ScoreManager';
import { SlingshotController } from '../slingshot/SlingshotController';
import { predictTrajectory } from '../slingshot/TrajectoryPredictor';
import type { ContextualHint, HudSnapshot } from '../app/gameState';
import { distance, type Vec2 } from '../utils/math';
import { DEFAULT_SETTINGS, GAME_CONFIG, type GameSettings } from './GameConfig';
import { GameLoop } from './GameLoop';
import {
  GameRenderer,
  type FloatingScore,
  type Particle,
} from './GameRenderer';

export type GameOutcome = 'victory' | 'defeat';

export interface GameEngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onOutcome: (outcome: GameOutcome, hud: HudSnapshot) => void;
}

/**
 * Central orchestrator running outside React render cycles.
 * Owns the physics world, slingshot, gesture recognition, rendering loop,
 * particles, object settling detection, and level state transitions.
 */
export class GameEngine {
  private readonly physics: PhysicsManager;
  private readonly levelManager: LevelManager;
  private readonly scoreManager: ScoreManager;
  private readonly slingshot: SlingshotController;
  private readonly gestureRecognizer: GestureRecognizer;
  private readonly renderer: GameRenderer;
  private readonly loop: GameLoop;
  private readonly audio: AudioManager;
  private readonly camera: CameraManager;
  private readonly handTracking: HandTrackingManager;
  private readonly callbacks: GameEngineCallbacks;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };

  private birds: BirdEntity[] = [];
  private pigs: PigEntity[] = [];
  private blocks: BlockEntity[] = [];
  private activeBirdIndex = -1;
  private particles: Particle[] = [];
  private floatingScores: FloatingScore[] = [];

  private isPaused = false;
  private isMouseDragging = false;
  private waitingForSettle = false;
  private settleElapsedMs = 0;
  private lastLaunchTimeMs = 0;
  private levelStartedAtMs = 0;
  private outcomeTriggered = false;
  private timeSec = 0;
  private lastHudKey = '';
  private trailTickCounter = 0;

  private unsubscribeCollisions: (() => void) | null = null;

  constructor(
    audio: AudioManager,
    camera: CameraManager,
    handTracking: HandTrackingManager,
    callbacks: GameEngineCallbacks
  ) {
    this.audio = audio;
    this.camera = camera;
    this.handTracking = handTracking;
    this.callbacks = callbacks;

    this.physics = new PhysicsManager();
    this.levelManager = new LevelManager();
    const initialLevel = this.levelManager.getCurrentLevel();
    this.scoreManager = new ScoreManager(initialLevel.scoring);
    this.slingshot = new SlingshotController(
      initialLevel.slingshotAnchor,
      this.settings.launchSensitivity
    );
    this.gestureRecognizer = new GestureRecognizer({
      pinchStartThreshold: this.settings.pinchStartThreshold,
      pinchReleaseThreshold: this.settings.pinchReleaseThreshold,
      grabRadius: GAME_CONFIG.slingshot.grabRadius,
      trackingLostTimeoutMs: GAME_CONFIG.handTracking.trackingLostTimeoutMs,
    });
    this.renderer = new GameRenderer();
    this.loop = new GameLoop((dt, nowMs) => this.tick(dt, nowMs));

    this.unsubscribeCollisions = this.physics.collisions.subscribe((impact) =>
      this.handleCollision(impact)
    );
  }

  public attachCanvas(canvas: HTMLCanvasElement | null): void {
    this.canvas = canvas;
    if (canvas) {
      canvas.width = GAME_CONFIG.logicalWidth;
      canvas.height = GAME_CONFIG.logicalHeight;
      this.ctx = canvas.getContext('2d');
    } else {
      this.ctx = null;
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.gestureRecognizer.updateConfig({
      pinchStartThreshold: settings.pinchStartThreshold,
      pinchReleaseThreshold: settings.pinchReleaseThreshold,
    });
    this.handTracking.setSmoothing(settings.handSmoothing);
    this.slingshot.setLaunchSensitivity(settings.launchSensitivity);
    this.audio.setEnabled(settings.soundEnabled);
    this.audio.setVolume(settings.volume);
  }

  public startLevel(levelIndex = 0): void {
    const level = this.levelManager.selectLevel(levelIndex);
    this.slingshot.setAnchor(level.slingshotAnchor);
    this.scoreManager.setConfig(level.scoring);
    this.scoreManager.reset();

    const loaded = this.levelManager.loadLevelIntoPhysics(this.physics, level);
    this.birds = loaded.birds;
    this.pigs = loaded.pigs;
    this.blocks = loaded.blocks;
    this.particles = [];
    this.floatingScores = [];
    this.activeBirdIndex = -1;
    this.waitingForSettle = false;
    this.settleElapsedMs = 0;
    this.lastLaunchTimeMs = 0;
    this.levelStartedAtMs = performance.now();
    this.outcomeTriggered = false;
    this.isPaused = false;
    this.isMouseDragging = false;
    this.gestureRecognizer.reset();

    this.loadNextBird();
    this.emitHud(true);

    if (!this.loop.isRunning()) {
      this.loop.start();
    }
  }

  public restartLevel(): void {
    this.startLevel(this.levelManager.getLevels().indexOf(this.levelManager.getCurrentLevel()));
  }

  public nextLevel(): boolean {
    const next = this.levelManager.prepareNextLevel();
    if (!next) return false;
    this.startLevel(this.levelManager.getLevels().indexOf(next));
    return true;
  }

  public pause(): void {
    this.isPaused = true;
    this.emitHud(true);
  }

  public resume(): void {
    this.isPaused = false;
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.outcomeTriggered) return;
    this.isPaused = !this.isPaused;
    this.emitHud(true);
  }

  public stop(): void {
    this.loop.stop();
    this.isMouseDragging = false;
    this.gestureRecognizer.reset();
  }

  public dispose(): void {
    this.stop();
    if (this.unsubscribeCollisions) {
      this.unsubscribeCollisions();
      this.unsubscribeCollisions = null;
    }
    this.physics.dispose();
  }

  // --- Mouse Fallback Controls ---

  public handlePointerDown(logicalPos: Vec2): boolean {
    if (this.isPaused || this.outcomeTriggered) return false;
    const bird = this.getActiveBird();
    if (!bird || bird.state !== 'loaded') return false;

    const birdPos = bird.body.position;
    if (distance(logicalPos, birdPos) <= GAME_CONFIG.slingshot.grabRadius) {
      this.isMouseDragging = true;
      bird.state = 'dragging';
      this.slingshot.beginDrag(logicalPos);
      this.physics.setBodyPosition(bird.body, this.slingshot.getState().currentPullPosition);
      this.audio.unlock();
      this.audio.playGrab();
      this.emitHud(true);
      return true;
    }
    return false;
  }

  public handlePointerMove(logicalPos: Vec2): void {
    if (!this.isMouseDragging || this.isPaused || this.outcomeTriggered) return;
    const bird = this.getActiveBird();
    if (!bird || bird.state !== 'dragging') return;
    const pullPos = this.slingshot.updateDrag(logicalPos);
    this.physics.setBodyPosition(bird.body, pullPos);
  }

  public handlePointerUp(): void {
    if (!this.isMouseDragging) return;
    this.isMouseDragging = false;
    this.releaseActiveBird();
  }

  // --- Internal Loop ---

  private getActiveBird(): BirdEntity | null {
    if (this.activeBirdIndex < 0 || this.activeBirdIndex >= this.birds.length) {
      return null;
    }
    return this.birds[this.activeBirdIndex];
  }

  private getRemainingBirdsCount(): number {
    return this.birds.filter(
      (b) => b.state !== 'launched' && b.state !== 'removed'
    ).length;
  }

  private getRemainingPigsCount(): number {
    return this.pigs.filter((p) => !p.eliminated).length;
  }

  private loadNextBird(): boolean {
    const nextIdx = this.birds.findIndex((b) => b.state === 'queued');
    if (nextIdx === -1) {
      this.activeBirdIndex = -1;
      return false;
    }
    this.activeBirdIndex = nextIdx;
    const bird = this.birds[nextIdx];
    bird.state = 'loaded';
    this.physics.setBodyStatic(bird.body, true);
    this.physics.setBodyPosition(bird.body, this.slingshot.getRestPosition());
    this.gestureRecognizer.reset();
    return true;
  }

  private releaseActiveBird(): void {
    const bird = this.getActiveBird();
    if (!bird || bird.state !== 'dragging') return;

    const launch = this.slingshot.release();
    if (!launch.launched) {
      // Pull too small — snap bird gently back to slingshot
      bird.state = 'loaded';
      this.physics.setBodyPosition(bird.body, this.slingshot.getRestPosition());
      this.emitHud(true);
      return;
    }

    bird.state = 'launched';
    bird.launchedAtMs = performance.now();
    bird.trail = [{ x: bird.body.position.x, y: bird.body.position.y }];
    this.physics.launchBody(bird.body, launch.velocity);
    this.audio.playLaunch();

    this.spawnBurst(bird.body.position, '#FFF7ED', 10, 4, 'circle');
    this.waitingForSettle = true;
    this.settleElapsedMs = 0;
    this.lastLaunchTimeMs = performance.now();
    this.emitHud(true);
  }

  private tick(deltaSeconds: number, nowMs: number): void {
    this.timeSec += deltaSeconds;

    // 1. Hand tracking runs even when paused so user can see camera tracking status
    const video = this.camera.getVideoElement();
    const stageWidth = this.canvas?.clientWidth || GAME_CONFIG.logicalWidth;
    const stageHeight = this.canvas?.clientHeight || GAME_CONFIG.logicalHeight;
    const hand = this.handTracking.processFrame(video, stageWidth, stageHeight, nowMs);

    // 2. Process gesture FSM when actively playing
    if (!this.isPaused && !this.outcomeTriggered && !this.isMouseDragging) {
      const bird = this.getActiveBird();
      const canGrab = bird !== null && bird.state === 'loaded';
      const birdPos = bird ? { x: bird.body.position.x, y: bird.body.position.y } : null;

      const event = this.gestureRecognizer.update({
        handDetected: hand !== null,
        cursor: hand ? hand.cursor : { x: 0, y: 0 },
        pinchRatio: hand ? hand.pinchRatio : 1,
        timestampMs: nowMs,
        birdPosition: birdPos,
        canGrab,
      });

      if (event) {
        if (event.type === 'GRAB' && bird && bird.state === 'loaded') {
          bird.state = 'dragging';
          this.slingshot.beginDrag(event.position);
          this.physics.setBodyPosition(bird.body, this.slingshot.getState().currentPullPosition);
          this.audio.unlock();
          this.audio.playGrab();
          this.emitHud(true);
        } else if (event.type === 'DRAG' && bird && bird.state === 'dragging') {
          const pullPos = this.slingshot.updateDrag(event.position);
          this.physics.setBodyPosition(bird.body, pullPos);
        } else if (event.type === 'RELEASE' && bird && bird.state === 'dragging') {
          this.releaseActiveBird();
        } else if (event.type === 'CANCEL' && bird && bird.state === 'dragging') {
          this.slingshot.cancelDrag();
          bird.state = 'loaded';
          this.physics.setBodyPosition(bird.body, this.slingshot.getRestPosition());
          this.emitHud(true);
        }
      }
    }

    // 3. Step simulation when unpaused
    if (!this.isPaused) {
      this.slingshot.update(deltaSeconds);
      this.physics.step(deltaSeconds);
      this.updateEntities(deltaSeconds, nowMs);
      this.updateParticles(deltaSeconds);
      this.updateFloatingScores(deltaSeconds);
      this.checkSettlingAndOutcome(deltaSeconds, nowMs);
    }

    // 4. Render frame
    if (this.ctx) {
      const bird = this.getActiveBird();
      const sState = this.slingshot.getState();
      const launchPreview = sState.isDragging && bird
        ? this.slingshot.computeLaunchVelocity(sState.currentPullPosition)
        : null;
      const trajectory =
        launchPreview && launchPreview.launched
          ? predictTrajectory(sState.currentPullPosition, launchPreview.velocity)
          : [];

      const level = this.levelManager.getCurrentLevel();
      this.renderer.render(this.ctx, {
        timeSec: this.timeSec,
        background: level.background,
        slingshot: sState,
        birds: this.birds,
        pigs: this.pigs,
        blocks: this.blocks,
        particles: this.particles,
        floatingScores: this.floatingScores,
        trajectory,
        hand,
        isPinching: this.gestureRecognizer.isCurrentlyPinching(),
        isGrabbing: sState.isDragging,
        activeBirdPos: bird ? { x: bird.body.position.x, y: bird.body.position.y } : null,
        canGrab: bird !== null && bird.state === 'loaded' && !this.outcomeTriggered,
        settings: this.settings,
      });
    }

    this.emitHud(false);
  }

  private updateEntities(deltaSeconds: number, _nowMs: number): void {
    // Bird trails & out-of-bounds poof cleanup
    this.trailTickCounter++;
    for (const bird of this.birds) {
      if (bird.state === 'launched') {
        if (this.trailTickCounter % 2 === 0) {
          const speed = Math.hypot(bird.body.velocity.x, bird.body.velocity.y);
          if (speed > 1.2) {
            bird.trail.push({ x: bird.body.position.x, y: bird.body.position.y });
            if (bird.trail.length > 48) {
              bird.trail.shift();
            }
          }
        }
        if (
          bird.body.position.y > GAME_CONFIG.worldBounds.bottom ||
          bird.body.position.x < GAME_CONFIG.worldBounds.left ||
          bird.body.position.x > GAME_CONFIG.worldBounds.right
        ) {
          this.poofBird(bird, false);
        }
      }
    }

    // Block flash timers & out-of-bounds cleanup
    for (const block of this.blocks) {
      if (block.destroyed) continue;
      if (block.hitFlashTimer > 0) {
        block.hitFlashTimer = Math.max(0, block.hitFlashTimer - deltaSeconds);
      }
      if (
        block.body.position.y > GAME_CONFIG.worldBounds.bottom ||
        block.body.position.x < GAME_CONFIG.worldBounds.left ||
        block.body.position.x > GAME_CONFIG.worldBounds.right
      ) {
        this.destroyBlock(block);
      }
    }

    // Pig flash timers & out-of-bounds elimination
    for (const pig of this.pigs) {
      if (pig.eliminated) continue;
      if (pig.hitFlashTimer > 0) {
        pig.hitFlashTimer = Math.max(0, pig.hitFlashTimer - deltaSeconds);
      }
      if (
        pig.body.position.y > GAME_CONFIG.worldBounds.bottom ||
        pig.body.position.x < GAME_CONFIG.worldBounds.left ||
        pig.body.position.x > GAME_CONFIG.worldBounds.right
      ) {
        this.eliminatePig(pig);
      }
    }
  }

  private handleCollision(impact: CollisionImpact): void {
    if (this.outcomeTriggered) return;
    // Ignore tiny settling contacts immediately after level load
    if (performance.now() - this.levelStartedAtMs < 900) return;

    const { bodyA, bodyB, impactSpeed, materialA, materialB } = impact;
    const hitMaterial = materialA ?? materialB;

    // Direct bird-to-pig contact blasts the pig immediately like the classic game
    const birdPigTargetId =
      bodyA.meta?.kind === 'bird' && bodyB.meta?.kind === 'pig'
        ? bodyB.meta.id
        : bodyB.meta?.kind === 'bird' && bodyA.meta?.kind === 'pig'
        ? bodyA.meta.id
        : null;

    if (birdPigTargetId) {
      const pig = this.pigs.find((p) => p.id === birdPigTargetId && !p.eliminated);
      if (pig) {
        this.eliminatePig(pig);
      }
      return;
    }

    // A pig falling onto the ground or struck by falling debris blasts cleanly
    if (impactSpeed >= 3.2) {
      const fallingPigId =
        bodyA.meta?.kind === 'pig' && (bodyB.meta?.kind === 'ground' || bodyB.meta?.kind === 'block')
          ? bodyA.meta.id
          : bodyB.meta?.kind === 'pig' && (bodyA.meta?.kind === 'ground' || bodyA.meta?.kind === 'block')
          ? bodyB.meta.id
          : null;
      if (fallingPigId) {
        const pig = this.pigs.find((p) => p.id === fallingPigId && !p.eliminated);
        if (pig) {
          this.eliminatePig(pig);
          return;
        }
      }
    }

    if (impactSpeed > 2.2) {
      this.audio.playImpact(hitMaterial, Math.min(1, impactSpeed / 14));
    }

    this.applyImpactToBody(bodyA.meta?.id, bodyA.meta?.kind, impactSpeed);
    this.applyImpactToBody(bodyB.meta?.id, bodyB.meta?.kind, impactSpeed);
  }

  private applyImpactToBody(
    id: string | undefined,
    kind: string | undefined,
    impactSpeed: number
  ): void {
    if (!id || !kind) return;

    if (kind === 'block') {
      const block = this.blocks.find((b) => b.id === id && !b.destroyed);
      if (!block) return;
      const result = DamageManager.applyDamage(
        block.hp,
        impactSpeed,
        block.damageThreshold,
        11
      );
      if (result.appliedDamage > 0) {
        block.hp = result.remainingHp;
        block.hitFlashTimer = 0.08;
        if (result.destroyed) {
          this.destroyBlock(block);
        }
      }
    } else if (kind === 'pig') {
      const pig = this.pigs.find((p) => p.id === id && !p.eliminated);
      if (!pig) return;
      const result = DamageManager.applyDamage(
        pig.hp,
        impactSpeed,
        pig.damageThreshold,
        18
      );
      if (result.appliedDamage > 0) {
        pig.hp = result.remainingHp;
        pig.hitFlashTimer = 0.1;
        if (result.destroyed) {
          this.eliminatePig(pig);
        }
      }
    }
  }

  private poofBird(bird: BirdEntity, withEffects = true): void {
    if (bird.state === 'removed') return;
    const pos = { x: bird.body.position.x, y: bird.body.position.y };
    bird.state = 'removed';
    bird.trail = [];
    this.physics.removeBody(bird.body);

    if (withEffects) {
      this.audio.playBirdPoof();
      // Cartoon white smoke puff + red feather burst
      this.spawnBurst(pos, '#F8FAFC', 14, 4.5, 'circle');
      this.spawnBurst(pos, '#E11D48', 8, 5.2, 'rect');
    }
  }

  private removeLaunchedBirds(): void {
    for (const bird of this.birds) {
      if (bird.state === 'launched') {
        this.poofBird(bird, true);
      }
    }
  }

  private destroyBlock(block: BlockEntity): void {
    if (block.destroyed) return;
    block.destroyed = true;
    const pos = { x: block.body.position.x, y: block.body.position.y };
    this.physics.removeBody(block.body);
    this.scoreManager.addPoints(block.scoreValue);
    this.audio.playDestroy(block.material);

    const mat = MATERIAL_PROPERTIES[block.material];
    this.spawnBurst(pos, mat.fillColor, 12, 6, 'rect');
    this.spawnFloatingScore(pos, `+${block.scoreValue}`, '#FDE68A');
  }

  private eliminatePig(pig: PigEntity): void {
    if (pig.eliminated) return;
    pig.eliminated = true;
    const pos = { x: pig.body.position.x, y: pig.body.position.y };
    this.physics.removeBody(pig.body);
    this.scoreManager.addPoints(pig.scoreValue);
    this.audio.playPigEliminated();

    this.spawnBurst(pos, '#8BE85D', 18, 7, 'circle');
    this.spawnFloatingScore(pos, `+${pig.scoreValue}`, '#4ADE80');
    this.emitHud(true);
  }

  private checkSettlingAndOutcome(deltaSeconds: number, nowMs: number): void {
    if (this.outcomeTriggered) return;

    // Immediate victory check if all pigs are eliminated
    const remainingPigs = this.getRemainingPigsCount();
    if (remainingPigs === 0) {
      // Wait briefly so final explosion animation is satisfying
      this.settleElapsedMs += deltaSeconds * 1000;
      if (this.settleElapsedMs >= 850 || !this.waitingForSettle) {
        this.triggerOutcome('victory');
      }
      return;
    }

    if (!this.waitingForSettle) return;

    const flightElapsed = nowMs - this.lastLaunchTimeMs;
    if (flightElapsed < GAME_CONFIG.settling.afterLaunchDelayMs) return;

    const dynamicBodies = [
      ...this.birds.filter((b) => b.state === 'launched').map((b) => b.body),
      ...this.blocks.filter((b) => !b.destroyed).map((b) => b.body),
      ...this.pigs.filter((p) => !p.eliminated).map((p) => p.body),
    ];

    const settled = this.physics.isWorldSettled(dynamicBodies);
    if (settled) {
      this.settleElapsedMs += deltaSeconds * 1000;
    } else {
      this.settleElapsedMs = 0;
    }

    const timedOut = flightElapsed >= GAME_CONFIG.settling.maxFlightTimeMs;
    if (this.settleElapsedMs >= GAME_CONFIG.settling.stableDurationMs || timedOut) {
      this.waitingForSettle = false;
      this.settleElapsedMs = 0;

      // Poof & remove the previous launched bird before loading the next one
      this.removeLaunchedBirds();

      const loaded = this.loadNextBird();
      if (!loaded) {
        this.triggerOutcome('defeat');
      } else {
        this.emitHud(true);
      }
    }
  }

  private triggerOutcome(outcome: GameOutcome): void {
    if (this.outcomeTriggered) return;
    this.outcomeTriggered = true;

    if (outcome === 'victory') {
      const unused = this.getRemainingBirdsCount();
      if (unused > 0) {
        this.scoreManager.applyUnusedBirdBonus(unused);
      }
      this.audio.playVictory();
    } else {
      this.audio.playDefeat();
    }

    const hud = this.buildHudSnapshot();
    this.callbacks.onOutcome(outcome, hud);
  }

  private spawnBurst(
    origin: Vec2,
    color: string,
    count: number,
    speed: number,
    shape: 'circle' | 'rect'
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const mag = speed * (0.45 + Math.random() * 0.75);
      const maxLife = 0.45 + Math.random() * 0.45;
      this.particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * mag * 55,
        vy: Math.sin(angle) * mag * 55 - 80,
        size: 6 + Math.random() * 10,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity: 420,
        shape,
        angle: Math.random() * Math.PI,
        angularVel: (Math.random() - 0.5) * 10,
      });
    }
  }

  private spawnFloatingScore(origin: Vec2, text: string, color: string): void {
    this.floatingScores.push({
      x: origin.x,
      y: origin.y - 16,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.angularVel * dt;
      p.alpha = p.life / p.maxLife;
    }
  }

  private updateFloatingScores(dt: number): void {
    for (let i = this.floatingScores.length - 1; i >= 0; i--) {
      const s = this.floatingScores[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.floatingScores.splice(i, 1);
        continue;
      }
      s.y -= 52 * dt;
    }
  }

  private getContextualHint(): ContextualHint {
    const s = this.slingshot.getState();
    if (this.waitingForSettle) return 'WAIT FOR SETTLING';
    if (this.gestureRecognizer.getState() === 'TRACKING_LOST') return 'HOLD PINCH STEADY';
    if (s.isDragging) {
      return s.pullRatio > 0.25 ? 'RELEASE TO LAUNCH' : 'PULL BACK TO AIM';
    }
    return 'PINCH TO GRAB';
  }

  private buildHudSnapshot(): HudSnapshot {
    const level = this.levelManager.getCurrentLevel();
    const score = this.scoreManager.getScore();
    return {
      levelId: level.id,
      levelName: level.name,
      score,
      remainingBirds: this.getRemainingBirdsCount(),
      totalBirds: this.birds.length,
      remainingPigs: this.getRemainingPigsCount(),
      totalPigs: this.pigs.length,
      hint: this.getContextualHint(),
      isPaused: this.isPaused,
      stars: this.outcomeTriggered ? this.scoreManager.calculateStars(score) : 0,
      hasNextLevel: this.levelManager.hasNextLevel(),
      trackingStatus: this.handTracking.getStatus(),
      gestureState: this.gestureRecognizer.getState(),
    };
  }

  private emitHud(force: boolean): void {
    const hud = this.buildHudSnapshot();
    const key = `${hud.score}|${hud.remainingBirds}|${hud.remainingPigs}|${hud.hint}|${hud.isPaused}|${hud.trackingStatus}|${hud.gestureState}`;
    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.callbacks.onHudUpdate(hud);
  }
}
