import type { BirdEntity } from '../entities/Bird';
import type { BlockEntity } from '../entities/Block';
import type { PigEntity } from '../entities/Pig';
import type { SlingshotState } from '../entities/Slingshot';
import { HAND_CONNECTIONS, type HandLandmarkSet } from '../handTracking/GestureTypes';
import type { LevelBackgroundConfig } from '../levels/LevelTypes';
import { MATERIAL_PROPERTIES } from '../physics/PhysicsTypes';
import type { TrajectoryPoint } from '../slingshot/TrajectoryPredictor';
import { drawCircle, drawRoundedRect } from '../utils/canvasUtils';
import type { Vec2 } from '../utils/math';
import { GAME_CONFIG, type GameSettings } from './GameConfig';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'rect';
  angle: number;
  angularVel: number;
}

export interface FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RenderScene {
  timeSec: number;
  background: LevelBackgroundConfig;
  slingshot: SlingshotState;
  birds: BirdEntity[];
  pigs: PigEntity[];
  blocks: BlockEntity[];
  particles: Particle[];
  floatingScores: FloatingScore[];
  trajectory: TrajectoryPoint[];
  hand: HandLandmarkSet | null;
  isPinching: boolean;
  isGrabbing: boolean;
  activeBirdPos: Vec2 | null;
  canGrab: boolean;
  settings: GameSettings;
}

/**
 * Draws the entire game world on a transparent 1280x720 HTML5 Canvas over the live webcam feed.
 * Original cartoon vector artwork — no external images or emoji required.
 */
export class GameRenderer {
  public render(ctx: CanvasRenderingContext2D, scene: RenderScene): void {
    const W = GAME_CONFIG.logicalWidth;
    const H = GAME_CONFIG.logicalHeight;

    ctx.clearRect(0, 0, W, H);

    // Subtle ground horizon hills for spatial readability over the webcam
    this.drawGround(ctx, scene.background, W, H);

    // Back fork of slingshot & back elastic band
    this.drawSlingshotBack(ctx, scene.slingshot, scene.timeSec);

    // Trajectory aiming guide
    if (scene.settings.showTrajectory && scene.trajectory.length > 0) {
      this.drawTrajectory(ctx, scene.trajectory);
    }

    // Blocks
    for (const block of scene.blocks) {
      if (!block.destroyed) {
        this.drawBlock(ctx, block);
      }
    }

    // Pigs
    for (const pig of scene.pigs) {
      if (!pig.eliminated) {
        this.drawPig(ctx, pig, scene.timeSec);
      }
    }

    // Birds (trails first so birds render on top; skip removed birds)
    for (const bird of scene.birds) {
      if (bird.state !== 'removed' && bird.trail.length > 1) {
        this.drawBirdTrail(ctx, bird);
      }
    }
    for (const bird of scene.birds) {
      if (bird.state !== 'removed') {
        this.drawBird(ctx, bird, scene.isGrabbing && bird.state === 'dragging');
      }
    }

    // Front elastic band & front fork of slingshot (gives authentic depth around bird)
    this.drawSlingshotFront(ctx, scene.slingshot, scene.timeSec);

    // Grab zone halo when a bird is loaded and waiting
    if (scene.canGrab && scene.activeBirdPos && !scene.isGrabbing) {
      this.drawGrabHint(ctx, scene.activeBirdPos, scene.timeSec, scene.hand);
    }

    // Particles
    this.drawParticles(ctx, scene.particles);

    // Floating score popups
    this.drawFloatingScores(ctx, scene.floatingScores);

    // Hand skeleton & pinch cursor overlay
    if (scene.hand) {
      this.drawHandOverlay(
        ctx,
        scene.hand,
        scene.isPinching,
        scene.isGrabbing,
        scene.settings.showHandSkeleton
      );
    }
  }

  private drawGround(
    ctx: CanvasRenderingContext2D,
    bg: LevelBackgroundConfig,
    width: number,
    height: number
  ): void {
    const gY = GAME_CONFIG.groundY;

    // Soft dark ground body
    const soilGrad = ctx.createLinearGradient(0, gY, 0, height);
    soilGrad.addColorStop(0, bg.groundColor);
    soilGrad.addColorStop(1, '#2D1A0E');
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, gY, width, height - gY);

