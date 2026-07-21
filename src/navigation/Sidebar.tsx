import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Users, Archive, Swords } from 'lucide-react-native';
import { Colors, Fonts, SIDEBAR_WIDTH } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { MainTabId } from './types';

interface TabConfig {
  id: MainTabId;
  icon: typeof Users;
  label: string;
}

const TABS: TabConfig[] = [
  { id: 'Team', icon: Users, label: Strings.sidebar.team },
  { id: 'PC', icon: Archive, label: Strings.sidebar.pc },
  { id: 'Calculator', icon: Swords, label: Strings.sidebar.calc },
];

interface SidebarProps {
  activeTab: MainTabId;
  onSelect: (tab: MainTabId) => void;
}

export function Sidebar({ activeTab, onSelect }: SidebarProps) {
  return (
    <View style={styles.sidebar}>
      <View style={styles.tabs}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <Pressable
              key={tab.id}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => onSelect(tab.id)}
            >
              <Icon size={20} color={isActive ? Colors.accent : Colors.muted} strokeWidth={2} />
              <Text style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    alignItems: 'center',
  },
  tabs: {
    flex: 1,
    width: '100%',
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  tabActive: {
    borderLeftColor: Colors.accent,
    backgroundColor: Colors.accentDim,
  },
  label: {
    fontFamily: Fonts.body,
    fontSize: 9,
    color: Colors.muted,
    marginTop: 4,
    letterSpacing: 0.5,
  },
  labelActive: {
    color: Colors.accent,
  },
});
