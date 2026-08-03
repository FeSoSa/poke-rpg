import { PokeApi } from '../api/pokeClient';
import { calcDamage } from '../domain/damage';
import { combinedEffectiveness } from '../domain/effectiveness';
import { resolveMoveEffect } from '../domain/effects';
import { calcOtherStat, calcHp } from '../domain/stats';
import {
  DEFAULT_IV,
  DEFAULT_EV,
  DEFAULT_NATURE,
  INITIAL_STAT_STAGES,
  type PokemonInstance,
  type StatusCondition,
} from '../domain/types';
import type { ApiType } from '../api/types';
import type { BattleMessage, DamageResultPayload, ActivePokemonSnapshot } from './protocol';

const AILMENT_TO_STATUS: Record<string, StatusCondition | undefined> = {
  paralysis: 'paralyzed',
  burn: 'burned',
  poison: 'poisoned',
  'bad-poison': 'poisoned',
  sleep: 'asleep',
  freeze: 'frozen',
  confusion: 'confused',
};

export function toActivePokemonSnapshot(instance: PokemonInstance, statStages = INITIAL_STAT_STAGES): ActivePokemonSnapshot {
  const maxHp = calcHp({
    base: instance.baseStats.hp,
    level: instance.level,
    iv: instance.ivs.hp ?? DEFAULT_IV,
    ev: instance.evs.hp ?? DEFAULT_EV,
  });
  const speed = calcOtherStat({
    base: instance.baseStats.speed,
    level: instance.level,
    iv: instance.ivs.speed ?? DEFAULT_IV,
    ev: instance.evs.speed ?? DEFAULT_EV,
    natureMultiplier: instance.natureMultipliers.speed ?? DEFAULT_NATURE,
  });
  return {
    instanceId: instance.instanceId,
    speciesName: instance.species.name,
    nickname: instance.nickname,
    level: instance.level,
    types: instance.types,
    spriteUrl: instance.spriteUrl,
    currentHp: instance.currentHp,
    maxHp,
    status: instance.status,
    speed,
    statStages,
  };
}

interface AttackChosenContext {
  findInstance(instanceId: string): { instance: PokemonInstance } | null;
  updateInstance(instanceId: string, updater: (instance: PokemonInstance) => PokemonInstance): void;
  localActiveInstanceId: string | null;
}

// Runs on the DEFENDER's device: it is the only side with real access to its
// own base/IV/EV/nature stats, so it resolves effectiveness, computes damage,
// and persists the HP change via the same updateInstance path the Calc tab
// uses. The attacker never recomputes this — both sides render the returned
// DamageResultPayload as-is.
export async function handleAttackChosen(
  message: Extract<BattleMessage, { type: 'ATTACK_CHOSEN' }>,
  ctx: AttackChosenContext
): Promise<DamageResultPayload | null> {
  if (!ctx.localActiveInstanceId) return null;

  const found = ctx.findInstance(ctx.localActiveInstanceId);
  if (!found) return null;
  const defender = found.instance;

  const attackType = await PokeApi.getType(message.moveTypeName);
  const { multiplier, label } = combinedEffectiveness(attackType as ApiType, defender.types);

  const defenseStat = message.isSpecial
    ? calcOtherStat({
        base: defender.baseStats.specialDefense,
        level: defender.level,
        iv: defender.ivs.specialDefense ?? DEFAULT_IV,
        ev: defender.evs.specialDefense ?? DEFAULT_EV,
        natureMultiplier: defender.natureMultipliers.specialDefense ?? DEFAULT_NATURE,
      })
    : calcOtherStat({
        base: defender.baseStats.defense,
        level: defender.level,
        iv: defender.ivs.defense ?? DEFAULT_IV,
        ev: defender.evs.defense ?? DEFAULT_EV,
        natureMultiplier: defender.natureMultipliers.defense ?? DEFAULT_NATURE,
      });

  const damageResult = calcDamage({
    attackerLevel: message.attackerLevel,
    power: message.movePower,
    attackStat: message.attackStat,
    defenseStat,
    isStab: message.isStab,
    effectivenessMultiplier: multiplier,
  });

  const defenderHpAfter = Math.max(0, defender.currentHp - damageResult.damage);

  const effect = resolveMoveEffect({
    meta: message.moveMeta,
    statChanges: message.moveStatChanges,
    target: message.moveTarget,
    damageDealt: damageResult.damage,
    attackerMaxHp: message.attackerMaxHp,
  });

  const defenderStatusFromAilment = effect.targetAilment ? AILMENT_TO_STATUS[effect.targetAilment] : undefined;
  // effect.statChanges targeting 'defender' apply here since this handler
  // runs on the defender's device; 'attacker' changes are resolved into the
  // payload and applied back on the attacker's own device (see useNearbyBattle).
  ctx.updateInstance(defender.instanceId, (i) => ({
    ...i,
    currentHp: defenderHpAfter,
    status: defenderStatusFromAilment ?? i.status,
    updatedAt: Date.now(),
  }));

  const maxHp = calcHp({
    base: defender.baseStats.hp,
    level: defender.level,
    iv: defender.ivs.hp ?? DEFAULT_IV,
    ev: defender.evs.hp ?? DEFAULT_EV,
  });

  const attackerHpAfter = Math.max(
    0,
    Math.min(message.attackerMaxHp, message.attackerCurrentHp + effect.attackerHpDelta)
  );

  return {
    attackerInstanceId: message.attackerInstanceId,
    defenderInstanceId: defender.instanceId,
    moveName: message.move.name,
    damage: damageResult.damage,
    effectivenessLabel: label,
    effectivenessMultiplier: multiplier,
    isCrit: false,
    defenderHpAfter,
    defenderMaxHp: maxHp,
    attackerHpAfter,
    attackerHpDelta: attackerHpAfter - message.attackerCurrentHp,
    defenderAilment: effect.targetAilment,
    flinchApplied: effect.flinch,
    statChangesApplied: effect.statChanges,
  };
}
