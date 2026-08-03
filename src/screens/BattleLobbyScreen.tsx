import React from 'react';
import { View, Text, Pressable, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
import { Radar } from 'lucide-react-native';
import { useBattleStore, type DiscoveredPeer } from '../store/battleStore';
import { NearbyService } from '../network/nearbyService';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';

export function BattleLobbyScreen() {
  const connectionState = useBattleStore((s) => s.connectionState);
  const discoveredPeers = useBattleStore((s) => s.discoveredPeers);
  const outgoingInvitePeerId = useBattleStore((s) => s.outgoingInvitePeerId);
  const error = useBattleStore((s) => s.error);
  const setOutgoingInvite = useBattleStore((s) => s.setOutgoingInvite);

  const invite = (peer: DiscoveredPeer) => {
    setOutgoingInvite(peer.peerId);
    NearbyService.requestConnection(peer.peerId);
  };

  if (error) {
    return (
      <View style={styles.center}>
        <Radar size={28} color={Colors.faint} strokeWidth={1.5} />
        <Text style={styles.emptyText}>
          {error === 'permissionDenied' ? Strings.battle.permissionDenied : Strings.battle.nearbyUnavailable}
        </Text>
      </View>
    );
  }

  if (connectionState === 'inviting' && outgoingInvitePeerId) {
    const peer = discoveredPeers.find((p) => p.peerId === outgoingInvitePeerId);
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.accent} />
        <Text style={styles.emptyText}>{Strings.battle.inviteSent(peer?.name ?? '')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ActivityIndicator color={Colors.accent} />
        <Text style={styles.headerText}>{Strings.battle.searching}</Text>
      </View>

      <FlatList
        data={discoveredPeers}
        keyExtractor={(peer) => peer.peerId}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.center}>
            <Radar size={28} color={Colors.faint} strokeWidth={1.5} />
            <Text style={styles.emptyText}>{Strings.battle.noPeersYet}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.peerRow}>
            <Text style={styles.peerName}>{item.name}</Text>
            <Pressable style={styles.inviteButton} onPress={() => invite(item)}>
              <Text style={styles.inviteButtonText}>{Strings.battle.invite}</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.md },
  emptyText: { color: Colors.muted, fontFamily: Fonts.body, textAlign: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerText: { color: Colors.muted, fontFamily: Fonts.body, fontSize: 12 },
  listContent: { flexGrow: 1, padding: Spacing.lg },
  peerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.sm,
  },
  peerName: { color: Colors.text, fontFamily: Fonts.bodySemiBold, fontSize: 14 },
  inviteButton: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  inviteButtonText: { color: Colors.white, fontFamily: Fonts.bodySemiBold, fontSize: 12 },
});
