import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ALL_TYPE_NAMES, TYPE_COLORS } from './typeColors';
import { Colors, Fonts, Radius } from '../theme/theme';

interface TypeMultiSelectProps {
  selected: string[];
  onChange: (next: string[]) => void;
  maxSelected?: number;
}

export function TypeMultiSelect({ selected, onChange, maxSelected = 2 }: TypeMultiSelectProps) {
  const toggle = (type: string) => {
    if (selected.includes(type)) {
      onChange(selected.filter((t) => t !== type));
    } else if (selected.length < maxSelected) {
      onChange([...selected, type]);
    }
  };

  return (
    <View style={styles.grid}>
      {ALL_TYPE_NAMES.map((type) => {
        const isSelected = selected.includes(type);
        const disabled = !isSelected && selected.length >= maxSelected;
        return (
          <Pressable
            key={type}
            onPress={() => toggle(type)}
            disabled={disabled}
            style={[
              styles.chip,
              { backgroundColor: isSelected ? TYPE_COLORS[type] : Colors.surface },
              disabled && styles.disabled,
            ]}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
              {type.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
    margin: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: { fontSize: 11, fontFamily: Fonts.bodySemiBold, color: Colors.muted },
  chipTextSelected: { color: Colors.white },
  disabled: { opacity: 0.35 },
});
