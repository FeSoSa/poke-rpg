import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import type { PokemonInstance, PcBox, SlotLocation } from '../domain/types';
import { TEAM_SIZE, DEFAULT_BOX_CAPACITY } from '../domain/types';

type TeamArray = (PokemonInstance | null)[];

interface TeamStoreState {
  team: TeamArray;
  boxes: PcBox[];
  boxMons: Record<string, (PokemonInstance | null)[]>;

  addToTeam(instance: PokemonInstance, index?: number): boolean;
  addToBox(instance: PokemonInstance, boxId?: string, index?: number): boolean;
  moveInstance(from: SlotLocation, to: SlotLocation): void;
  updateInstance(instanceId: string, updater: (instance: PokemonInstance) => PokemonInstance): void;
  removeInstance(location: SlotLocation): void;
  findInstance(instanceId: string): { instance: PokemonInstance; location: SlotLocation } | null;
  createBox(name: string): string;
}

function firstEmptyIndex(slots: (PokemonInstance | null)[]): number {
  return slots.findIndex((s) => s === null);
}

const DEFAULT_BOX_ID = 'box-1';

export const useTeamStore = create<TeamStoreState>()(
  persist(
    (set, get) => ({
      team: Array(TEAM_SIZE).fill(null),
      boxes: [{ boxId: DEFAULT_BOX_ID, name: 'Box 1', capacity: DEFAULT_BOX_CAPACITY }],
      boxMons: { [DEFAULT_BOX_ID]: Array(DEFAULT_BOX_CAPACITY).fill(null) },

      addToTeam(instance, index) {
        const { team } = get();
        const targetIndex = index ?? firstEmptyIndex(team);
        if (targetIndex === -1 || targetIndex >= TEAM_SIZE || team[targetIndex] !== null) return false;
        const nextTeam = [...team];
        nextTeam[targetIndex] = instance;
        set({ team: nextTeam });
        return true;
      },

      addToBox(instance, boxId, index) {
        const { boxes, boxMons } = get();
        const targetBoxId = boxId ?? boxes[0]?.boxId;
        if (!targetBoxId) return false;
        const slots = boxMons[targetBoxId];
        if (!slots) return false;
        const targetIndex = index ?? firstEmptyIndex(slots);
        if (targetIndex === -1 || slots[targetIndex] !== null) return false;
        const nextSlots = [...slots];
        nextSlots[targetIndex] = instance;
        set({ boxMons: { ...boxMons, [targetBoxId]: nextSlots } });
        return true;
      },

      moveInstance(from, to) {
        const state = get();

        const readSlot = (loc: SlotLocation): PokemonInstance | null =>
          loc.kind === 'team' ? state.team[loc.index] : state.boxMons[loc.boxId]?.[loc.index] ?? null;

        const fromInstance = readSlot(from);
        if (!fromInstance) return;
        const toInstance = readSlot(to);

        const nextTeam = [...state.team];
        const nextBoxMons: Record<string, (PokemonInstance | null)[]> = { ...state.boxMons };
        for (const key of Object.keys(nextBoxMons)) {
          nextBoxMons[key] = [...nextBoxMons[key]];
        }

        const writeSlot = (loc: SlotLocation, value: PokemonInstance | null) => {
          if (loc.kind === 'team') {
            nextTeam[loc.index] = value;
          } else {
            nextBoxMons[loc.boxId][loc.index] = value;
          }
        };

        writeSlot(to, fromInstance);
        writeSlot(from, toInstance);

        set({ team: nextTeam, boxMons: nextBoxMons });
      },

      updateInstance(instanceId, updater) {
        const state = get();
        const nextTeam = state.team.map((mon) =>
          mon && mon.instanceId === instanceId ? updater(mon) : mon
        );
        const nextBoxMons: Record<string, (PokemonInstance | null)[]> = {};
        for (const [boxId, slots] of Object.entries(state.boxMons)) {
          nextBoxMons[boxId] = slots.map((mon) =>
            mon && mon.instanceId === instanceId ? updater(mon) : mon
          );
        }
        set({ team: nextTeam, boxMons: nextBoxMons });
      },

      removeInstance(location) {
        const state = get();
        if (location.kind === 'team') {
          const nextTeam = [...state.team];
          nextTeam[location.index] = null;
          set({ team: nextTeam });
        } else {
          const slots = state.boxMons[location.boxId];
          if (!slots) return;
          const nextSlots = [...slots];
          nextSlots[location.index] = null;
          set({ boxMons: { ...state.boxMons, [location.boxId]: nextSlots } });
        }
      },

      findInstance(instanceId) {
        const state = get();
        const teamIndex = state.team.findIndex((m) => m?.instanceId === instanceId);
        if (teamIndex !== -1) {
          return { instance: state.team[teamIndex] as PokemonInstance, location: { kind: 'team', index: teamIndex } };
        }
        for (const [boxId, slots] of Object.entries(state.boxMons)) {
          const index = slots.findIndex((m) => m?.instanceId === instanceId);
          if (index !== -1) {
            return { instance: slots[index] as PokemonInstance, location: { kind: 'pc', boxId, index } };
          }
        }
        return null;
      },

      createBox(name) {
        const boxId = uuidv4();
        set((state) => ({
          boxes: [...state.boxes, { boxId, name, capacity: DEFAULT_BOX_CAPACITY }],
          boxMons: { ...state.boxMons, [boxId]: Array(DEFAULT_BOX_CAPACITY).fill(null) },
        }));
        return boxId;
      },
    }),
    {
      name: 'poke-rpg-team-store',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      migrate: (persistedState) => persistedState as TeamStoreState,
    }
  )
);
