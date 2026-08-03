import type { EquippedMove, StatStages, StatusCondition } from '../domain/types';
import type { ApiMoveMeta, ApiMoveStatChange } from '../api/types';
import type { ResolvedStatChange } from '../domain/effects';

// Serializable copy of the remote trainer's active Pokémon — the local
// device never has access to the remote teamStore, so this snapshot is
// the only way to render/react to the opponent's active Pokémon.
export interface ActivePokemonSnapshot {
  instanceId: string;
  speciesName: string;
  nickname: string | null;
  level: number;
  types: string[];
  spriteUrl: string | null;
  currentHp: number;
  maxHp: number;
  status: StatusCondition;
  // Pre-resolved (calcOtherStat), never the raw base/IV/EV/nature — same
  // rationale as ATTACK_CHOSEN.attackStat. Used to resolve turn initiative
  // locally on both devices without a round-trip.
  speed: number;
  statStages: StatStages;
}

export interface DamageResultPayload {
  attackerInstanceId: string;
  defenderInstanceId: string;
  moveName: string;
  damage: number;
  effectivenessLabel: string;
  effectivenessMultiplier: number;
  isCrit: boolean;
  defenderHpAfter: number;
  defenderMaxHp: number;
  // Resolved move-effect outcome (RNG already rolled on the defender's
  // device, same as damage) — both sides apply this as-is, never re-roll.
  attackerHpAfter: number;
  attackerHpDelta: number; // signed: positive = healed/drained, negative = recoil
  defenderAilment: string | null;
  flinchApplied: boolean;
  statChangesApplied: ResolvedStatChange[];
}

export type BattleMessage =
  // sessionId: random per-connection id, used only as a deterministic
  // tiebreaker when both sides' active Pokémon have identical Speed —
  // expo-nearby-connections exposes no local peer id to compare instead.
  | { type: 'HELLO'; trainerName: string; sessionId: string }
  | { type: 'ACTIVE_POKEMON_UPDATE'; snapshot: ActivePokemonSnapshot | null }
  // Same payload shape as ACTIVE_POKEMON_UPDATE, but sent only once a battle
  // is already in progress — receiving it means the sender just spent their
  // turn switching, so the turn passes to this device.
  | { type: 'SWITCH_POKEMON'; snapshot: ActivePokemonSnapshot }
  | {
      type: 'ATTACK_CHOSEN';
      attackerInstanceId: string;
      move: EquippedMove;
      // Pre-resolved by the attacker (calcOtherStat locally) so the raw
      // base/IV/EV/nature of the attacker's team never crosses the wire.
      attackStat: number;
      attackerLevel: number;
      isSpecial: boolean;
      isStab: boolean;
      movePower: number;
      moveTypeName: string;
      // Raw move-effect data (meta/stat_changes/target from PokeApi.getMoveByUrl),
      // resolved into a MoveEffectResult on the defender's device via resolveMoveEffect.
      moveMeta: ApiMoveMeta | null;
      moveStatChanges: ApiMoveStatChange[];
      moveTarget: string;
      // Needed by the defender to compute the attacker's post-drain/heal HP —
      // the defender only has the attacker's snapshot, not its PokemonInstance.
      attackerCurrentHp: number;
      attackerMaxHp: number;
    }
  | { type: 'DAMAGE_RESULT'; result: DamageResultPayload };

export function encodeBattleMessage(message: BattleMessage): string {
  return JSON.stringify(message);
}

// Defensive parsing: malformed JSON or an unrecognized `type` never throws —
// the caller gets null and logs/discards, since sendText has no delivery
// guarantees or schema versioning of its own.
export function decodeBattleMessage(text: string): BattleMessage | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null || !('type' in parsed)) {
    return null;
  }

  const type = (parsed as { type: unknown }).type;
  const knownTypes = ['HELLO', 'ACTIVE_POKEMON_UPDATE', 'SWITCH_POKEMON', 'ATTACK_CHOSEN', 'DAMAGE_RESULT'];
  if (typeof type !== 'string' || !knownTypes.includes(type)) {
    return null;
  }

  return parsed as BattleMessage;
}
