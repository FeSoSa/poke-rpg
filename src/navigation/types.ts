import type { SlotLocation, EquippedMove } from '../domain/types';

export type RootStackParamList = {
  MainTabs: undefined;
  PokemonDetail: { instanceId: string };
  AddPokemon: { targetLocation?: SlotLocation } | undefined;
  AddPokemonList: { targetLocation?: SlotLocation; generationId: number };
  AddPokemonConfirm: { targetLocation?: SlotLocation; speciesName: string };
  CalcTypeSelect: { attackerId: string; move: EquippedMove };
};

export type MainTabId = 'Team' | 'PC' | 'Calculator';
