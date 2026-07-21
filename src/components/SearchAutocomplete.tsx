import React, { useMemo, useState } from 'react';
import { View, TextInput, FlatList, Text, Pressable, StyleSheet } from 'react-native';
import { Search } from 'lucide-react-native';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';

interface SearchAutocompleteProps {
  items: string[];
  onSelect: (name: string) => void;
  placeholder?: string;
  renderItem?: (name: string) => React.ReactElement;
  numColumns?: number;
  maxResults?: number;
  showAllWhenEmpty?: boolean;
}

export function SearchAutocomplete({
  items,
  onSelect,
  placeholder,
  renderItem,
  numColumns,
  maxResults = 20,
  showAllWhenEmpty = false,
}: SearchAutocompleteProps) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const base = trimmed ? items.filter((name) => name.toLowerCase().includes(trimmed)) : showAllWhenEmpty ? items : [];
    return maxResults === Infinity ? base : base.slice(0, maxResults);
  }, [query, items, maxResults, showAllWhenEmpty]);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.inputWrap}>
        <Search size={16} color={Colors.faint} strokeWidth={2} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder={placeholder ?? Strings.addPokemon.searchPlaceholder}
          placeholderTextColor={Colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      <FlatList
        data={results}
        key={numColumns ?? 1}
        numColumns={numColumns ?? 1}
        keyExtractor={(item) => item}
        renderItem={({ item }) =>
          renderItem ? (
            renderItem(item)
          ) : (
            <Pressable style={({ pressed }) => [styles.row, pressed && styles.rowPressed]} onPress={() => onSelect(item)}>
              <Text style={styles.rowText}>{item}</Text>
            </Pressable>
          )
        }
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    margin: Spacing.md,
    backgroundColor: Colors.surface,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    color: Colors.text,
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  row: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  rowPressed: { backgroundColor: Colors.surface },
  rowText: { textTransform: 'capitalize', fontSize: 14, color: Colors.text, fontFamily: Fonts.body },
});
