import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Swords, Minus, Plus } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTeamStore } from '../store/teamStore';
import { PokemonRosterRow } from '../components/PokemonRosterRow';
import { StatBar } from '../components/StatBar';
import { DamageClassBadge } from '../components/DamageClassBadge';
import { MoveEffectHint } from '../components/MoveEffectHint';
import { TypeBadge } from '../components/TypeBadge';
import { PokeApi } from '../api/pokeClient';
import type { ApiMove } from '../api/types';
import { PokemonInstance, EquippedMove, StatusCondition } from '../domain/types';
import { calcHp } from '../domain/stats';
import { DEFAULT_IV, DEFAULT_EV } from '../domain/types';
import { DEFAULT_MAX_PP } from '../domain/pp';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

interface DamageCalculatorScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
}

const STATUS_OPTIONS: StatusCondition[] = ['none', 'paralyzed', 'burned', 'poisoned', 'asleep', 'frozen', 'confused'];

export function DamageCalculatorScreen({ navigation }: DamageCalculatorScreenProps) {
  const team = useTeamStore((s) => s.team);
  const updateInstance = useTeamStore((s) => s.updateInstance);
  const roster = useMemo(() => team.filter((m): m is PokemonInstance => m !== null), [team]);

  const [attackerId, setAttackerId] = useState<string | null>(null);
  const attacker = roster.find((m) => m.instanceId === attackerId) ?? null;

  const [moveDetails, setMoveDetails] = useState<Record<string, ApiMove>>({});
  useEffect(() => {
    if (!attacker) return;
    let cancelled = false;
    setMoveDetails({});
    (async () => {
      for (const move of attacker.moves) {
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
  }, [attacker?.instanceId]);

  const maxHp = attacker
    ? calcHp({ base: attacker.baseStats.hp, level: attacker.level, iv: attacker.ivs.hp ?? DEFAULT_IV, ev: attacker.evs.hp ?? DEFAULT_EV })
    : 0;

  const setHp = (next: number) => {
    if (!attacker) return;
    updateInstance(attacker.instanceId, (i) => ({ ...i, currentHp: next, updatedAt: Date.now() }));
  };

  const setStatus = (status: StatusCondition) => {
    if (!attacker) return;
    updateInstance(attacker.instanceId, (i) => ({ ...i, status, updatedAt: Date.now() }));
  };

  const adjustPp = (move: EquippedMove, delta: number) => {
    if (!attacker) return;
    updateInstance(attacker.instanceId, (i) => ({
      ...i,
      moves: i.moves.map((m) => {
        if (m.name !== move.name) return m;
        const maxPP = m.maxPP ?? DEFAULT_MAX_PP;
        const currentPP = m.currentPP ?? maxPP;
        return { ...m, maxPP, currentPP: Math.max(0, Math.min(maxPP, currentPP + delta)) };
      }),
      updatedAt: Date.now(),
    }));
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
      <View style={styles.leftColumn}>
        <Text style={styles.sectionTitle}>{Strings.calculator.roster}</Text>
        <View style={styles.rosterCard}>
          <View style={styles.grid}>
            {roster.map((item) => (
              <View key={item.instanceId} style={styles.gridCell}>
                <PokemonRosterRow
                  instance={item}
                  selected={item.instanceId === attackerId}
                  onPress={() => setAttackerId(item.instanceId)}
                />
              </View>
            ))}
          </View>
        </View>
        {attacker && (
          <View style={styles.hpSection}>
            <StatBar label={Strings.calculator.hp} current={attacker.currentHp} max={maxHp} color={Colors.hp} onChange={setHp} />
            <Text style={styles.statusSectionTitle}>{Strings.calculator.status}</Text>
            <View style={styles.statusRow}>
              {STATUS_OPTIONS.map((status) => (
                <Pressable
                  key={status}
                  style={[styles.statusChip, attacker.status === status && styles.statusChipActive]}
                  onPress={() => setStatus(status)}
                >
                  <Text style={attacker.status === status ? styles.statusTextActive : styles.statusText}>
                    {Strings.status[status]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      <View style={styles.rightColumn}>
        <Text style={styles.sectionTitle}>{Strings.calculator.moves}</Text>
        {!attacker ? (
          <Text style={styles.hint}>{Strings.calculator.selectAttacker}</Text>
        ) : attacker.moves.length === 0 ? (
          <Text style={styles.hint}>{Strings.calculator.noMoves}</Text>
        ) : (
          attacker.moves.map((move) => {
            const detail = moveDetails[move.name];
            return (
            <View key={move.name} style={styles.moveRow}>
              <Pressable
                style={styles.moveNameArea}
                onPress={() => navigation.navigate('CalcTypeSelect', { attackerId: attacker.instanceId, move })}
              >
                <View style={styles.moveNameRow}>
                  {detail && <TypeBadge type={detail.type.name} compact />}
                  {detail && <DamageClassBadge damageClass={detail.damage_class.name} compact />}
                  <Text style={styles.moveName}>{move.name.replace(/-/g, ' ')}</Text>
                </View>
                {detail && <MoveEffectHint move={detail} compact />}
              </Pressable>
              <View style={styles.ppControls}>
                <Pressable style={styles.ppButton} onPress={() => adjustPp(move, -1)}>
                  <Minus size={14} color={Colors.muted} strokeWidth={2.5} />
                </Pressable>
                <Text style={styles.ppValue}>
                  {move.currentPP ?? DEFAULT_MAX_PP}/{move.maxPP ?? DEFAULT_MAX_PP} {Strings.movePicker.pp}
                </Text>
                <Pressable style={styles.ppButton} onPress={() => adjustPp(move, 1)}>
                  <Plus size={14} color={Colors.accent} strokeWidth={2.5} />
                </Pressable>
              </View>
            </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', backgroundColor: Colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.md },
  emptyText: { color: Colors.muted, fontFamily: Fonts.body, textAlign: 'center' },

  leftColumn: { flex: 1.2, flexDirection: 'column', borderRightWidth: 1, borderRightColor: Colors.border, padding: Spacing.lg },
  rightColumn: { flex: 1, padding: Spacing.lg },
  sectionTitle: { fontFamily: Fonts.title, fontSize: 11, color: Colors.muted, letterSpacing: 1.5, marginBottom: Spacing.sm },
  hint: { color: Colors.faint, fontFamily: Fonts.body, fontSize: 12 },
  rosterCard: {
    maxHeight: 190,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridCell: {
    width: '33.33%',
  },
  hpSection: { marginTop: Spacing.sm },
  statusSectionTitle: {
    fontFamily: Fonts.title,
    fontSize: 9,
    color: Colors.muted,
    letterSpacing: 1,
    marginTop: Spacing.sm,
    marginBottom: 4,
  },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap' },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 4,
    marginBottom: 4,
  },
  statusChipActive: { backgroundColor: Colors.accentDim, borderColor: Colors.accent },
  statusText: { color: Colors.muted, fontFamily: Fonts.body, fontSize: 10 },
  statusTextActive: { color: Colors.accent, fontFamily: Fonts.bodySemiBold, fontSize: 10 },

  moveRow: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  moveNameArea: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  moveNameRow: { flexDirection: 'row', alignItems: 'center' },
  moveName: { textTransform: 'capitalize', color: Colors.text, fontFamily: Fonts.bodySemiBold, fontSize: 13 },
  ppControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  ppButton: {
    padding: 6,
    backgroundColor: Colors.card,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ppValue: { flex: 1, textAlign: 'center', color: Colors.muted, fontFamily: Fonts.body, fontSize: 11 },
});
