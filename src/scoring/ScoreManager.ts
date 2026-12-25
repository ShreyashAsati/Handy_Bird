import type { ScoringConfig } from '../levels/LevelTypes';

export class ScoreManager {
  private score = 0;
  private config: ScoringConfig;

  constructor(config: ScoringConfig) {
    this.config = { ...config };
  }

  public setConfig(config: ScoringConfig): void {
    this.config = { ...config };
  }

  public reset(): void {
    this.score = 0;
  }

  public getScore(): number {
    return this.score;
  }

  public addPoints(points: number): number {
    this.score += Math.max(0, Math.round(points));
    return this.score;
  }

  public applyUnusedBirdBonus(unusedBirdCount: number): number {
    const bonus = Math.max(0, unusedBirdCount) * this.config.unusedBirdBonus;
    this.score += bonus;
    return bonus;
  }

  public calculateStars(score = this.score): number {
    const [one, two, three] = this.config.starThresholds;
    if (score >= three) return 3;
    if (score >= two) return 2;
    if (score >= one) return 1;
    return 1; // At least 1 star for completing a level
  }
}
