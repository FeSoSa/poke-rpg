import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, LayoutChangeEvent, Image, ActivityIndicator, ScrollView } from 'react-native';
import { Swords, Repeat } from 'lucide-react-native';
import { useTeamStore } from '../store/teamStore';
import { useBattleStore, isBattleReady } from '../store/battleStore';
import type { NearbyBattleActions } from '../network/useNearbyBattle';
import { PokemonListItem } from '../components/PokemonListItem';
import { StatBar } from '../components/StatBar';
import { TypeBadge } from '../components/TypeBadge';
import { DamageClassBadge } from '../components/DamageClassBadge';
import { MoveEffectHint } from '../components/MoveEffectHint';
import { PokeApi } from '../api/pokeClient';
import type { ApiMove } from '../api/types';
import { calcOtherStat, calcHp } from '../domain/stats';
import { DEFAULT_IV, DEFAULT_EV, DEFAULT_NATURE, type EquippedMove, type PokemonInstance, type StatStages } from '../domain/types';
import { DEFAULT_MAX_PP } from '../domain/pp';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';

const COLUMNS = 3;
const CARD_OVERHEAD = Spacing.xs * 2 + 2;

function StatStageBadges({ stages }: { stages: StatStages }) {
  const entries = (Object.entries(stages) as [keyof StatStages, number][]).filter(([, v]) => v !== 0);
  if (entries.length === 0) return null;
  return (
    <View style={styles.statStagesRow}>
      {entries.map(([stat, value]) => (
        <View key={stat} style={[styles.statStageBadge, value > 0 ? styles.statStageUp : styles.statStageDown]}>
          <Text style={styles.statStageText}>
            {Strings.moveEffect.statAbbrev[stat]} {value > 0 ? '+' : ''}
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

interface BattleScreenProps {
  actions: NearbyBattleActions;
}

export function BattleScreen({ actions }: BattleScreenProps) {
  const team = useTeamStore((s) => s.team);
  const findInstance = useTeamStore((s) => s.findInstance);
  const updateInstance = useTeamStore((s) => s.updateInstance);

  const battleState = useBattleStore();
  const {
    localActiveInstanceId,
    remoteActiveSnapshot,
    connectedPeer,
    pendingAttack,
    lastDamageResult,
    isMyTurn,
    localSessionId,
    remoteSessionId,
    localStatStages,
  } = battleState;
  const setLocalActive = useBattleStore((s) => s.setLocalActive);
  const setPendingAttack = useBattleStore((s) => s.setPendingAttack);
  const setTurn = useBattleStore((s) => s.setTurn);

  const ready = isBattleReady(battleState);

  const roster = useMemo(() => team.filter((m): m is PokemonInstance => m !== null), [team]);
  const localActive = localActiveInstanceId ? findInstance(localActiveInstanceId)?.instance ?? null : null;

  // Resolve initiative once both sides have an active Pokémon and the
  // remote sessionId has arrived: higher Speed acts first; a tie falls back
  // to comparing sessionIds (deterministic on both devices since Nearby
  // Connections exposes no local peer id to compare instead).
  //
  // Deliberately keyed on instanceId (both sides), NOT on the snapshot
  // object itself: remoteActiveSnapshot is replaced wholesale on every
  // ACTIVE_POKEMON_UPDATE, including the HP-only update sent right after
  // resolving an attack — depending on the object identity would re-resolve
  // initiative (and stomp the real mid-battle turn alternation) on every
  // single HP change instead of only on an actual Pokémon switch.
  useEffect(() => {
    if (!ready || !localActive || !remoteActiveSnapshot || !remoteSessionId) return;
    const localSpeed = calcOtherStat({
      base: localActive.baseStats.speed,
      level: localActive.level,
      iv: localActive.ivs.speed ?? DEFAULT_IV,
      ev: localActive.evs.speed ?? DEFAULT_EV,
      natureMultiplier: localActive.natureMultipliers.speed ?? DEFAULT_NATURE,
    });
    if (localSpeed !== remoteActiveSnapshot.speed) {
      setTurn(localSpeed > remoteActiveSnapshot.speed);
    } else {
      setTurn(localSessionId < remoteSessionId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, localActive?.instanceId, remoteActiveSnapshot?.instanceId, remoteSessionId]);

  const [moveDetails, setMoveDetails] = useState<Record<string, ApiMove>>({});
  useEffect(() => {
    if (!localActive) return;
    let cancelled = false;
    setMoveDetails({});
    (async () => {
      for (const move of localActive.moves) {
        if (cancelled) return;
        try {
          const detail = await PokeApi.getMoveByUrl(move.url);
          if (!cancelled) setMoveDetails((prev) => ({ ...prev, [move.name]: detail }));
        } catch {
          // Offline or move fetch failed — badge simply stays absent for this move.
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [localActive?.instanceId]);

  // Width-only: the roster grid now lives inside a ScrollView (so height is
  // free to grow with content), and height was never safe to measure here
  // anyway — a View with flex:1 whose own content height depends on a size
  // computed from onLayout's measurement creates a feedback loop (measure →
  // resize cards → height changes → re-measure → ...), which is exactly what
  // caused cards to visibly resize/jitter on larger screens (e.g. tablets).
  const [gridWidth, setGridWidth] = useState(0);
  const onGridLayout = (e: LayoutChangeEvent) => {
    setGridWidth(e.nativeEvent.layout.width);
  };
  const cardSize = Math.max(0, gridWidth / COLUMNS - CARD_OVERHEAD);

  const chooseActive = (instance: PokemonInstance) => {
    // Once a battle is already underway, picking a new active Pokémon is a
    // switch that spends the turn — before that, it's just the initial pick
    // and doesn't touch turn state.
    const isMidBattleSwitch = ready;
    setLocalActive(instance.instanceId);
    if (isMidBattleSwitch) {
      actions.sendSwitchPokemon(instance);
      setTurn(false);
    } else {
      actions.sendLocalActiveUpdate(instance);
    }
  };

  const maxHp = localActive
    ? calcHp({
        base: localActive.baseStats.hp,
        level: localActive.level,
        iv: localActive.ivs.hp ?? DEFAULT_IV,
        ev: localActive.evs.hp ?? DEFAULT_EV,
      })
    : 0;

  const setHp = (next: number) => {
    if (!localActive) return;
    updateInstance(localActive.instanceId, (i) => ({ ...i, currentHp: next, updatedAt: Date.now() }));
    // Manual HP edits (status damage, healing, GM adjustments) never go
    // through the attack/damage-result flow, so they must be broadcast
    // explicitly — otherwise only the attack flow ever syncs HP and manual
    // changes stay invisible to the opponent.
    const updated = findInstance(localActive.instanceId)?.instance;
    if (updated) {
      actions.sendLocalActiveUpdate({ ...updated, currentHp: next });
    }
  };

  const attack = async (move: EquippedMove) => {
    if (!localActive || pendingAttack) return;

    updateInstance(localActive.instanceId, (i) => ({
      ...i,
      moves: i.moves.map((m) => {
        if (m.name !== move.name) return m;
        const max = m.maxPP ?? DEFAULT_MAX_PP;
        const current = m.currentPP ?? max;
        return { ...m, maxPP: max, currentPP: Math.max(0, current - 1) };
      }),
      updatedAt: Date.now(),
    }));

    setPendingAttack(move);
    setTurn(false);

    try {
      const moveDetail = await PokeApi.getMoveByUrl(move.url);
      const isSpecial = moveDetail.damage_class.name === 'special';
      const isStab = localActive.types.includes(moveDetail.type.name);
      const attackStat = isSpecial
        ? calcOtherStat({
            base: localActive.baseStats.specialAttack,
            level: localActive.level,
            iv: localActive.ivs.specialAttack ?? DEFAULT_IV,
            ev: localActive.evs.specialAttack ?? DEFAULT_EV,
            natureMultiplier: localActive.natureMultipliers.specialAttack ?? DEFAULT_NATURE,
          })
        : calcOtherStat({
            base: localActive.baseStats.attack,
            level: localActive.level,
            iv: localActive.ivs.attack ?? DEFAULT_IV,
            ev: localActive.evs.attack ?? DEFAULT_EV,
            natureMultiplier: localActive.natureMultipliers.attack ?? DEFAULT_NATURE,
          });

      actions.sendAttackChosen({
        attackerInstanceId: localActive.instanceId,
        move,
        attackStat,
        attackerLevel: localActive.level,
        isSpecial,
        isStab,
        movePower: moveDetail.power ?? 0,
        moveTypeName: moveDetail.type.name,
        moveMeta: moveDetail.meta,
        moveStatChanges: moveDetail.stat_changes,
        moveTarget: moveDetail.target.name,
        attackerCurrentHp: localActive.currentHp,
        attackerMaxHp: maxHp,
      });
    } catch {
      setPendingAttack(null);
      setTurn(true);
    }
  };

  if (roster.length === 0) {
    return (
      <View style={styles.center}>
        <Swords size={28} color={Colors.faint} strokeWidth={1.5} />
        <Text style={styles.emptyText}>{Strings.calculator.empty}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.columnScroll} contentContainerStyle={styles.columnContent}>
        <Text style={styles.sectionTitle}>{Strings.battle.yourPokemon}</Text>
        {!localActive ? (
          <View style={styles.rosterGrid} onLayout={onGridLayout}>
            {gridWidth > 0 && (
              <View style={styles.grid}>
                {roster.map((item) => (
                  <PokemonListItem key={item.instanceId} instance={item} size={cardSize} onPress={() => chooseActive(item)} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <>
            <View style={styles.activeCardCompact}>
              {localActive.spriteUrl && <Image source={{ uri: localActive.spriteUrl }} style={styles.spriteCompact} />}
              <View style={styles.activeCardInfo}>
                <View style={styles.activeCardNameRow}>
                  <Text style={[styles.pokemonName, styles.pokemonNameCompact]}>{localActive.nickname ?? localActive.species.name}</Text>
                  {ready && (
                    <Pressable
                      style={[styles.switchButton, !isMyTurn && styles.switchButtonDisabled]}
                      onPress={() => setLocalActive(null)}
                      disabled={!isMyTurn}
                    >
                      <Repeat size={12} color={isMyTurn ? Colors.accent : Colors.faint} strokeWidth={2.5} />
                    </Pressable>
                  )}
                </View>
                <View style={styles.typesRowCompact}>
                  {localActive.types.map((t) => (
                    <TypeBadge key={t} type={t} compact />
                  ))}
                </View>
              </View>
            </View>
            <StatBar label={Strings.calculator.hp} current={localActive.currentHp} max={maxHp} color={Colors.hp} onChange={setHp} />
            <StatStageBadges stages={localStatStages} />

            <Text style={styles.sectionTitle}>{Strings.battle.moves}</Text>
            {localActive.moves.length === 0 ? (
              <Text style={styles.hint}>{Strings.battle.noMoves}</Text>
            ) : (
              localActive.moves.map((move) => {
                const currentPP = move.currentPP ?? move.maxPP ?? DEFAULT_MAX_PP;
                const disabled = !ready || !isMyTurn || !!pendingAttack || currentPP <= 0;
                const detail = moveDetails[move.name];
                return (
                  <Pressable
                    key={move.name}
                    style={[styles.moveRow, disabled && styles.moveRowDisabled]}
                    onPress={() => attack(move)}
                    disabled={disabled}
                  >
                    <View style={styles.moveInfo}>
                      <View style={styles.moveNameRow}>
                        {detail && <TypeBadge type={detail.type.name} compact />}
                        {detail && <DamageClassBadge damageClass={detail.damage_class.name} compact />}
                        <Text style={styles.moveName}>{move.name.replace(/-/g, ' ')}</Text>
                      </View>
                      {detail && <MoveEffectHint move={detail} compact />}
                    </View>
                    <Text style={styles.ppValue}>
                      {currentPP}/{move.maxPP ?? DEFAULT_MAX_PP} {Strings.movePicker.pp}
                    </Text>
                  </Pressable>
                );
              })
            )}
            {ready && !isMyTurn && !pendingAttack && <Text style={styles.hint}>{Strings.battle.waitingForOpponent}</Text>}
            {!ready && <Text style={styles.hint}>{Strings.battle.waitingForOpponent}</Text>}
          </>
        )}
      </ScrollView>

      <ScrollView style={styles.columnScroll} contentContainerStyle={styles.columnContent}>
        <Text style={styles.sectionTitle}>{Strings.battle.opponentPokemon}</Text>
        {!remoteActiveSnapshot ? (
          <View style={styles.center}>
            <Swords size={28} color={Colors.faint} strokeWidth={1.5} />
            <Text style={styles.hint}>{Strings.battle.waitingForOpponent}</Text>
          </View>
        ) : (
          <View style={styles.activeCardCompact}>
            {remoteActiveSnapshot.spriteUrl && <Image source={{ uri: remoteActiveSnapshot.spriteUrl }} style={styles.spriteCompact} />}
            <View style={styles.activeCardInfo}>
              <Text style={[styles.pokemonName, styles.pokemonNameCompact]}>
                {remoteActiveSnapshot.nickname ?? remoteActiveSnapshot.speciesName}
              </Text>
              <View style={styles.typesRowCompact}>
                {remoteActiveSnapshot.types.map((t) => (
                  <TypeBadge key={t} type={t} compact />
                ))}
              </View>
            </View>
          </View>
        )}
        {remoteActiveSnapshot && (
          <>
            <StatBar
              label={Strings.calculator.hp}
              current={remoteActiveSnapshot.currentHp}
              max={remoteActiveSnapshot.maxHp}
              color={Colors.hp}
              onChange={() => {}}
              readOnly
            />
            <StatStageBadges stages={remoteActiveSnapshot.statStages} />
          </>
        )}

        <View style={styles.resultPanel}>
          {pendingAttack ? (
            <>
              <ActivityIndicator color={Colors.accent} />
              <Text style={styles.resultPlaceholder}>{Strings.battle.calculating}</Text>
            </>
          ) : lastDamageResult ? (
            <>
              <Text style={styles.resultDamage}>{lastDamageResult.damage}</Text>
              <Text style={styles.resultDamageLabel}>{Strings.battle.damage}</Text>
              <View style={styles.resultDivider} />
              <Text style={styles.resultEffectiveness}>{lastDamageResult.effectivenessLabel}</Text>
              {(() => {
                const r = lastDamageResult;
                const extraLines: string[] = [];
                if (r.attackerHpDelta > 0) {
                  extraLines.push(Strings.battle.attackerHealed(r.attackerHpDelta));
                } else if (r.attackerHpDelta < 0) {
                  extraLines.push(Strings.battle.attackerHurt(Math.abs(r.attackerHpDelta)));
                }
                if (r.defenderAilment && r.defenderAilment !== 'none') {
                  const label =
                    (Strings.moveEffect.ailment as Record<string, string>)[r.defenderAilment] ?? r.defenderAilment;
                  extraLines.push(Strings.battle.defenderAilment(label));
                }
                if (r.flinchApplied) {
                  extraLines.push(Strings.battle.flinchApplied);
                }
                for (const sc of r.statChangesApplied) {
                  const abbrev = (Strings.moveEffect.statAbbrev as Record<string, string>)[sc.stat] ?? sc.stat;
                  extraLines.push(Strings.battle.statChange(abbrev, sc.change));
                }
                return extraLines.map((line) => (
                  <Text key={line} style={styles.resultExtraLine}>
                    {line}
                  </Text>
                ));
              })()}
            </>
          ) : (
            <>
              <Swords size={32} color={Colors.faint} strokeWidth={1.5} />
              {connectedPeer && <Text style={styles.resultPlaceholder}>{Strings.battle.connectedTo(connectedPeer.name)}</Text>}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', backgroundColor: Colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.md },
  emptyText: { color: Colors.muted, fontFamily: Fonts.body, textAlign: 'center' },
  columnScroll: { flex: 1, borderRightWidth: 1, borderRightColor: Colors.border },
  columnContent: { padding: Spacing.lg },
  sectionTitle: { fontFamily: Fonts.title, fontSize: 11, color: Colors.muted, letterSpacing: 1.5, marginBottom: Spacing.sm },
  hint: { color: Colors.faint, fontFamily: Fonts.body, fontSize: 12, marginTop: Spacing.sm },
  rosterGrid: { width: '100%' },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start' },

  activeCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  sprite: { width: 72, height: 72 },
  activeCardCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  spriteCompact: { width: 40, height: 40 },
  activeCardInfo: { flex: 1 },
  activeCardNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchButton: {
    padding: 6,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  switchButtonDisabled: { opacity: 0.4 },
  pokemonNameCompact: { marginTop: 0 },
  pokemonName: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
    color: Colors.text,
    textTransform: 'capitalize',
    marginTop: Spacing.xs,
  },
  typesRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginVertical: Spacing.xs },
  typesRowCompact: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },

  statStagesRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: Spacing.sm },
  statStageBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.md, marginRight: 4, marginBottom: 4 },
  statStageUp: { backgroundColor: '#1f6f43' },
  statStageDown: { backgroundColor: '#7a2e2e' },
  statStageText: { color: Colors.white, fontFamily: Fonts.bodySemiBold, fontSize: 10 },

  moveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.sm,
  },
  moveRowDisabled: { opacity: 0.4 },
  moveInfo: { flex: 1 },
  moveNameRow: { flexDirection: 'row', alignItems: 'center' },
  moveName: { textTransform: 'capitalize', color: Colors.text, fontFamily: Fonts.bodySemiBold, fontSize: 13 },
  ppValue: { color: Colors.muted, fontFamily: Fonts.body, fontSize: 11 },

  resultPanel: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    marginTop: Spacing.md,
  },
  resultPlaceholder: { color: Colors.faint, fontFamily: Fonts.body, fontSize: 12, textAlign: 'center', marginTop: Spacing.md },
  resultDamage: { fontFamily: Fonts.title, fontSize: 48, color: Colors.text, lineHeight: 52 },
  resultDamageLabel: { fontFamily: Fonts.title, fontSize: 11, color: Colors.muted, letterSpacing: 2 },
  resultDivider: { width: 40, height: 1, backgroundColor: Colors.border, marginVertical: Spacing.md },
  resultEffectiveness: { fontFamily: Fonts.bodySemiBold, fontSize: 14, color: Colors.accentGlow, textAlign: 'center' },
  resultExtraLine: { fontFamily: Fonts.body, fontSize: 12, color: Colors.muted, textAlign: 'center', marginTop: Spacing.xs },
});
