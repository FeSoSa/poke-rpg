import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Swords } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useBattleStore } from '../store/battleStore';
import { NearbyService } from '../network/nearbyService';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'BattleInvite'>;

export function BattleInviteScreen({ route, navigation }: Props) {
  const { peerId, peerName } = route.params;
  const setIncomingInvite = useBattleStore((s) => s.setIncomingInvite);

  const accept = async () => {
    await NearbyService.acceptConnection(peerId);
    navigation.goBack();
  };

  const reject = async () => {
    await NearbyService.rejectConnection(peerId);
    setIncomingInvite(null);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <Swords size={40} color={Colors.accent} strokeWidth={1.5} />
      <Text style={styles.title}>{Strings.battle.incomingInviteTitle(peerName)}</Text>
      <View style={styles.buttonRow}>
        <Pressable style={[styles.button, styles.rejectButton]} onPress={reject}>
          <Text style={styles.rejectButtonText}>{Strings.battle.reject}</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.acceptButton]} onPress={accept}>
          <Text style={styles.acceptButtonText}>{Strings.battle.accept}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.lg, backgroundColor: Colors.bg },
  title: { color: Colors.text, fontFamily: Fonts.title, fontSize: 18, textAlign: 'center' },
  buttonRow: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
  button: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, borderRadius: Radius.md },
  acceptButton: { backgroundColor: Colors.accent },
  acceptButtonText: { color: Colors.white, fontFamily: Fonts.title, fontSize: 14 },
  rejectButton: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  rejectButtonText: { color: Colors.muted, fontFamily: Fonts.bodySemiBold, fontSize: 14 },
});
