import type { ApiType } from '../api/types';
import { Strings } from '../i18n/strings';

export function singleTypeEffectiveness(attackType: ApiType, defenderTypeName: string): number {
  const { no_damage_to, double_damage_to, half_damage_to } = attackType.damage_relations;
  if (no_damage_to.some((t) => t.name === defenderTypeName)) return 0;
  if (double_damage_to.some((t) => t.name === defenderTypeName)) return 2;
  if (half_damage_to.some((t) => t.name === defenderTypeName)) return 0.5;
  return 1;
}

export interface EffectivenessResult {
  multiplier: number;
  label: string;
}

export function combinedEffectiveness(
  attackType: ApiType,
  defenderTypeNames: string[]
): EffectivenessResult {
  const multiplier = defenderTypeNames.reduce(
    (acc, typeName) => acc * singleTypeEffectiveness(attackType, typeName),
    1
  );

  let label: string;
  if (multiplier === 0) label = Strings.effectiveness.immune(multiplier);
  else if (multiplier < 1) label = Strings.effectiveness.notVery(multiplier);
  else if (multiplier > 1) label = Strings.effectiveness.superEffective(multiplier);
  else label = Strings.effectiveness.normal(multiplier);

  return { multiplier, label };
}
