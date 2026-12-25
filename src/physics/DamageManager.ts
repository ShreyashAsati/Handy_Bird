export interface DamageResult {
  appliedDamage: number;
  remainingHp: number;
  destroyed: boolean;
}

/**
 * Pure damage calculation helper so thresholds and durability are easily tested
 * independently of Matter.js and rendering.
 */
export class DamageManager {
  public static computeDamage(
    impactSpeed: number,
    damageThreshold: number,
    damageMultiplier = 10
  ): number {
    if (impactSpeed <= damageThreshold) {
      return 0;
    }
    return (impactSpeed - damageThreshold) * damageMultiplier;
  }

  public static applyDamage(
    currentHp: number,
    impactSpeed: number,
    damageThreshold: number,
    damageMultiplier = 10
  ): DamageResult {
    const appliedDamage = DamageManager.computeDamage(
      impactSpeed,
      damageThreshold,
      damageMultiplier
    );
    const remainingHp = Math.max(0, currentHp - appliedDamage);
    return {
      appliedDamage,
      remainingHp,
      destroyed: remainingHp <= 0,
    };
  }
}
