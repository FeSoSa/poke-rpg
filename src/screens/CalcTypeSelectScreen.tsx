import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Switch } from 'react-native';
import { Swords, Zap, Target } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTeamStore } from '../store/teamStore';
import { TypeMultiSelect } from '../components/TypeMultiSelect';
import { calcOtherStat } from '../domain/stats';
import { DEFAULT_IV, DEFAULT_EV, DEFAULT_NATURE, PokemonInstance } from '../domain/types';
import { PokeApi } from '../api/pokeClient';
import type { ApiMove, ApiType } from '../api/types';
import { combinedEffectiveness } from '../domain/effectiveness';
import { calcDamage, DamageResult } from '../domain/damage';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CalcTypeSelect'>;

function allInstances(team: (PokemonInstance | null)[], boxMons: Record<string, (PokemonInstance | null)[]>): PokemonInstance[] {
  const fromTeam = team.filter((m): m is PokemonInstance => m !== null);
  const fromBoxes = Object.values(boxMons)
    .flat()
    .filter((m): m is PokemonInstance => m !== null);
  return [...fromTeam, ...fromBoxes];
}

export function CalcTypeSelectScreen({ route }: Props) {
  const { attackerId, move } = route.params;
  const findInstance = useTeamStore((s) => s.findInstance);
  const team = useTeamStore((s) => s.team);
  const boxMons = useTeamStore((s) => s.boxMons);
  const roster = useMemo(() => allInstances(team, boxMons), [team, boxMons]);

  const attacker = findInstance(attackerId)?.instance ?? null;

  const [moveDetail, setMoveDetail] = useState<ApiMove | null>(null);
  const [loadingMove, setLoadingMove] = useState(true);

  const [defenderId, setDefenderId] = useState<string | null>(null);
  const defenderInstance = roster.find((m) => m.instanceId === defenderId) ?? null;
  const [defenderTypes, setDefenderTypes] = useState<string[]>([]);
  const [isCrit, setIsCrit] = useState(false);
  const [result, setResult] = useState<DamageResult | null>(null);
  const [effectivenessLabel, setEffectivenessLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoadingMove(true);
    PokeApi.getMoveByUrl(move.url)
      .then(setMoveDetail)
      .catch(() => setError(Strings.calculator.moveUnavailable))
      .finally(() => setLoadingMove(false));
  }, [move.url]);

  // Picking a real roster defender pre-fills its types and supplies real
  // Defense/Sp.Defense stats. Manual type selection remains available for
  // an off-roster target, in which case we fall back to a neutral base-80
  // defense stat at the attacker's level.
  useEffect(() => {
    if (defenderInstance) {
      setDefenderTypes(defenderInstance.types.slice(0, 2));
    }
  }, [defenderInstance]);

  const handleCalculate = async () => {
    if (!attacker || !moveDetail || defenderTypes.length === 0) return;
    setError(null);
    try {
      const attackType = await PokeApi.getType(moveDetail.type.name);
      const { multiplier, label } = combinedEffectiveness(attackType as ApiType, defenderTypes);

      const isStab = attacker.types.includes(moveDetail.type.name);
      const isSpecial = moveDetail.damage_class.name === 'special';
      const attackStat = isSpecial
        ? calcOtherStat({ base: attacker.baseStats.specialAttack, level: attacker.level, iv: attacker.ivs.specialAttack ?? DEFAULT_IV, ev: attacker.evs.specialAttack ?? DEFAULT_EV, natureMultiplier: attacker.natureMultipliers.specialAttack ?? DEFAULT_NATURE })
        : calcOtherStat({ base: attacker.baseStats.attack, level: attacker.level, iv: attacker.ivs.attack ?? DEFAULT_IV, ev: attacker.evs.attack ?? DEFAULT_EV, natureMultiplier: attacker.natureMultipliers.attack ?? DEFAULT_NATURE });

      const defenseStat = defenderInstance
        ? isSpecial
          ? calcOtherStat({ base: defenderInstance.baseStats.specialDefense, level: defenderInstance.level, iv: defenderInstance.ivs.specialDefense ?? DEFAULT_IV, ev: defenderInstance.evs.specialDefense ?? DEFAULT_EV, natureMultiplier: defenderInstance.natureMultipliers.specialDefense ?? DEFAULT_NATURE })
          : calcOtherStat({ base: defenderInstance.baseStats.defense, level: defenderInstance.level, iv: defenderInstance.ivs.defense ?? DEFAULT_IV, ev: defenderInstance.evs.defense ?? DEFAULT_EV, natureMultiplier: defenderInstance.natureMultipliers.defense ?? DEFAULT_NATURE })
        : calcOtherStat({ base: 80, level: attacker.level }); // neutral fallback for an off-roster/manual-type defender

      const damageResult = calcDamage({
        attackerLevel: attacker.level,
        power: moveDetail.power ?? 0,
        attackStat,
        defenseStat,
        isStab,
        effectivenessMultiplier: multiplier,
        isCrit,
      });

      setResult(damageResult);
      setEffectivenessLabel(label);
    } catch {
      setError(Strings.calculator.effectivenessError);
    }
  };

  const canCalculate = !!moveDetail && defenderTypes.length > 0;

  return (
    <View style={styles.container}>
      <ScrollView style={styles.formPanel} contentContainerStyle={styles.formContent}>
        <View style={styles.section}>
          <Text style={styles.moveTitle}>{move.name.replace(/-/g, ' ')}</Text>
          {loadingMove && <ActivityIndicator color={Colors.accent} style={{ marginTop: 8 }} />}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{Strings.calculator.rosterDefender}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Pressable
              style={[styles.pill, defenderId === null && styles.pillActive]}
              onPress={() => setDefenderId(null)}
            >
              <Text style={defenderId === null ? styles.pillTextActive : styles.pillText}>{Strings.calculator.manualTypes}</Text>
            </Pressable>
            {roster
              .filter((m) => m.instanceId !== attackerId)
              .map((mon) => (
                <Pressable
                  key={mon.instanceId}
                  style={[styles.pill, defenderId === mon.instanceId && styles.pillActive]}
                  onPress={() => setDefenderId(mon.instanceId)}
                >
                  <Text style={defenderId === mon.instanceId ? styles.pillTextActive : styles.pillText}>
                    {mon.nickname ?? mon.species.name}
                  </Text>
                </Pressable>
              ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{Strings.calculator.defenderTypes}</Text>
          <TypeMultiSelect selected={defenderTypes} onChange={setDefenderTypes} maxSelected={2} />
        </View>

        <View style={styles.section}>
          <View style={styles.critRow}>
            <View style={styles.critLabelRow}>
              <Zap size={14} color={Colors.gold} strokeWidth={2} />
              <Text style={styles.sectionTitle}>{Strings.calculator.criticalHit}</Text>
            </View>
            <Switch
              value={isCrit}
              onValueChange={setIsCrit}
              trackColor={{ false: Colors.border, true: Colors.accentDim }}
              thumbColor={isCrit ? Colors.accent : Colors.muted}
            />
          </View>
        </View>

        <Pressable
          style={[styles.calcButton, !canCalculate && styles.calcButtonDisabled]}
          onPress={handleCalculate}
          disabled={!canCalculate}
        >
          <Target size={16} color={Colors.white} strokeWidth={2.5} />
          <Text style={styles.calcButtonText}>{Strings.calculator.calculate}</Text>
        </Pressable>

        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      <View style={styles.resultPanel}>
        {result && effectivenessLabel ? (
          <>
            <Text style={styles.resultDamage}>{result.damage}</Text>
            <Text style={styles.resultDamageLabel}>{Strings.calculator.damage}</Text>
            <View style={styles.resultDivider} />
            <Text style={styles.resultEffectiveness}>{effectivenessLabel}</Text>
            <View style={styles.resultTagsRow}>
              <ResultTag label="STAB" value={`x${result.stab}`} />
              <ResultTag label="CRIT" value={`x${result.crit}`} />
              <ResultTag label="RNG" value={`x${result.random.toFixed(2)}`} />
            </View>
          </>
        ) : (
          <>
            <Swords size={32} color={Colors.faint} strokeWidth={1.5} />
            <Text style={styles.resultPlaceholder}>{Strings.calculator.selectPrompt}</Text>
          </>
        )}
      </View>
    </View>
  );
}

function ResultTag({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.resultTag}>
      <Text style={styles.resultTagLabel}>{label}</Text>
      <Text style={styles.resultTagValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', backgroundColor: Colors.bg },
  formPanel: { flex: 1.3, borderRightWidth: 1, borderRightColor: Colors.border },
  formContent: { padding: Spacing.lg },
  section: { marginBottom: Spacing.lg },
  sectionTitle: { fontFamily: Fonts.title, fontSize: 11, color: Colors.muted, letterSpacing: 1.5, marginBottom: Spacing.sm },
  moveTitle: { fontFamily: Fonts.title, fontSize: 18, color: Colors.text, textTransform: 'capitalize' },

  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  pillActive: { backgroundColor: Colors.accentDim, borderColor: Colors.accent },
  pillText: { color: Colors.muted, textTransform: 'capitalize', fontFamily: Fonts.body, fontSize: 12 },
  pillTextActive: { color: Colors.accentGlow, textTransform: 'capitalize', fontFamily: Fonts.bodySemiBold, fontSize: 12 },

  critRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  critLabelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },

  calcButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: Radius.md,
    marginTop: Spacing.sm,
  },
  calcButtonDisabled: { backgroundColor: Colors.card, opacity: 0.6 },
  calcButtonText: { color: Colors.white, fontFamily: Fonts.title, fontSize: 14 },
  error: { color: Colors.danger, paddingTop: Spacing.md, textAlign: 'center', fontFamily: Fonts.body, fontSize: 12 },

  resultPanel: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.surface,
  },
  resultPlaceholder: {
    color: Colors.faint,
    fontFamily: Fonts.body,
    fontSize: 12,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
  resultDamage: { fontFamily: Fonts.title, fontSize: 56, color: Colors.text, lineHeight: 60 },
  resultDamageLabel: { fontFamily: Fonts.title, fontSize: 11, color: Colors.muted, letterSpacing: 2 },
  resultDivider: { width: 40, height: 1, backgroundColor: Colors.border, marginVertical: Spacing.md },
  resultEffectiveness: { fontFamily: Fonts.bodySemiBold, fontSize: 15, color: Colors.accentGlow, textAlign: 'center' },
  resultTagsRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  resultTag: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  resultTagLabel: { fontFamily: Fonts.body, fontSize: 9, color: Colors.muted, letterSpacing: 1 },
  resultTagValue: { fontFamily: Fonts.title, fontSize: 13, color: Colors.text, marginTop: 2 },
});
