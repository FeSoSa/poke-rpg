import { v4 as uuidv4 } from 'uuid';
import { PokeApi } from '../api/pokeClient';
import type { ApiPokemon, ApiPokemonSpecies, ApiChainLink, ApiEvolutionDetail, NamedApiResource } from '../api/types';
import type { PokemonInstance, StatBlock } from './types';
import { DEFAULT_IV, DEFAULT_EV, DEFAULT_NATURE } from './types';
import { calcHp, calcOtherStat } from './stats';
import { calcMaxEnergy } from './energy';
import { Strings } from '../i18n/strings';

const STAT_NAME_MAP: Record<string, keyof StatBlock> = {
  hp: 'hp',
  attack: 'attack',
  defense: 'defense',
  'special-attack': 'specialAttack',
  'special-defense': 'specialDefense',
  speed: 'speed',
};

export function extractBaseStats(apiPokemon: ApiPokemon): StatBlock {
  const result = {} as StatBlock;
  for (const entry of apiPokemon.stats) {
    const key = STAT_NAME_MAP[entry.stat.name];
    if (key) result[key] = entry.base_stat;
  }
  return result;
}

export interface PokemonBundle {
  pokemon: ApiPokemon;
  species: ApiPokemonSpecies;
}

export async function fetchFullPokemonBundle(idOrName: string | number): Promise<PokemonBundle> {
  const pokemon = await PokeApi.getPokemon(idOrName);
  const species = await PokeApi.getSpeciesByUrl(pokemon.species.url);
  // Evolution chain and growth rate are cached alongside but fetched lazily
  // by screens that need them (detail/evolution UI), avoiding upfront cost
  // for pokemon the player never opens.
  return { pokemon, species };
}

export function createInstanceFromApiBundle(
  bundle: PokemonBundle,
  opts: { level?: number; nickname?: string | null } = {}
): PokemonInstance {
  const { pokemon, species } = bundle;
  const level = opts.level ?? 5;
  const baseStats = extractBaseStats(pokemon);
  const maxHp = calcHp({ base: baseStats.hp, level, iv: DEFAULT_IV, ev: DEFAULT_EV });
  const maxEnergy = calcMaxEnergy(level);
  const now = Date.now();

  const spriteUrl =
    pokemon.sprites.other?.['official-artwork']?.front_default ?? pokemon.sprites.front_default;

  return {
    instanceId: uuidv4(),
    species: {
      id: pokemon.id,
      name: pokemon.name,
      pokemonUrl: `https://pokeapi.co/api/v2/pokemon/${pokemon.id}`,
      speciesUrl: pokemon.species.url,
    },
    nickname: opts.nickname ?? null,
    level,
    currentXp: 0,
    baseStats,
    ivs: {},
    evs: {},
    natureMultipliers: {},
    currentHp: maxHp,
    currentEnergy: maxEnergy,
    types: pokemon.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    moves: [],
    status: 'none',
    spriteUrl,
    evolutionChainUrl: species.evolution_chain.url,
    growthRateUrl: species.growth_rate.url,
    megaForm: null,
    createdAt: now,
    updatedAt: now,
  };
}

// Finds every direct next-evolution option for the instance's current
// species within its chain (there can be more than one, e.g. Eevee). A
// level-up trigger is gated by min_level (the app tracks level, so it can
// validate that requirement); every other trigger (item, trade, happiness,
// etc.) is shown unconditionally, since the app tracks no held-item,
// trade, or friendship state to check those requirements against — the
// player/GM decides by hand whether the evolution makes sense.
export function findEvolutionOptions(
  chainRoot: ApiChainLink,
  currentSpeciesName: string,
  currentLevel: number
): ApiChainLink[] {
  function findCandidates(node: ApiChainLink): ApiChainLink[] {
    if (node.species.name === currentSpeciesName) {
      return node.evolves_to;
    }
    for (const child of node.evolves_to) {
      const found = findCandidates(child);
      if (found.length > 0) return found;
    }
    return [];
  }

  const candidates = findCandidates(chainRoot);
  return candidates.filter((child) =>
    child.evolution_details.some((detail) => {
      if (detail.trigger?.name !== 'level-up') return true;
      if (detail.min_level !== null && currentLevel < detail.min_level) return false;
      return true;
    })
  );
}

