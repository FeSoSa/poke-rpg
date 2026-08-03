import React, { useEffect, useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { AlertTriangle, Check } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PokeApi, PokeApiUnavailableError } from '../api/pokeClient';
import { fetchFullPokemonBundle, createInstanceFromApiBundle, PokemonBundle } from '../domain/mappers';
import { useTeamStore } from '../store/teamStore';
import { TypeBadge } from '../components/TypeBadge';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddPokemonConfirm'>;

export function AddPokemonConfirmScreen({ route, navigation }: Props) {
  const { targetLocation, speciesName } = route.params;
  const [bundle, setBundle] = useState<PokemonBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const addToTeam = useTeamStore((s) => s.addToTeam);
  const addToBox = useTeamStore((s) => s.addToBox);

  useEffect(() => {
    fetchFullPokemonBundle(speciesName)
      .then(setBundle)
      .catch(() => setError(Strings.addPokemon.previewError));
  }, [speciesName]);

  const handleConfirm = async () => {
    if (!bundle) return;
    setAdding(true);
    setError(null);
    try {
      const instance = createInstanceFromApiBundle(bundle);

      let added: boolean;
      if (targetLocation?.kind === 'pc') {
        added = addToBox(instance, targetLocation.boxId, targetLocation.index);
      } else {
        added = addToTeam(instance, targetLocation?.kind === 'team' ? targetLocation.index : undefined);
        if (!added) {
          added = addToBox(instance);
        }
      }

      if (!added) {
        setError(Strings.addPokemon.noSlot);
        return;
      }
      navigation.popTo('MainTabs');
    } catch (err) {
      if (err instanceof PokeApiUnavailableError) {
        setError(Strings.addPokemon.offlineError);
      } else {
        setError(Strings.addPokemon.genericError);
      }
    } finally {
      setAdding(false);
    }
  };

  if (error && !bundle) {
    return (
      <View style={styles.center}>
        <AlertTriangle size={20} color={Colors.danger} strokeWidth={2} />
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  if (!bundle) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.accent} />
        <Text style={styles.hint}>{Strings.addPokemon.loadingPreview}</Text>
      </View>
    );
  }

  const spriteUrl =
    bundle.pokemon.sprites.other?.['official-artwork']?.front_default ?? bundle.pokemon.sprites.front_default;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{Strings.addPokemon.confirmTitle}</Text>
      {spriteUrl ? <Image source={{ uri: spriteUrl }} style={styles.sprite} /> : <View style={styles.sprite} />}
      <Text style={styles.name}>{bundle.pokemon.name}</Text>
      <View style={styles.typesRow}>
        {bundle.pokemon.types
          .slice()
          .sort((a, b) => a.slot - b.slot)
          .map((t) => (
            <TypeBadge key={t.type.name} type={t.type.name} />
          ))}
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable style={[styles.confirmButton, adding && styles.confirmButtonDisabled]} onPress={handleConfirm} disabled={adding}>
        {adding ? (
          <ActivityIndicator color={Colors.white} />
        ) : (
          <>
            <Check size={16} color={Colors.white} strokeWidth={2.5} />
            <Text style={styles.confirmButtonText}>{Strings.addPokemon.confirmAdd}</Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg, gap: Spacing.sm },
  hint: { color: Colors.muted, fontFamily: Fonts.body },
  title: {
    fontFamily: Fonts.title,
    fontSize: 11,
    color: Colors.muted,
    letterSpacing: 1.5,
    marginBottom: Spacing.lg,
  },
  sprite: { width: 128, height: 128 },
  name: {
    fontFamily: Fonts.title,
    fontSize: 20,
    color: Colors.text,
    textTransform: 'capitalize',
    marginTop: Spacing.sm,
  },
  typesRow: { flexDirection: 'row', marginTop: Spacing.sm, marginBottom: Spacing.lg },
  error: { color: Colors.danger, fontFamily: Fonts.body, fontSize: 13, textAlign: 'center', marginBottom: Spacing.md },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.md,
  },
  confirmButtonDisabled: { opacity: 0.6 },
  confirmButtonText: { color: Colors.white, fontFamily: Fonts.title, fontSize: 14 },
});
