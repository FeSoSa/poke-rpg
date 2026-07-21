export interface CalcDamageParams {
  attackerLevel: number;
  power: number;
  attackStat: number;
  defenseStat: number;
  isStab: boolean;
  effectivenessMultiplier: number;
  isCrit?: boolean;
  randomFactor?: number; // defaults to a random value in [0.85, 1.00]; overridable for deterministic tests
  extraModifier?: number; // extension point for weather/item/ability rules the RPG may add
}

export interface DamageResult {
  damage: number;
  stab: number;
  effectiveness: number;
  crit: number;
  random: number;
  extra: number;
}

export function calcDamage({
  attackerLevel,
  power,
  attackStat,
  defenseStat,
  isStab,
  effectivenessMultiplier,
  isCrit = false,
  randomFactor,
  extraModifier = 1,
}: CalcDamageParams): DamageResult {
  const stab = isStab ? 1.5 : 1;
  const crit = isCrit ? 1.5 : 1;
  const random = randomFactor ?? 0.85 + Math.random() * 0.15;

  const base =
    ((2 * attackerLevel) / 5 + 2) * power * (attackStat / defenseStat) / 50 + 2;

  const modifier = stab * effectivenessMultiplier * crit * random * extraModifier;
  const damage = Math.floor(base * modifier);

  return {
    damage: Math.max(0, damage),
    stab,
    effectiveness: effectivenessMultiplier,
    crit,
    random,
    extra: extraModifier,
  };
}
