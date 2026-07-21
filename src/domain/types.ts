// Domain / player-owned data model. Distinct from raw PokeAPI shapes in src/api/types.ts.

export type StatName = 'hp' | 'attack' | 'defense' | 'specialAttack' | 'specialDefense' | 'speed';

export type StatBlock = Record<StatName, number>;

export interface SpeciesRef {
  id: number;
  name: string;
  pokemonUrl: string;
  speciesUrl: string;
}

export type StatusCondition =
  | 'none'
  | 'paralyzed'
  | 'burned'
  | 'poisoned'
  | 'asleep'
  | 'frozen'
  | 'confused';

export interface EquippedMove {
  name: string;
  url: string;
  currentPP: number;
  maxPP: number;
}

export type TeamSlotLocation = { kind: 'team'; index: number };
export type PcSlotLocation = { kind: 'pc'; boxId: string; index: number };
export type SlotLocation = TeamSlotLocation | PcSlotLocation;

export interface PokemonInstance {
  instanceId: string;
  species: SpeciesRef;
  nickname: string | null;
  level: number;
  currentXp: number;
  baseStats: StatBlock;
  ivs: Partial<StatBlock>;
  evs: Partial<StatBlock>;
  natureMultipliers: Partial<StatBlock>;
  currentHp: number;
  currentEnergy: number;
  types: string[];
  moves: EquippedMove[];
  status: StatusCondition;
  spriteUrl: string | null;
  evolutionChainUrl: string;
  growthRateUrl: string;
  createdAt: number;
  updatedAt: number;
}

export interface PcBox {
  boxId: string;
  name: string;
  capacity: number;
}

export const TEAM_SIZE = 6;
export const DEFAULT_BOX_CAPACITY = 30;

export const DEFAULT_IV = 15;
export const DEFAULT_EV = 0;
export const DEFAULT_NATURE = 1.0;
