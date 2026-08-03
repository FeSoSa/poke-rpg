import React, { useEffect, useRef } from 'react';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useBattleStore } from '../store/battleStore';
import { useNearbyBattle } from '../network/useNearbyBattle';
import { BattleLobbyScreen } from './BattleLobbyScreen';
import { BattleScreen } from './BattleScreen';
import type { RootStackParamList } from '../navigation/types';

interface CombatSectionProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
}

export function CombatSection({ navigation }: CombatSectionProps) {
  const actions = useNearbyBattle();
  const connectionState = useBattleStore((s) => s.connectionState);
  const incomingInvite = useBattleStore((s) => s.incomingInvite);
  const lastNavigatedInviteRef = useRef<string | null>(null);

  useEffect(() => {
    if (incomingInvite && lastNavigatedInviteRef.current !== incomingInvite.peerId) {
      lastNavigatedInviteRef.current = incomingInvite.peerId;
      navigation.navigate('BattleInvite', { peerId: incomingInvite.peerId, peerName: incomingInvite.name });
    }
    if (!incomingInvite) {
      lastNavigatedInviteRef.current = null;
    }
  }, [incomingInvite, navigation]);

  return connectionState === 'connected' ? <BattleScreen actions={actions} /> : <BattleLobbyScreen />;
}
