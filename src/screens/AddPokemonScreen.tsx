import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddPokemon'>;

const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function AddPokemonScreen({ route, navigation }: Props) {
  const targetLocation = route.params?.targetLocation;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{Strings.addPokemon.pickGeneration}</Text>
      <View style={styles.grid}>
        {GENERATIONS.map((gen) => (
          <Pressable
            key={gen}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={() => navigation.navigate('AddPokemonList', { targetLocation, generationId: gen })}
          >
            <Text style={styles.cardText}>{Strings.addPokemon.generationLabel(gen)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg, padding: Spacing.lg },
  title: {
    fontFamily: Fonts.title,
    fontSize: 11,
    color: Colors.muted,
    letterSpacing: 1.5,
    marginBottom: Spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  card: {
    width: 160,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardPressed: { borderColor: Colors.accent, backgroundColor: Colors.accentDim },
  cardText: { fontFamily: Fonts.title, fontSize: 16, color: Colors.text },
});
