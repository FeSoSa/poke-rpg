import React, { useState } from 'react';
import { View, FlatList, StyleSheet, LayoutChangeEvent } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTeamStore } from '../store/teamStore';
import { PokemonListItem, EmptySlotItem } from '../components/PokemonListItem';
import { Colors, Spacing } from '../theme/theme';
import type { RootStackParamList } from '../navigation/types';

interface TeamScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
}

const COLUMNS = 3;
const ROWS = 2;
// PokemonListItem/EmptySlotItem add Spacing.xs margin on every side plus a
// 1px border, so each card consumes cardSize + CARD_OVERHEAD beyond its
// content size in both axes.
const CARD_OVERHEAD = Spacing.xs * 2 + 2;

export function TeamScreen({ navigation }: TeamScreenProps) {
  const team = useTeamStore((s) => s.team);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });
  };

  const innerWidth = containerSize.width - Spacing.md * 2;
  const innerHeight = containerSize.height - Spacing.md * 2;
  const cardWidth = innerWidth / COLUMNS - CARD_OVERHEAD;
  const cardHeight = innerHeight / ROWS - CARD_OVERHEAD;
  const cardSize = Math.max(0, Math.min(cardWidth, cardHeight));

  return (
    <View style={styles.container} onLayout={onLayout}>
      {containerSize.width > 0 && (
        <FlatList
          data={team}
          keyExtractor={(_, index) => `slot-${index}`}
          numColumns={COLUMNS}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          renderItem={({ item, index }) =>
            item ? (
              <PokemonListItem
                instance={item}
                size={cardSize}
                onPress={() => navigation.navigate('PokemonDetail', { instanceId: item.instanceId })}
              />
            ) : (
              <EmptySlotItem
                size={cardSize}
                onPress={() => navigation.navigate('AddPokemon', { targetLocation: { kind: 'team', index } })}
              />
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  grid: { flexGrow: 1, padding: Spacing.md, justifyContent: 'space-evenly' },
  row: { justifyContent: 'space-evenly' },
});
