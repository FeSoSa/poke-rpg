import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Sidebar } from './Sidebar';
import { TeamScreen } from '../screens/TeamScreen';
import { PCBoxScreen } from '../screens/PCBoxScreen';
import { DamageCalculatorScreen } from '../screens/DamageCalculatorScreen';
import { CombatSection } from '../screens/CombatSection';
import { Colors } from '../theme/theme';
import type { RootStackParamList, MainTabId } from './types';

type Props = NativeStackScreenProps<RootStackParamList, 'MainTabs'>;

export function MainLayout({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<MainTabId>('Team');

  const screen = {
    Team: <TeamScreen navigation={navigation} />,
    PC: <PCBoxScreen navigation={navigation} />,
    Calculator: <DamageCalculatorScreen navigation={navigation} />,
    Combat: <CombatSection navigation={navigation} />,
  }[activeTab];

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 8),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingLeft: insets.left,
          paddingRight: Math.max(insets.right, 8),
        },
      ]}
    >
      <Sidebar activeTab={activeTab} onSelect={setActiveTab} />
      <View style={styles.content}>{screen}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Colors.bg,
  },
  content: {
    flex: 1,
  },
});
