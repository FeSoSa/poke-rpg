// Trimmed subsets of PokeAPI response shapes — only the fields this app uses.

export interface NamedApiResource {
  name: string;
  url: string;
}

export interface ApiStatEntry {
  base_stat: number;
  stat: NamedApiResource;
}

export interface ApiPokemonTypeEntry {
  slot: number;
  type: NamedApiResource;
}

export interface ApiMoveVersionGroupDetail {
  level_learned_at: number;
  move_learn_method: NamedApiResource;
  version_group: NamedApiResource;
}

export interface ApiPokemonMoveEntry {
  move: NamedApiResource;
  version_group_details: ApiMoveVersionGroupDetail[];
}

export interface ApiSprites {
  front_default: string | null;
  other?: {
    'official-artwork'?: { front_default: string | null };
  };
}

export interface ApiPokemon {
  id: number;
  name: string;
  base_experience: number | null;
  height: number;
  weight: number;
  sprites: ApiSprites;
  stats: ApiStatEntry[];
  types: ApiPokemonTypeEntry[];
  moves: ApiPokemonMoveEntry[];
  species: NamedApiResource;
}

export interface ApiFlavorTextEntry {
  flavor_text: string;
  language: NamedApiResource;
}

export interface ApiPokemonVariety {
  is_default: boolean;
  pokemon: NamedApiResource;
}

export interface ApiPokemonSpecies {
  id: number;
  name: string;
  evolution_chain: { url: string };
  evolves_from_species: NamedApiResource | null;
  growth_rate: NamedApiResource;
  flavor_text_entries: ApiFlavorTextEntry[];
  varieties: ApiPokemonVariety[];
}

export interface ApiEvolutionDetail {
  trigger: NamedApiResource | null;
  item: NamedApiResource | null;
  min_level: number | null;
  min_happiness: number | null;
}

export interface ApiChainLink {
  species: NamedApiResource;
  evolution_details: ApiEvolutionDetail[];
  evolves_to: ApiChainLink[];
}

export interface ApiEvolutionChain {
  id: number;
  chain: ApiChainLink;
}

export interface ApiTypeDamageRelations {
  double_damage_to: NamedApiResource[];
  half_damage_to: NamedApiResource[];
  no_damage_to: NamedApiResource[];
  double_damage_from: NamedApiResource[];
  half_damage_from: NamedApiResource[];
  no_damage_from: NamedApiResource[];
}

export interface ApiType {
  id: number;
  name: string;
  damage_relations: ApiTypeDamageRelations;
}

export interface ApiMoveStatChange {
  change: number; // positive = buff, negative = debuff
  stat: NamedApiResource; // .name: 'attack' | 'defense' | 'special-attack' | 'special-defense' | 'speed' | ...
}

export interface ApiMoveMeta {
  ailment: NamedApiResource; // .name: 'none' | 'paralysis' | 'burn' | 'poison' | 'sleep' | 'freeze' | 'confusion' | 'flinch' | ...
  ailment_chance: number; // 0..100, 0 means "always" for moves whose whole purpose is the ailment
  drain: number; // % of damage dealt returned as HP to the attacker; negative = recoil
  healing: number; // % of attacker's max HP restored directly
  flinch_chance: number; // 0..100
  stat_chance: number; // 0..100, 0 means "always" for moves whose whole purpose is the stat change
  category: NamedApiResource;
}

export interface ApiMove {
  id: number;
  name: string;
  power: number | null;
  pp: number | null;
  accuracy: number | null;
  priority: number;
  damage_class: NamedApiResource; // 'physical' | 'special' | 'status'
  type: NamedApiResource;
  meta: ApiMoveMeta | null;
  stat_changes: ApiMoveStatChange[];
  target: NamedApiResource; // .name: 'user' | 'selected-pokemon' | ...
}

export interface ApiGrowthRateLevel {
  level: number;
  experience: number;
}

export interface ApiGrowthRate {
  id: number;
  name: string;
  formula: string;
  levels: ApiGrowthRateLevel[];
}

export interface ApiResourceListItem {
  name: string;
  url: string;
}

export interface ApiResourceList {
  count: number;
  results: ApiResourceListItem[];
}

export interface ApiGeneration {
  id: number;
  name: string;
  pokemon_species: NamedApiResource[];
}
