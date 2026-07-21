import { PokeApi } from '../api/pokeClient';
import type { ApiGrowthRate } from '../api/types';

// Erratic and Fluctuating growth rates have no simple closed form, and the
// others (Fast/Medium Fast/Slow/Medium Slow) do — but PokeAPI already
// returns the fully computed, cached-forever curve, so we always read from
// it rather than re-deriving the closed-form formulas ourselves:
//   Fast:        XP = 0.8 * n^3
//   Medium Fast: XP = n^3
//   Slow:        XP = 1.25 * n^3
//   Medium Slow: XP = 1.2*n^3 - 15*n^2 + 100*n - 140

export async function getGrowthRateCurve(growthRateUrl: string): Promise<ApiGrowthRate> {
  return PokeApi.getGrowthRateByUrl(growthRateUrl);
}

export function getXpForLevel(curve: ApiGrowthRate, level: number): number {
  const entry = curve.levels.find((l) => l.level === level);
  return entry ? entry.experience : 0;
}

export function getLevelForXp(curve: ApiGrowthRate, xp: number): number {
  let level = 1;
  for (const entry of curve.levels) {
    if (xp >= entry.experience) {
      level = entry.level;
    } else {
      break;
    }
  }
  return level;
}

export function getXpToNextLevel(curve: ApiGrowthRate, currentXp: number): number | null {
  const level = getLevelForXp(curve, currentXp);
  const nextEntry = curve.levels.find((l) => l.level === level + 1);
  if (!nextEntry) return null; // already at max level
  return nextEntry.experience - currentXp;
}
