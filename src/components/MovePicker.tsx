import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Check } from 'lucide-react-native';
import { PokeApi } from '../api/pokeClient';
import type { ApiPokemon } from '../api/types';
import type { EquippedMove } from '../domain/types';
import { DEFAULT_MAX_PP } from '../domain/pp';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';

interface LearnableMove {
  name: string;
  url: string;
  levelLearnedAt: number;
}

// The same move can be learned at wildly different levels across games
// (e.g. Ember: level 4 in Scarlet/Violet, level 9 in Red/Blue) — picking
// whichever version_group_details entry happens to come first in the API
// response gave inconsistent levels for the same move across requests.
// Pin to one version group so levels are stable and internally consistent;
// fall back to any level-up entry for older Pokémon not present in it.
const PREFERRED_VERSION_GROUP = 'scarlet-violet';

// Only moves actually learned via level-up are considered — a move whose
// only version_group_details entries are TM/tutor/egg would otherwise slip
// through with levelLearnedAt 0 (that field is 0 for non-level-up methods
// too) and appear as "always available", defeating the level filter.
function extractLearnableMoves(pokemon: ApiPokemon, level: number): LearnableMove[] {
  const moves: LearnableMove[] = [];
  for (const entry of pokemon.moves) {
    const levelUpDetails = entry.version_group_details.filter(
      (d) => d.move_learn_method.name === 'level-up' && d.level_learned_at > 0
    );
    if (levelUpDetails.length === 0) continue;
    const preferred = levelUpDetails.find((d) => d.version_group.name === PREFERRED_VERSION_GROUP);
    const chosen = preferred ?? levelUpDetails[0];
    moves.push({ name: entry.move.name, url: entry.move.url, levelLearnedAt: chosen.level_learned_at });
  }
  return moves.filter((m) => m.levelLearnedAt <= level).sort((a, b) => b.levelLearnedAt - a.levelLearnedAt);
}

interface MovePickerProps {
  pokemonUrl: string;
  level: number;
  equipped: EquippedMove[];
  onChange: (next: EquippedMove[]) => void;
}

export function MovePicker({ pokemonUrl, level, equipped, onChange }: MovePickerProps) {
  const [moves, setMoves] = useState<LearnableMove[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setMoves(null);
    setError(null);
    PokeApi.getPokemonByUrl(pokemonUrl)
      .then((pokemon) => {
        if (!cancelled) setMoves(extractLearnableMoves(pokemon, level));
      })
      .catch(() => {
        if (!cancelled) setError(Strings.movePicker.offlineError);
      });
    return () => {
      cancelled = true;
    };
  }, [pokemonUrl, level]);

  const toggle = (move: LearnableMove) => {
    const isEquipped = equipped.some((m) => m.name === move.name);
    if (isEquipped) {
      onChange(equipped.filter((m) => m.name !== move.name));
    } else if (equipped.length < 4) {
      onChange([...equipped, { name: move.name, url: move.url, currentPP: DEFAULT_MAX_PP, maxPP: DEFAULT_MAX_PP }]);
    }
  };

  if (error) {
    return <Text style={styles.error}>{error}</Text>;
  }

  if (!moves) {
    return <ActivityIndicator color={Colors.accent} style={{ marginVertical: 12 }} />;
  }

  return (
    <View>
      <Text style={styles.hint}>{Strings.movePicker.equippedCount(equipped.length)}</Text>
      <View>
        {moves.map((item) => {
          const isEquipped = equipped.some((m) => m.name === item.name);
          const disabled = !isEquipped && equipped.length >= 4;
          return (
            <Pressable
              key={item.name}
              style={[styles.row, isEquipped && styles.rowSelected, disabled && styles.rowDisabled]}
              onPress={() => toggle(item)}
              disabled={disabled}
            >
              <Text style={[styles.rowText, isEquipped && styles.rowTextSelected]}>
                {item.name.replace(/-/g, ' ')}
              </Text>
              <View style={styles.rowRight}>
                <Text style={styles.rowLevel}>{Strings.movePicker.levelShort(item.levelLearnedAt)}</Text>
                {isEquipped && <Check size={14} color={Colors.accent} strokeWidth={2.5} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 10, fontFamily: Fonts.title, color: Colors.muted, letterSpacing: 1, marginBottom: 6 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    marginBottom: 4,
    backgroundColor: Colors.surface,
  },
  rowSelected: { backgroundColor: Colors.accentDim, borderWidth: 1, borderColor: Colors.accent },
  rowDisabled: { opacity: 0.35 },
  rowText: { textTransform: 'capitalize', color: Colors.text, fontFamily: Fonts.body, fontSize: 13 },
  rowTextSelected: { color: Colors.accentGlow, fontFamily: Fonts.bodySemiBold },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  rowLevel: { color: Colors.muted, fontSize: 11, fontFamily: Fonts.body },
  error: { color: Colors.danger, padding: 12 },
});
