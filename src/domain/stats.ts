import { StatBlock, StatName, DEFAULT_IV, DEFAULT_EV, DEFAULT_NATURE } from './types';

interface CalcStatParams {
  base: number;
  level: number;
  iv?: number;
  ev?: number;
}

export function calcHp({ base, level, iv = DEFAULT_IV, ev = DEFAULT_EV }: CalcStatParams): number {
  return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
}

interface CalcOtherStatParams extends CalcStatParams {
  natureMultiplier?: number;
}

export function calcOtherStat({
  base,
  level,
  iv = DEFAULT_IV,
  ev = DEFAULT_EV,
  natureMultiplier = DEFAULT_NATURE,
}: CalcOtherStatParams): number {
  const inner = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5;
  return Math.floor(inner * natureMultiplier);
}

export function calcDerivedStats(
  baseStats: StatBlock,
  level: number,
  ivs: Partial<StatBlock> = {},
  evs: Partial<StatBlock> = {},
  natureMultipliers: Partial<StatBlock> = {}
): StatBlock {
  const statNames: StatName[] = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];
  const result = {} as StatBlock;
  for (const stat of statNames) {
    const base = baseStats[stat];
    const iv = ivs[stat] ?? DEFAULT_IV;
    const ev = evs[stat] ?? DEFAULT_EV;
    if (stat === 'hp') {
      result[stat] = calcHp({ base, level, iv, ev });
    } else {
      const natureMultiplier = natureMultipliers[stat] ?? DEFAULT_NATURE;
      result[stat] = calcOtherStat({ base, level, iv, ev, natureMultiplier });
    }
  }
  return result;
}
