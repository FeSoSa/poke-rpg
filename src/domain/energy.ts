// Custom RPG mechanic, not present in the official games. Kept isolated and
// tunable — a GM can adjust the constants without touching call sites.
export const ENERGY_BASE = 10;
export const ENERGY_LEVEL_MULTIPLIER = 2;

export function calcMaxEnergy(
  level: number,
  base: number = ENERGY_BASE,
  levelMultiplier: number = ENERGY_LEVEL_MULTIPLIER
): number {
  return base + level * levelMultiplier;
}