    // Subtle stone/soil pebbles pattern
    ctx.fillStyle = 'rgba(255, 220, 175, 0.08)';
    for (let x = 40; x < width; x += 110) {
      drawCircle(ctx, x, gY + 34 + ((x * 13) % 24), 7 + (x % 5));
      ctx.fill();
    }

    // Vibrant grass strip
    const grassGrad = ctx.createLinearGradient(0, gY - 8, 0, gY + 18);
    grassGrad.addColorStop(0, '#72D94D');
    grassGrad.addColorStop(0.55, bg.grassColor);
    grassGrad.addColorStop(1, '#2D6E1E');
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, gY - 5, width, 21);

    // Crisp cartoon outline
    ctx.strokeStyle = '#1E4615';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, gY - 5);
    ctx.lineTo(width, gY - 5);
    ctx.stroke();

    // Grass tufts
    ctx.fillStyle = '#7DE357';
    for (let x = 18; x < width; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, gY - 5);
      ctx.lineTo(x + 6, gY - 14);
      ctx.lineTo(x + 12, gY - 5);
      ctx.closePath();
      ctx.fill();
    }
  }

  private getElasticAnchorPoint(s: SlingshotState): Vec2 {
    if (s.isDragging) {
      return s.currentPullPosition;
    }
    if (s.snapBackTimer > 0) {
      const t = s.snapBackTimer / 0.28;
      const damp = Math.sin(t * Math.PI * 3.5) * t;
      return {
        x: s.restPosition.x + s.snapStartOffset.x * damp * 0.4,
        y: s.restPosition.y + s.snapStartOffset.y * damp * 0.4,
      };
    }
    return s.restPosition;
  }

  private drawSlingshotBack(
    ctx: CanvasRenderingContext2D,
    s: SlingshotState,
    _timeSec: number
  ): void {
    const anchor = s.anchor;
    const forkBaseY = s.restPosition.y + 42;
    const bandTarget = this.getElasticAnchorPoint(s);

    // Back wooden prong
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Base trunk (scaled to taller slingshot height)
    ctx.strokeStyle = '#4A2B13';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(anchor.x, forkBaseY);
    ctx.stroke();

    ctx.strokeStyle = '#7D4B23';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(anchor.x, forkBaseY);
    ctx.stroke();

    // Back fork arm
    ctx.strokeStyle = '#4A2B13';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(anchor.x, forkBaseY + 6);
    ctx.lineTo(s.backFork.x, s.backFork.y);
    ctx.stroke();

    ctx.strokeStyle = '#6E411E';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(anchor.x, forkBaseY + 6);
    ctx.lineTo(s.backFork.x, s.backFork.y);
    ctx.stroke();

    // Back elastic band
    ctx.strokeStyle = '#2E1A0D';
    ctx.lineWidth = GAME_CONFIG.slingshot.bandThickness;
    ctx.beginPath();
    ctx.moveTo(s.backFork.x, s.backFork.y + 6);
    ctx.lineTo(bandTarget.x, bandTarget.y);
    ctx.stroke();

    ctx.restore();
  }

  private drawSlingshotFront(
    ctx: CanvasRenderingContext2D,
    s: SlingshotState,
    _timeSec: number
  ): void {
    const anchor = s.anchor;
    const forkBaseY = s.restPosition.y + 42;
    const bandTarget = this.getElasticAnchorPoint(s);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Front elastic band
    ctx.strokeStyle = GAME_CONFIG.slingshot.elasticColor;
    ctx.lineWidth = GAME_CONFIG.slingshot.bandThickness + 1;
    ctx.beginPath();
    ctx.moveTo(s.frontFork.x, s.frontFork.y + 6);
    ctx.lineTo(bandTarget.x, bandTarget.y);
    ctx.stroke();

    // Leather pouch when dragging
    if (s.isDragging) {
      ctx.fillStyle = '#5C3419';
      ctx.strokeStyle = '#2B1609';
      ctx.lineWidth = 2.5;
      drawCircle(ctx, bandTarget.x, bandTarget.y, 12);
      ctx.fill();
      ctx.stroke();
    }

    // Front fork arm
    ctx.strokeStyle = '#4A2B13';
    ctx.lineWidth = 19;
    ctx.beginPath();
    ctx.moveTo(anchor.x - 1, forkBaseY + 6);
    ctx.lineTo(s.frontFork.x, s.frontFork.y);
    ctx.stroke();

    ctx.strokeStyle = '#8F572A';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(anchor.x - 1, forkBaseY + 6);
    ctx.lineTo(s.frontFork.x, s.frontFork.y);
    ctx.stroke();

    // Decorative wood wrap rings
    ctx.fillStyle = '#D9B166';
    drawRoundedRect(ctx, anchor.x - 13, forkBaseY - 4, 26, 10, 4);
    ctx.fill();

    // Base grass mound around slingshot
    ctx.fillStyle = '#58B63F';
    ctx.strokeStyle = '#1E4615';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(anchor.x, anchor.y - 2, 34, 11, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawTrajectory(ctx: CanvasRenderingContext2D, points: TrajectoryPoint[]): void {
    ctx.save();
    for (const pt of points) {
      ctx.globalAlpha = pt.alpha;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(20, 30, 48, 0.55)';
      ctx.lineWidth = 2;
      drawCircle(ctx, pt.x, pt.y, pt.radius);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBlock(ctx: CanvasRenderingContext2D, block: BlockEntity): void {
    const mat = MATERIAL_PROPERTIES[block.material];
    const hpRatio = block.hp / block.maxHp;

    ctx.save();
    ctx.translate(block.body.position.x, block.body.position.y);
    ctx.rotate(block.body.angle);

    const x = -block.width * 0.5;
    const y = -block.height * 0.5;

    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    drawRoundedRect(ctx, x + 3, y + 4, block.width, block.height, 5);
    ctx.fill();

    // Main block body
    ctx.fillStyle = block.hitFlashTimer > 0 ? '#FFFFFF' : mat.fillColor;
    ctx.strokeStyle = mat.strokeColor;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, x, y, block.width, block.height, 5);
    ctx.fill();
    ctx.stroke();

    // Top bevel highlight
    if (block.hitFlashTimer <= 0) {
      ctx.fillStyle = mat.highlightColor;
      drawRoundedRect(ctx, x + 4, y + 4, Math.max(4, block.width - 8), Math.min(8, block.height * 0.25), 3);
      ctx.fill();
    }

    // Material grain / texture details
    ctx.strokeStyle =
      block.material === 'WOOD'
        ? 'rgba(107, 66, 26, 0.32)'
        : block.material === 'STONE'
        ? 'rgba(55, 65, 78, 0.35)'
        : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.6;
    if (block.material === 'WOOD') {
      ctx.beginPath();
      if (block.width >= block.height) {
        ctx.moveTo(x + 8, 0);
        ctx.lineTo(x + block.width - 8, 0);
      } else {
        ctx.moveTo(0, y + 8);
        ctx.lineTo(0, y + block.height - 8);
      }
      ctx.stroke();
    } else if (block.material === 'GLASS') {
      ctx.beginPath();
      ctx.moveTo(x + 6, y + block.height - 8);
      ctx.lineTo(x + block.width - 8, y + 6);
      ctx.stroke();
    }

    // Damage cracks
    if (hpRatio < 0.72) {
      ctx.strokeStyle = block.material === 'GLASS' ? 'rgba(255,255,255,0.85)' : 'rgba(25,20,15,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-block.width * 0.15, -block.height * 0.35);
      ctx.lineTo(0, 0);
      ctx.lineTo(block.width * 0.18, block.height * 0.25);
      if (hpRatio < 0.42) {
        ctx.moveTo(0, 0);
        ctx.lineTo(-block.width * 0.22, block.height * 0.22);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawPig(ctx: CanvasRenderingContext2D, pig: PigEntity, timeSec: number): void {
    const r = pig.radius;
    const isBlinking = Math.sin(timeSec * 1.4 + pig.blinkPhase) > 0.96;
    const damaged = pig.hp < pig.maxHp * 0.65;

    ctx.save();
    ctx.translate(pig.body.position.x, pig.body.position.y);
    ctx.rotate(pig.body.angle);

    // Ears
    ctx.fillStyle = '#5BB83B';
    ctx.strokeStyle = '#245214';
    ctx.lineWidth = 2.8;
    drawCircle(ctx, -r * 0.68, -r * 0.68, r * 0.28);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, r * 0.68, -r * 0.68, r * 0.28);
    ctx.fill();
    ctx.stroke();

    // Main round body
    const bodyGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.15, 0, 0, r * 1.05);
    if (pig.hitFlashTimer > 0) {
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(1, '#D7FFBF');
    } else {
      bodyGrad.addColorStop(0, '#8BE85D');
      bodyGrad.addColorStop(0.65, '#62C73F');
      bodyGrad.addColorStop(1, '#3D9121');
    }
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#245214';
    ctx.lineWidth = 3;
    drawCircle(ctx, 0, 0, r);
    ctx.fill();
    ctx.stroke();

    // Eyes
    const eyeY = -r * 0.18;
    const eyeX = r * 0.42;
    if (isBlinking) {
      ctx.strokeStyle = '#1E3D13';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-eyeX - 5, eyeY);
      ctx.lineTo(-eyeX + 5, eyeY);
      ctx.moveTo(eyeX - 5, eyeY);
      ctx.lineTo(eyeX + 5, eyeY);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E3D13';
      ctx.lineWidth = 2;
      drawCircle(ctx, -eyeX, eyeY, r * 0.24);
      ctx.fill();
      ctx.stroke();
      drawCircle(ctx, eyeX, eyeY, r * 0.24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#111827';
      drawCircle(ctx, -eyeX + 1.5, eyeY, r * 0.1);
      ctx.fill();
      drawCircle(ctx, eyeX - 1.5, eyeY, r * 0.1);
      ctx.fill();
    }

    // Snout
    ctx.fillStyle = '#97F06B';
    ctx.strokeStyle = '#245214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 0.36, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nostrils
    ctx.fillStyle = '#214A13';
    drawCircle(ctx, -r * 0.13, r * 0.16, r * 0.08);
    ctx.fill();
    drawCircle(ctx, r * 0.13, r * 0.16, r * 0.08);
    ctx.fill();

    // Little bruise band-aid if damaged
    if (damaged) {
      ctx.save();
      ctx.translate(-r * 0.35, -r * 0.52);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#FDE68A';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, -8, -4, 16, 8, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBirdTrail(ctx: CanvasRenderingContext2D, bird: BirdEntity): void {
    ctx.save();
    const len = bird.trail.length;
    for (let i = 0; i < len; i++) {
      const pt = bird.trail[i];
      const t = (i + 1) / len;
      ctx.globalAlpha = 0.25 + t * 0.65;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1.8;
      drawCircle(ctx, pt.x, pt.y, 3 + t * 4.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBird(ctx: CanvasRenderingContext2D, bird: BirdEntity, isGrabbed: boolean): void {
    const r = bird.radius;

    ctx.save();
    ctx.translate(bird.body.position.x, bird.body.position.y);
    ctx.rotate(bird.body.angle);

    if (isGrabbed) {
      ctx.scale(1.08, 1.08);
    }

    // Tail feathers
    ctx.fillStyle = '#1F2937';
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, 2);
    ctx.lineTo(-r * 1.42, -9);
    ctx.lineTo(-r * 1.25, 2);
    ctx.lineTo(-r * 1.42, 11);
    ctx.closePath();
    ctx.fill();

    // Head crest feathers
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-3, -r * 1.05, 5, 11, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Main body
    const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r * 1.05);
    bodyGrad.addColorStop(0, '#FF6B6B');
    bodyGrad.addColorStop(0.55, '#E11D48');
    bodyGrad.addColorStop(1, '#9F1239');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 3;
    drawCircle(ctx, 0, 0, r);
    ctx.fill();
    ctx.stroke();

    // Soft cream belly patch
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.ellipse(2, r * 0.56, r * 0.58, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 2;
    drawCircle(ctx, 4, -r * 0.14, r * 0.26);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 13, -r * 0.12, r * 0.23);
    ctx.fill();
    ctx.stroke();

    // Pupils
    ctx.fillStyle = '#111827';
    drawCircle(ctx, 7, -r * 0.12, r * 0.1);
    ctx.fill();
    drawCircle(ctx, 15.5, -r * 0.1, r * 0.09);
    ctx.fill();

    // Determined eyebrows
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -r * 0.44);
    ctx.lineTo(10, -r * 0.26);
    ctx.lineTo(20, -r * 0.42);
    ctx.stroke();

    // Beak
    ctx.fillStyle = '#FBBF24';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10, r * 0.04);
    ctx.lineTo(r * 1.18, r * 0.18);
    ctx.lineTo(10, r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawGrabHint(
    ctx: CanvasRenderingContext2D,
    birdPos: Vec2,
    timeSec: number,
    hand: HandLandmarkSet | null
  ): void {
    const pulse = 1 + Math.sin(timeSec * 4.5) * 0.12;
    const isNear =
      hand !== null &&
      Math.hypot(hand.cursor.x - birdPos.x, hand.cursor.y - birdPos.y) <=
        GAME_CONFIG.slingshot.grabRadius;

    ctx.save();
    ctx.strokeStyle = isNear ? '#34D399' : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = isNear ? 4 : 2.5;
    ctx.setLineDash([8, 6]);
    drawCircle(ctx, birdPos.x, birdPos.y, 44 * pulse);
    ctx.stroke();
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    ctx.save();
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      } else {
        drawCircle(ctx, 0, 0, p.size * 0.5);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawFloatingScores(ctx: CanvasRenderingContext2D, scores: FloatingScore[]): void {
    ctx.save();
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const s of scores) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 5;
      ctx.strokeText(s.text, s.x, s.y);
      ctx.fillStyle = s.color;
      ctx.fillText(s.text, s.x, s.y);
    }
    ctx.restore();
  }

  private drawHandOverlay(
    ctx: CanvasRenderingContext2D,
    hand: HandLandmarkSet,
    isPinching: boolean,
    isGrabbing: boolean,
    showSkeleton: boolean
  ): void {
    ctx.save();

    if (showSkeleton) {
      ctx.strokeStyle = isGrabbing
        ? 'rgba(52, 211, 153, 0.8)'
        : isPinching
        ? 'rgba(251, 191, 36, 0.75)'
        : 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (const [a, b] of HAND_CONNECTIONS) {
        const ptA = hand.points[a];
        const ptB = hand.points[b];
        if (!ptA || !ptB) continue;
        ctx.beginPath();
        ctx.moveTo(ptA.x, ptA.y);
        ctx.lineTo(ptB.x, ptB.y);
        ctx.stroke();
      }

      // Highlight fingertips (thumb & index)
      ctx.fillStyle = '#38BDF8';
      drawCircle(ctx, hand.thumbTip.x, hand.thumbTip.y, 6);
      ctx.fill();
      drawCircle(ctx, hand.indexTip.x, hand.indexTip.y, 6);
      ctx.fill();
    }

    // Pinch cursor reticle
    const cursorColor = isGrabbing ? '#34D399' : isPinching ? '#FBBF24' : '#FFFFFF';
    const outerRadius = isGrabbing ? 18 : isPinching ? 15 : 22;

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
    ctx.lineWidth = 6;
    drawCircle(ctx, hand.cursor.x, hand.cursor.y, outerRadius);
    ctx.stroke();

    ctx.strokeStyle = cursorColor;
    ctx.lineWidth = 3;
    drawCircle(ctx, hand.cursor.x, hand.cursor.y, outerRadius);
    ctx.stroke();

    ctx.fillStyle = cursorColor;
    drawCircle(ctx, hand.cursor.x, hand.cursor.y, isPinching ? 6 : 4);
    ctx.fill();

    ctx.restore();
  }
}
