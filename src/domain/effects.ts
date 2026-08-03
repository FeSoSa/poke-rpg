import type { ApiMoveMeta, ApiMoveStatChange } from '../api/types';

export type MoveAilment = string; // PokeAPI ailment.name — 'none' | 'paralysis' | 'burn' | 'poison' | 'sleep' | 'freeze' | 'confusion' | 'flinch' | ...

const API_STAT_TO_DOMAIN: Record<string, keyof import('./types').StatStages | undefined> = {
  attack: 'attack',
  defense: 'defense',
  'special-attack': 'specialAttack',
  'special-defense': 'specialDefense',
  speed: 'speed',
};

export interface ResolvedStatChange {
  target: 'attacker' | 'defender';
  stat: keyof import('./types').StatStages;
  change: number;
}

export interface MoveEffectResult {
  attackerHpDelta: number; // final HP delta from drain/healing/recoil (not a %)
  targetAilment: MoveAilment | null; // null = don't apply (missed chance, or move has none)
  flinch: boolean;
  statChanges: ResolvedStatChange[];
}

export interface ResolveMoveEffectParams {
  meta: ApiMoveMeta | null | undefined;
  statChanges: ApiMoveStatChange[] | undefined;
  target: string | undefined; // meta.target?.name — 'user' | 'selected-pokemon'
  damageDealt: number;
  attackerMaxHp: number;
  randomRoll?: () => number; // injectable for tests, defaults to Math.random
}

// Stat stage multiplier, standard -6..+6 -> 2/8..8/2 curve.
export function statStageMultiplier(stage: number): number {
  const clamped = Math.max(-6, Math.min(6, stage));
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

export function resolveMoveEffect({
  meta,
  statChanges,
  target,
  damageDealt,
  attackerMaxHp,
  randomRoll = Math.random,
}: ResolveMoveEffectParams): MoveEffectResult {
  let attackerHpDelta = 0;
  let targetAilment: MoveAilment | null = null;
  let flinch = false;
  const resolvedStatChanges: ResolvedStatChange[] = [];

  if (meta) {
    if (meta.drain !== 0) {
      attackerHpDelta += Math.round((damageDealt * meta.drain) / 100);
    }
    if (meta.healing !== 0) {
      attackerHpDelta += Math.round((attackerMaxHp * meta.healing) / 100);
    }

    if (meta.ailment.name !== 'none') {
      const roll = randomRoll() * 100;
      if (meta.ailment_chance === 0 || roll < meta.ailment_chance) {
        targetAilment = meta.ailment.name;
      }
    }

    if (meta.flinch_chance > 0 && randomRoll() * 100 < meta.flinch_chance) {
      flinch = true;
    }
  }

  if (statChanges && statChanges.length > 0) {
    const statChanceRoll = meta && meta.stat_chance > 0 ? randomRoll() * 100 : -1;
    const statsApply = !meta || meta.stat_chance === 0 || statChanceRoll < meta.stat_chance;
    if (statsApply) {
      const effectTarget: ResolvedStatChange['target'] = target === 'user' ? 'attacker' : 'defender';
      for (const sc of statChanges) {
        const domainStat = API_STAT_TO_DOMAIN[sc.stat.name];
        if (!domainStat) continue;
        resolvedStatChanges.push({ target: effectTarget, stat: domainStat, change: sc.change });
      }
    }
  }

  return {
    attackerHpDelta,
    targetAilment,
    flinch,
    statChanges: resolvedStatChanges,
  };
}
