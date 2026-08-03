import React from 'react';
import { Modal, View, Text, Pressable, Image, StyleSheet } from 'react-native';
import { Gem } from 'lucide-react-native';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';

export interface MegaFormOption {
  slug: string;
  label: string;
  spriteUrl: string | null;
}

interface MegaFormPickerModalProps {
  visible: boolean;
  options: MegaFormOption[];
  onSelect: (slug: string) => void;
  onCancel: () => void;
}

export function MegaFormPickerModal({ visible, options, onSelect, onCancel }: MegaFormPickerModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{Strings.detail.megaPickTitle}</Text>
          {options.map((opt) => (
            <Pressable key={opt.slug} style={styles.option} onPress={() => onSelect(opt.slug)}>
              {opt.spriteUrl && <Image source={{ uri: opt.spriteUrl }} style={styles.optionSprite} />}
              <Gem size={14} color={Colors.gold} strokeWidth={2} />
              <Text style={styles.optionText}>{opt.label}</Text>
            </Pressable>
          ))}
          <Pressable style={styles.cancelButton} onPress={onCancel}>
            <Text style={styles.cancelText}>{Strings.common.cancel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    minWidth: 280,
  },
  title: {
    fontFamily: Fonts.title,
    fontSize: 13,
    color: Colors.muted,
    letterSpacing: 1,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(212,168,78,0.1)',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  optionSprite: { width: 32, height: 32 },
  optionText: { flex: 1, fontFamily: Fonts.bodySemiBold, color: Colors.gold, fontSize: 13, textTransform: 'capitalize' },
  cancelButton: { alignItems: 'center', paddingVertical: 10, marginTop: Spacing.xs },
  cancelText: { fontFamily: Fonts.body, color: Colors.muted, fontSize: 12 },
});
