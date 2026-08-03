import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, Pressable, TextInput, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { ArrowLeftRight, Trash2, Sparkles, Minus, Plus, ChevronUp, Gem, Undo2 } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTeamStore } from '../store/teamStore';
import { TypeBadge } from '../components/TypeBadge';
import { MovePicker } from '../components/MovePicker';
import { MegaFormPickerModal, MegaFormOption } from '../components/MegaFormPickerModal';
import { calcOtherStat } from '../domain/stats';
import { getXpForLevel, getXpToNextLevel, getLevelForXp } from '../domain/xp';
import { DEFAULT_IV, DEFAULT_EV, DEFAULT_NATURE, StatusCondition } from '../domain/types';
import { PokeApi } from '../api/pokeClient';
import {
  applyEvolution,
  findEvolutionOptions,
  describeEvolutionRequirement,
  applyMegaEvolution,
  revertMegaEvolution,
  findMegaVarieties,
} from '../domain/mappers';
import type { ApiEvolutionChain, ApiGrowthRate, ApiPokemonSpecies } from '../api/types';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PokemonDetail'>;

const STATUS_OPTIONS: StatusCondition[] = ['none', 'paralyzed', 'burned', 'poisoned', 'asleep', 'frozen', 'confused'];

export function PokemonDetailScreen({ route, navigation }: Props) {
  const { instanceId } = route.params;
  const findInstance = useTeamStore((s) => s.findInstance);
  const updateInstance = useTeamStore((s) => s.updateInstance);
  const moveInstance = useTeamStore((s) => s.moveInstance);
  const removeInstance = useTeamStore((s) => s.removeInstance);
  const team = useTeamStore((s) => s.team);
  const boxes = useTeamStore((s) => s.boxes);

  const found = findInstance(instanceId);
  const [levelDraft, setLevelDraft] = useState(found ? String(found.instance.level) : '');
  const [xpDraft, setXpDraft] = useState(found ? String(found.instance.currentXp) : '');
  const [evolutionChain, setEvolutionChain] = useState<ApiEvolutionChain | null>(null);
  const [evolving, setEvolving] = useState(false);
  const [growthCurve, setGrowthCurve] = useState<ApiGrowthRate | null>(null);
  const [species, setSpecies] = useState<ApiPokemonSpecies | null>(null);
  const [megaTransforming, setMegaTransforming] = useState(false);
  const [megaPickerVisible, setMegaPickerVisible] = useState(false);
  const [megaOptions, setMegaOptions] = useState<MegaFormOption[]>([]);

  useEffect(() => {
    if (!found) return;
    PokeApi.getEvolutionChainByUrl(found.instance.evolutionChainUrl)
      .then(setEvolutionChain)
      .catch(() => setEvolutionChain(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found?.instance.evolutionChainUrl]);

  useEffect(() => {
    if (!found) return;
    PokeApi.getGrowthRateByUrl(found.instance.growthRateUrl)
      .then(setGrowthCurve)
      .catch(() => setGrowthCurve(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found?.instance.growthRateUrl]);

  useEffect(() => {
    if (!found) return;
    PokeApi.getSpeciesByUrl(found.instance.species.speciesUrl)
      .then(setSpecies)
      .catch(() => setSpecies(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found?.instance.species.speciesUrl]);

  if (!found) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>{Strings.detail.notFound}</Text>
      </View>
    );
  }

  const { instance, location } = found;

  const derived = {
    attack: calcOtherStat({ base: instance.baseStats.attack, level: instance.level, iv: instance.ivs.attack ?? DEFAULT_IV, ev: instance.evs.attack ?? DEFAULT_EV, natureMultiplier: instance.natureMultipliers.attack ?? DEFAULT_NATURE }),
    defense: calcOtherStat({ base: instance.baseStats.defense, level: instance.level, iv: instance.ivs.defense ?? DEFAULT_IV, ev: instance.evs.defense ?? DEFAULT_EV, natureMultiplier: instance.natureMultipliers.defense ?? DEFAULT_NATURE }),
    specialAttack: calcOtherStat({ base: instance.baseStats.specialAttack, level: instance.level, iv: instance.ivs.specialAttack ?? DEFAULT_IV, ev: instance.evs.specialAttack ?? DEFAULT_EV, natureMultiplier: instance.natureMultipliers.specialAttack ?? DEFAULT_NATURE }),
    specialDefense: calcOtherStat({ base: instance.baseStats.specialDefense, level: instance.level, iv: instance.ivs.specialDefense ?? DEFAULT_IV, ev: instance.evs.specialDefense ?? DEFAULT_EV, natureMultiplier: instance.natureMultipliers.specialDefense ?? DEFAULT_NATURE }),
    speed: calcOtherStat({ base: instance.baseStats.speed, level: instance.level, iv: instance.ivs.speed ?? DEFAULT_IV, ev: instance.evs.speed ?? DEFAULT_EV, natureMultiplier: instance.natureMultipliers.speed ?? DEFAULT_NATURE }),
  };

  const commitLevel = () => {
    const parsed = parseInt(levelDraft, 10);
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 100) {
      setLevelDraft(String(instance.level));
      return;
    }
    updateInstance(instanceId, (i) => ({
      ...i,
      level: parsed,
      updatedAt: Date.now(),
    }));
  };

  const setXp = (next: number) => {
    const clamped = Math.max(0, next);
    updateInstance(instanceId, (i) => {
      const newLevel = growthCurve ? getLevelForXp(growthCurve, clamped) : i.level;
      return {
        ...i,
        currentXp: clamped,
        level: newLevel,
        updatedAt: Date.now(),
      };
    });
    setXpDraft(String(clamped));
    setLevelDraft(String(growthCurve ? getLevelForXp(growthCurve, clamped) : instance.level));
  };

  const commitXp = () => {
    const parsed = parseInt(xpDraft, 10);
    if (Number.isNaN(parsed) || parsed < 0) {
      setXpDraft(String(instance.currentXp));
      return;
    }
    setXp(parsed);
  };

  const xpToNext = growthCurve ? getXpToNextLevel(growthCurve, instance.currentXp) : null;
  const currentLevelXp = growthCurve ? getXpForLevel(growthCurve, instance.level) : 0;
  const nextLevelXp = growthCurve ? getXpForLevel(growthCurve, instance.level + 1) : 0;
  const xpProgressPct =
    xpToNext === null || nextLevelXp === currentLevelXp
      ? 100
      : Math.max(0, Math.min(100, ((instance.currentXp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100));

  const evolutionOptions = evolutionChain
    ? findEvolutionOptions(evolutionChain.chain, instance.species.name, instance.level)
    : [];

  const handleEvolve = async (targetName: string) => {
    setEvolving(true);
    try {
      const updated = await applyEvolution(instance, targetName);
      updateInstance(instanceId, () => updated);
    } catch {
      Alert.alert(Strings.detail.evolutionFailedTitle, Strings.detail.evolutionFailedMsg);
    } finally {
      setEvolving(false);
    }
  };

  const confirmEvolve = (targetName: string) => {
    Alert.alert(
      Strings.detail.evolveConfirmTitle,
      Strings.detail.evolveConfirmMsg(instance.nickname ?? instance.species.name, targetName),
      [
        { text: Strings.common.cancel, style: 'cancel' },
        { text: Strings.detail.evolve, onPress: () => handleEvolve(targetName) },
      ]
    );
  };

  const megaVarieties = species ? findMegaVarieties(species) : [];
  const hasMegaForm = megaVarieties.length > 0;

  const handleMegaTransform = async (slug: string) => {
    setMegaPickerVisible(false);
    setMegaTransforming(true);
    try {
      const updated = await applyMegaEvolution(instance, slug);
      updateInstance(instanceId, () => updated);
    } catch {
      Alert.alert(Strings.detail.megaFailedTitle, Strings.detail.megaFailedMsg);
    } finally {
      setMegaTransforming(false);
    }
  };

  const handleMegaButtonPress = async () => {
    if (instance.megaForm) {
      updateInstance(instanceId, (i) => revertMegaEvolution(i));
      return;
    }
    if (megaVarieties.length === 1) {
      handleMegaTransform(megaVarieties[0].name);
      return;
    }
    setMegaTransforming(true);
    try {
      const resolved = await Promise.all(
        megaVarieties.map(async (v) => {
          const p = await PokeApi.getPokemonByUrl(v.url);
          return {
            slug: v.name,
            label: formatMegaLabel(v.name),
            spriteUrl: p.sprites.other?.['official-artwork']?.front_default ?? p.sprites.front_default,
          };
        })
      );
      setMegaOptions(resolved);
      setMegaPickerVisible(true);
    } catch {
      Alert.alert(Strings.detail.megaFailedTitle, Strings.detail.megaFailedMsg);
    } finally {
      setMegaTransforming(false);
    }
  };

  const isInTeam = location.kind === 'team';
  const otherTeamIndex = team.findIndex((m) => m === null);
  const firstBoxId = boxes[0]?.boxId;

  const handleMoveSlot = () => {
    if (isInTeam) {
      if (!firstBoxId) return;
      const boxSlots = useTeamStore.getState().boxMons[firstBoxId];
      const emptyIndex = boxSlots.findIndex((s) => s === null);
      if (emptyIndex === -1) {
        Alert.alert(Strings.detail.pcFullTitle, Strings.detail.pcFullMsg);
        return;
      }
      moveInstance(location, { kind: 'pc', boxId: firstBoxId, index: emptyIndex });
    } else {
      if (otherTeamIndex === -1) {
        Alert.alert(Strings.detail.teamFullTitle, Strings.detail.teamFullMsg);
        return;
      }
      moveInstance(location, { kind: 'team', index: otherTeamIndex });
    }
  };

  const handleRelease = () => {
    Alert.alert(Strings.detail.releaseTitle, Strings.detail.releaseMsg(instance.nickname ?? instance.species.name), [
      { text: Strings.common.cancel, style: 'cancel' },
      {
        text: Strings.detail.release,
        style: 'destructive',
        onPress: () => {
          removeInstance(location);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Left: identity panel */}
      <ScrollView style={styles.leftPanel} contentContainerStyle={styles.leftPanelContent}>
        {instance.spriteUrl ? (
          <Image source={{ uri: instance.spriteUrl }} style={styles.sprite} />
        ) : (
          <View style={styles.sprite} />
        )}
        <Text style={styles.name} numberOfLines={1}>
          {instance.nickname ?? instance.species.name}
        </Text>
        <View style={styles.typesRow}>
          {instance.types.map((t) => (
            <TypeBadge key={t} type={t} />
          ))}
        </View>

        <View style={styles.levelRow}>
          <Text style={styles.levelLabel}>{Strings.common.levelAbbrev}</Text>
          <TextInput
            style={styles.levelInput}
            value={levelDraft}
            onChangeText={setLevelDraft}
            onBlur={commitLevel}
            onSubmitEditing={commitLevel}
            keyboardType="number-pad"
          />
        </View>

        <View style={styles.xpSection}>
          <View style={styles.xpHeaderRow}>
            <Text style={styles.xpLabel}>{Strings.detail.xp}</Text>
            {xpToNext === null && <Text style={styles.xpMaxText}>{Strings.detail.maxLevel}</Text>}
          </View>
          <View style={styles.xpTrack}>
            <View style={[styles.xpFill, { width: `${xpProgressPct}%` }]} />
          </View>
          <View style={styles.xpControlsRow}>
            <Pressable style={styles.xpButton} onPress={() => setXp(instance.currentXp - 100)}>
              <Minus size={14} color={Colors.muted} strokeWidth={2.5} />
            </Pressable>
            <TextInput
              style={styles.xpInput}
              value={xpDraft}
              onChangeText={setXpDraft}
              onBlur={commitXp}
              onSubmitEditing={commitXp}
              keyboardType="number-pad"
            />
            <Pressable style={styles.xpButton} onPress={() => setXp(instance.currentXp + 100)}>
              <Plus size={14} color={Colors.gold} strokeWidth={2.5} />
            </Pressable>
          </View>
          {xpToNext !== null && (
            <>
              <Text style={styles.xpToNextText}>{Strings.detail.xpToNext(xpToNext)}</Text>
              <Pressable style={styles.levelUpButton} onPress={() => setXp(instance.currentXp + xpToNext)}>
                <ChevronUp size={14} color={Colors.gold} strokeWidth={2.5} />
                <Text style={styles.levelUpButtonText}>{Strings.detail.levelUp}</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.actionsRow}>
          <Pressable style={styles.actionButton} onPress={handleMoveSlot}>
            <ArrowLeftRight size={14} color={Colors.text} strokeWidth={2} />
            <Text style={styles.actionButtonText}>{isInTeam ? Strings.detail.toPc : Strings.detail.toTeam}</Text>
          </Pressable>
          <Pressable style={[styles.actionButton, styles.releaseButton]} onPress={handleRelease}>
            <Trash2 size={14} color={Colors.danger} strokeWidth={2} />
            <Text style={styles.releaseButtonText}>{Strings.detail.release}</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Right: scrollable detail panel */}
      <ScrollView style={styles.rightPanel} contentContainerStyle={styles.rightContent}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{Strings.detail.stats}</Text>
          <View style={styles.statsGrid}>
            <StatCell label={Strings.detail.attack} value={derived.attack} />
            <StatCell label={Strings.detail.defense} value={derived.defense} />
            <StatCell label={Strings.detail.spAtk} value={derived.specialAttack} />
            <StatCell label={Strings.detail.spDef} value={derived.specialDefense} />
            <StatCell label={Strings.detail.speed} value={derived.speed} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{Strings.detail.status}</Text>
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((status) => (
              <Pressable
                key={status}
                style={[styles.statusChip, instance.status === status && styles.statusChipActive]}
                onPress={() => updateInstance(instanceId, (i) => ({ ...i, status, updatedAt: Date.now() }))}
              >
                <Text style={instance.status === status ? styles.statusTextActive : styles.statusText}>
                  {Strings.status[status]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{Strings.detail.moves}</Text>
          <MovePicker
            pokemonUrl={instance.species.pokemonUrl}
            level={instance.level}
            equipped={instance.moves}
            onChange={(moves) => updateInstance(instanceId, (i) => ({ ...i, moves, updatedAt: Date.now() }))}
          />
        </View>

        {evolutionOptions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{Strings.detail.evolve}</Text>
            {evolving ? (
              <ActivityIndicator color={Colors.accent} />
            ) : (
              evolutionOptions.map((opt) => (
                <Pressable key={opt.species.name} style={styles.evolveButton} onPress={() => confirmEvolve(opt.species.name)}>
                  <Sparkles size={14} color={Colors.gold} strokeWidth={2} />
                  <View style={styles.evolveButtonTextGroup}>
                    <Text style={styles.evolveButtonText}>{Strings.detail.evolveInto(opt.species.name)}</Text>
                    <Text style={styles.evolveButtonRequirement}>{describeEvolutionRequirement(opt.evolution_details)}</Text>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        )}

        {hasMegaForm && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{Strings.detail.mega}</Text>
            {megaTransforming ? (
              <ActivityIndicator color={Colors.accent} />
            ) : (
              <Pressable
                style={[styles.evolveButton, instance.megaForm && styles.megaButtonActive]}
                onPress={handleMegaButtonPress}
                disabled={megaTransforming}
              >
                {instance.megaForm ? (
                  <Undo2 size={14} color={Colors.text} strokeWidth={2} />
                ) : (
                  <Gem size={14} color={Colors.gold} strokeWidth={2} />
                )}
                <Text style={instance.megaForm ? styles.megaButtonTextActive : styles.evolveButtonText}>
                  {instance.megaForm ? Strings.detail.megaRevert : Strings.detail.megaTransform}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>

      <MegaFormPickerModal
        visible={megaPickerVisible}
        options={megaOptions}
        onSelect={handleMegaTransform}
        onCancel={() => setMegaPickerVisible(false)}
      />
    </View>
  );
}

function formatMegaLabel(slug: string): string {
  const suffixMatch = slug.match(/-mega-(x|y)$/);
  const base = slug.replace(/-mega(-(x|y))?$/, '');
  const capitalized = base.charAt(0).toUpperCase() + base.slice(1);
  return suffixMatch ? `Mega ${capitalized} ${suffixMatch[1].toUpperCase()}` : `Mega ${capitalized}`;
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statCell}>
      <Text style={styles.statCellLabel}>{label}</Text>
      <Text style={styles.statCellValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', backgroundColor: Colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg },
  notFoundText: { color: Colors.muted, fontFamily: Fonts.body },

  leftPanel: {
    width: 220,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  leftPanelContent: {
    padding: Spacing.lg,
  },
  sprite: { width: 96, height: 96, alignSelf: 'center' },
  name: {
    fontFamily: Fonts.title,
    fontSize: 18,
    color: Colors.text,
    textTransform: 'capitalize',
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  typesRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 6, marginBottom: Spacing.md },

  levelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md, gap: Spacing.sm },
  levelLabel: { fontFamily: Fonts.title, fontSize: 12, color: Colors.muted, letterSpacing: 1 },
  levelInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    width: 64,
    textAlign: 'center',
    color: Colors.text,
    fontFamily: Fonts.title,
    fontSize: 14,
    backgroundColor: Colors.card,
  },

  xpSection: { marginBottom: Spacing.md },
  xpHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  xpLabel: { fontFamily: Fonts.title, fontSize: 11, color: Colors.muted, letterSpacing: 1.5 },
  xpMaxText: { fontFamily: Fonts.bodySemiBold, fontSize: 10, color: Colors.gold, letterSpacing: 1 },
  xpTrack: { height: 6, borderRadius: Radius.sm, backgroundColor: Colors.card, overflow: 'hidden' },
  xpFill: { height: '100%', backgroundColor: Colors.gold },
  xpControlsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 },
  xpButton: {
    padding: 6,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  xpInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    textAlign: 'center',
    paddingVertical: 6,
    color: Colors.text,
    fontFamily: Fonts.title,
    fontSize: 13,
    backgroundColor: Colors.card,
  },
  xpToNextText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.muted,
    marginTop: 4,
    textAlign: 'center',
  },
  levelUpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gold,
    backgroundColor: 'rgba(212,168,78,0.1)',
  },
  levelUpButtonText: { fontFamily: Fonts.bodySemiBold, fontSize: 11, color: Colors.gold },

  actionsRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionButtonText: { fontFamily: Fonts.bodySemiBold, fontSize: 11, color: Colors.text },
  releaseButton: { borderColor: Colors.danger, backgroundColor: Colors.dangerDim },
  releaseButtonText: { fontFamily: Fonts.bodySemiBold, fontSize: 11, color: Colors.danger },

  rightPanel: { flex: 1 },
  rightContent: { padding: Spacing.lg },
  section: { marginBottom: Spacing.xl },
  sectionTitle: {
    fontFamily: Fonts.title,
    fontSize: 11,
    color: Colors.muted,
    letterSpacing: 1.5,
    marginBottom: Spacing.sm,
  },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  statCell: {
    minWidth: 90,
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
  },
  statCellLabel: { fontFamily: Fonts.body, fontSize: 10, color: Colors.muted },
  statCellValue: { fontFamily: Fonts.title, fontSize: 18, color: Colors.text, marginTop: 2 },

  statusRow: { flexDirection: 'row', flexWrap: 'wrap' },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  statusChipActive: { backgroundColor: Colors.accentDim, borderColor: Colors.accent },
  statusText: { color: Colors.muted, fontFamily: Fonts.body, fontSize: 12 },
  statusTextActive: { color: Colors.accent, fontFamily: Fonts.bodySemiBold, fontSize: 12 },

  evolveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(212,168,78,0.1)',
    borderWidth: 1,
    borderColor: Colors.gold,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  evolveButtonTextGroup: { flex: 1 },
  evolveButtonText: { fontFamily: Fonts.bodySemiBold, color: Colors.gold, textTransform: 'capitalize', fontSize: 13 },
  evolveButtonRequirement: { fontFamily: Fonts.body, color: Colors.muted, fontSize: 10, marginTop: 2, textTransform: 'capitalize' },

  megaButtonActive: { backgroundColor: Colors.card, borderColor: Colors.border },
  megaButtonTextActive: { fontFamily: Fonts.bodySemiBold, color: Colors.text, fontSize: 13 },
});