// Applies an evolution: refetches the new species' pokemon data and
// updates stats/types/sprite in place, clamping current HP/Energy into the
// new max ranges (never restoring to full, to keep in-session damage state).
export async function applyEvolution(
  instance: PokemonInstance,
  newSpeciesName: string
): Promise<PokemonInstance> {
  const pokemon = await PokeApi.getPokemon(newSpeciesName);
  const species = await PokeApi.getSpeciesByUrl(pokemon.species.url);
  const baseStats = extractBaseStats(pokemon);
  const maxHp = calcHp({
    base: baseStats.hp,
    level: instance.level,
    iv: instance.ivs.hp ?? DEFAULT_IV,
    ev: instance.evs.hp ?? DEFAULT_EV,
  });
  const maxEnergy = calcMaxEnergy(instance.level);
  const spriteUrl =
    pokemon.sprites.other?.['official-artwork']?.front_default ?? pokemon.sprites.front_default;

  return {
    ...instance,
    species: {
      id: pokemon.id,
      name: pokemon.name,
      pokemonUrl: `https://pokeapi.co/api/v2/pokemon/${pokemon.id}`,
      speciesUrl: pokemon.species.url,
    },
    baseStats,
    types: pokemon.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    spriteUrl,
    evolutionChainUrl: species.evolution_chain.url,
    growthRateUrl: species.growth_rate.url,
    currentHp: Math.min(instance.currentHp, maxHp),
    currentEnergy: Math.min(instance.currentEnergy, maxEnergy),
    updatedAt: Date.now(),
  };
}

// Reads a species' varieties for mega forms. PokeAPI variety pokemon names
// follow "{species}-mega", "{species}-mega-x", "{species}-mega-y" —
// filtering on "-mega" catches all three shapes. Returns 0 (most species),
// 1 (e.g. venusaur-mega), or 2 (charizard, mewtwo) results.
export function findMegaVarieties(species: ApiPokemonSpecies): NamedApiResource[] {
  return species.varieties.map((v) => v.pokemon).filter((p) => p.name.includes('-mega'));
}

// Transforms an instance into a mega form: fetches the mega slug's pokemon
// data and overwrites baseStats/types/spriteUrl in place, same as
// applyEvolution — but unlike applyEvolution, species/evolutionChainUrl/
// growthRateUrl are left untouched, since mega forms share the base
// species' identity, moves, and evolution chain. Pre-mega values are
// snapshotted into megaForm so revertMegaEvolution can restore them exactly
// without a refetch.
export async function applyMegaEvolution(
  instance: PokemonInstance,
  megaSlug: string
): Promise<PokemonInstance> {
  const pokemon = await PokeApi.getPokemon(megaSlug);
  const baseStats = extractBaseStats(pokemon);
  const maxHp = calcHp({
    base: baseStats.hp,
    level: instance.level,
    iv: instance.ivs.hp ?? DEFAULT_IV,
    ev: instance.evs.hp ?? DEFAULT_EV,
  });
  const maxEnergy = calcMaxEnergy(instance.level);
  const spriteUrl =
    pokemon.sprites.other?.['official-artwork']?.front_default ?? pokemon.sprites.front_default;
  const types = pokemon.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name);

  return {
    ...instance,
    baseStats,
    types,
    spriteUrl,
    megaForm: {
      slug: megaSlug,
      preMegaBaseStats: instance.baseStats,
      preMegaTypes: instance.types,
      preMegaSpriteUrl: instance.spriteUrl,
    },
    currentHp: Math.min(instance.currentHp, maxHp),
    currentEnergy: Math.min(instance.currentEnergy, maxEnergy),
    updatedAt: Date.now(),
  };
}

// Restores the pre-mega baseStats/types/sprite from the snapshot taken at
// transform time. No network call needed. currentHp/currentEnergy are
// clamped down to the base-form max, mirroring applyMegaEvolution.
export function revertMegaEvolution(instance: PokemonInstance): PokemonInstance {
  if (!instance.megaForm) return instance;
  const { preMegaBaseStats, preMegaTypes, preMegaSpriteUrl } = instance.megaForm;
  const maxHp = calcHp({
    base: preMegaBaseStats.hp,
    level: instance.level,
    iv: instance.ivs.hp ?? DEFAULT_IV,
    ev: instance.evs.hp ?? DEFAULT_EV,
  });
  const maxEnergy = calcMaxEnergy(instance.level);

  return {
    ...instance,
    baseStats: preMegaBaseStats,
    types: preMegaTypes,
    spriteUrl: preMegaSpriteUrl,
    megaForm: null,
    currentHp: Math.min(instance.currentHp, maxHp),
    currentEnergy: Math.min(instance.currentEnergy, maxEnergy),
    updatedAt: Date.now(),
  };
}

// Summarizes an evolution's requirement for display only (e.g. "Nv. 16",
// "Item: water-stone", "Troca") — the app cannot validate item possession,
// trade, or happiness, so this is informational, not a gate.
export function describeEvolutionRequirement(details: ApiEvolutionDetail[]): string {
  const detail = details[0];
  if (!detail) return '';
  if (detail.trigger?.name === 'level-up' && detail.min_level !== null) {
    return Strings.detail.evolveRequirementLevel(detail.min_level);
  }
  if (detail.trigger?.name === 'trade') return Strings.detail.evolveRequirementTrade;
  if (detail.item) return Strings.detail.evolveRequirementItem(detail.item.name);
  if (detail.min_happiness !== null) return Strings.detail.evolveRequirementHappiness;
  return Strings.detail.evolveRequirementOther;
}

export function deriveNatureMultiplier(): number {
  return DEFAULT_NATURE;
}

export { calcOtherStat };
