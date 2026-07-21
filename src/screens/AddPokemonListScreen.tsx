import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, ActivityIndicator, LayoutChangeEvent } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PokeApi } from '../api/pokeClient';
import { extractIdFromUrl, spriteUrlForId } from '../domain/sprites';
import { SearchAutocomplete } from '../components/SearchAutocomplete';
import { computeGridColumns } from '../components/gridLayout';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddPokemonList'>;

interface SpeciesEntry {
  name: string;
  id: number;
  spriteUrl: string;
}

const TARGET_CARD_SIZE = 96;
const GAP = Spacing.xs * 2;

export function AddPokemonListScreen({ route, navigation }: Props) {
  const { targetLocation, generationId } = route.params;
  const [entries, setEntries] = useState<SpeciesEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  };

  useEffect(() => {
    PokeApi.getGeneration(generationId)
      .then((gen) => {
        const mapped = gen.pokemon_species
          .map((s) => {
            const id = extractIdFromUrl(s.url);
            return { name: s.name, id, spriteUrl: spriteUrlForId(id) };
          })
          .sort((a, b) => a.id - b.id);
        setEntries(mapped);
      })
      .catch(() => setError(Strings.addPokemon.generationError));
  }, [generationId]);

  const names = useMemo(() => entries?.map((e) => e.name) ?? [], [entries]);
  const byName = useMemo(() => {
    const map = new Map<string, SpeciesEntry>();
    entries?.forEach((e) => map.set(e.name, e));
    return map;
  }, [entries]);

  const { columns, cardSize } = computeGridColumns(containerWidth - Spacing.md * 2, TARGET_CARD_SIZE, GAP);

  const handleSelect = (name: string) => {
    navigation.navigate('AddPokemonConfirm', { targetLocation, speciesName: name });
  };

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  if (!entries) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.accent} />
        <Text style={styles.hint}>{Strings.addPokemon.loadingGeneration}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} onLayout={onLayout}>
      {containerWidth > 0 && (
      <SearchAutocomplete
        items={names}
        onSelect={handleSelect}
        maxResults={Infinity}
        showAllWhenEmpty
        numColumns={columns}
        renderItem={(name) => {
          const entry = byName.get(name);
          return (
            <Pressable
              style={({ pressed }) => [styles.card, { width: cardSize }, pressed && styles.cardPressed]}
              onPress={() => handleSelect(name)}
            >
              {entry && (
                <Image source={{ uri: entry.spriteUrl }} style={styles.sprite} />
              )}
              <Text style={styles.cardText} numberOfLines={1}>
                {name}
              </Text>
            </Pressable>
          );
        }}
      />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg },
  hint: { marginTop: Spacing.sm, color: Colors.muted, fontFamily: Fonts.body },
  error: { color: Colors.danger, fontFamily: Fonts.body, padding: Spacing.lg, textAlign: 'center' },
  card: {
    alignItems: 'center',
    padding: Spacing.sm,
    margin: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardPressed: { opacity: 0.7 },
  sprite: { width: 56, height: 56, marginBottom: Spacing.xs },
  cardText: { fontFamily: Fonts.bodySemiBold, fontSize: 12, color: Colors.text, textTransform: 'capitalize' },
});
