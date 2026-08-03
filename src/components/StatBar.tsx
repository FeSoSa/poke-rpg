import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';

interface StatBarProps {
  label: string;
  current: number;
  max: number;
  color: string;
  onChange: (next: number) => void;
  readOnly?: boolean;
}

export function StatBar({ label, current, max, color, onChange, readOnly = false }: StatBarProps) {
  const [draft, setDraft] = useState(String(current));

  React.useEffect(() => {
    setDraft(String(current));
  }, [current]);

  const clamp = (value: number) => Math.max(0, Math.min(max, value));

  const commitDraft = () => {
    const parsed = parseInt(draft, 10);
    if (!Number.isNaN(parsed)) {
      onChange(clamp(parsed));
    } else {
      setDraft(String(current));
    }
  };

  const pct = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>
          <Text style={{ color }}>{current}</Text>
          <Text style={styles.maxVal}> / {max}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
      {!readOnly && (
        <View style={styles.controlsRow}>
          <Pressable style={styles.button} onPress={() => onChange(clamp(current - 5))}>
            <Text style={styles.buttonText}>−5</Text>
          </Pressable>
          <Pressable style={styles.iconButton} onPress={() => onChange(clamp(current - 1))}>
            <Minus size={16} color={Colors.muted} strokeWidth={2.5} />
          </Pressable>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            onBlur={commitDraft}
            onSubmitEditing={commitDraft}
            keyboardType="number-pad"
          />
          <Pressable style={styles.iconButton} onPress={() => onChange(clamp(current + 1))}>
            <Plus size={16} color={color} strokeWidth={2.5} />
          </Pressable>
          <Pressable style={[styles.button, { borderColor: color }]} onPress={() => onChange(clamp(current + 5))}>
            <Text style={[styles.buttonText, { color }]}>+5</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: Spacing.sm },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 },
  label: { fontFamily: Fonts.title, fontSize: 11, color: Colors.muted, letterSpacing: 1.5 },
  value: { fontFamily: Fonts.title, fontSize: 16, color: Colors.text },
  maxVal: { fontFamily: Fonts.body, fontSize: 12, color: Colors.muted },
  track: { height: 10, borderRadius: Radius.sm, backgroundColor: Colors.surface, overflow: 'hidden' },
  fill: { height: '100%' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buttonText: { fontFamily: Fonts.bodySemiBold, color: Colors.muted, fontSize: 13 },
  iconButton: {
    padding: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    textAlign: 'center',
    paddingVertical: 6,
    color: Colors.text,
    fontFamily: Fonts.title,
    backgroundColor: Colors.surface,
  },
});
