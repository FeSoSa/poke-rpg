import React, { useState } from 'react';
import { View, FlatList, Text, Pressable, StyleSheet, LayoutChangeEvent } from 'react-native';
import { Plus } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTeamStore } from '../store/teamStore';
import { PokemonListItem, EmptySlotItem } from '../components/PokemonListItem';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from '../navigation/types';

interface PCBoxScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
}

const COLUMNS = 6;
// PokemonListItem/EmptySlotItem add Spacing.xs margin on every side plus a
// 1px border, so each card consumes cardSize + CARD_OVERHEAD beyond its
// content width — must be subtracted per-column or the last column clips.
const CARD_OVERHEAD = Spacing.xs * 2 + 2;

export function PCBoxScreen({ navigation }: PCBoxScreenProps) {
  const boxes = useTeamStore((s) => s.boxes);
  const boxMons = useTeamStore((s) => s.boxMons);
  const createBox = useTeamStore((s) => s.createBox);
  const [activeBoxId, setActiveBoxId] = useState(boxes[0]?.boxId);
  const [gridWidth, setGridWidth] = useState(0);

  const onGridLayout = (e: LayoutChangeEvent) => {
    setGridWidth(e.nativeEvent.layout.width);
  };

  const slots = activeBoxId ? boxMons[activeBoxId] ?? [] : [];
  const gridInnerWidth = gridWidth - Spacing.md * 2;
  const cardSize = Math.max(0, gridInnerWidth / COLUMNS - CARD_OVERHEAD);

  return (
    <View style={styles.container}>
      <View style={styles.tabsRow}>
        <FlatList
          horizontal
          data={boxes}
          keyExtractor={(b) => b.boxId}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.boxTab, item.boxId === activeBoxId && styles.boxTabActive]}
              onPress={() => setActiveBoxId(item.boxId)}
            >
              <Text style={item.boxId === activeBoxId ? styles.boxTabTextActive : styles.boxTabText}>
                {item.name}
              </Text>
            </Pressable>
          )}
          ListFooterComponent={
            <Pressable
              style={styles.addBoxButton}
              onPress={() => {
                const id = createBox(Strings.pcBox.boxName(boxes.length + 1));
                setActiveBoxId(id);
              }}
            >
              <Plus size={14} color={Colors.accent} strokeWidth={2.5} />
              <Text style={styles.addBoxText}>{Strings.pcBox.addBox}</Text>
            </Pressable>
          }
        />
      </View>
      <View style={styles.gridContainer} onLayout={onGridLayout}>
        {gridWidth > 0 && (
          <FlatList
            data={slots}
            keyExtractor={(_, index) => `pc-slot-${index}`}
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
                  onPress={() =>
                    activeBoxId &&
                    navigation.navigate('AddPokemon', {
                      targetLocation: { kind: 'pc', boxId: activeBoxId, index },
                    })
                  }
                />
              )
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  tabsRow: { paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabsContent: { paddingHorizontal: Spacing.md, alignItems: 'center' },
  boxTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: Spacing.xs,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  boxTabActive: { backgroundColor: Colors.accentDim, borderColor: Colors.accent },
  boxTabText: { color: Colors.muted, fontFamily: Fonts.bodySemiBold, fontSize: 12 },
  boxTabTextActive: { color: Colors.accent, fontFamily: Fonts.bodySemiBold, fontSize: 12 },
  addBoxButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: Spacing.xs,
  },
  addBoxText: { color: Colors.accent, fontFamily: Fonts.bodySemiBold, fontSize: 12, marginLeft: 4 },
  gridContainer: { flex: 1 },
  grid: { padding: Spacing.md },
  row: { justifyContent: 'flex-start' },
});
