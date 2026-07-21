import { enqueueRequest } from './requestQueue';
import { getCacheEntry, setCacheEntry, isFresh, TTL_STATIC, TTL_NEVER } from '../storage/sqliteCache';
import type {
  ApiPokemon,
  ApiPokemonSpecies,
  ApiEvolutionChain,
  ApiType,
  ApiMove,
  ApiGrowthRate,
  ApiResourceList,
  ApiGeneration,
} from './types';

const BASE_URL = 'https://pokeapi.co/api/v2';

export class PokeApiUnavailableError extends Error {
  constructor(url: string, cause: unknown) {
    super(`PokeAPI unavailable and no cache for ${url}`);
    this.name = 'PokeApiUnavailableError';
    this.cause = cause;
  }
}

// Cache-first fetch: fresh cache hit returns immediately; on miss/stale it
// fetches over the throttled queue and stores the result. If the network
// call fails, it falls back to a stale cache entry if one exists (keeps the
// app usable offline even past a TTL), only throwing when there is no cache
// at all.
async function cachedGet<T>(url: string, ttlMs: number): Promise<T> {
  const existing = await getCacheEntry(url);
  if (existing && isFresh(existing)) {
    return JSON.parse(existing.body) as T;
  }

  try {
    const data = await enqueueRequest<T>(url);
    await setCacheEntry(url, data, ttlMs);
    return data;
  } catch (error) {
    if (existing) {
      return JSON.parse(existing.body) as T;
    }
    throw new PokeApiUnavailableError(url, error);
  }
}

export function resolveUrl(pathOrUrl: string): string {
  return pathOrUrl.startsWith('http') ? pathOrUrl : `${BASE_URL}${pathOrUrl}`;
}

export const PokeApi = {
  getPokemon(idOrName: string | number): Promise<ApiPokemon> {
    return cachedGet<ApiPokemon>(`${BASE_URL}/pokemon/${idOrName}`, TTL_STATIC);
  },
  getPokemonByUrl(url: string): Promise<ApiPokemon> {
    return cachedGet<ApiPokemon>(url, TTL_STATIC);
  },
  getSpecies(idOrName: string | number): Promise<ApiPokemonSpecies> {
    return cachedGet<ApiPokemonSpecies>(`${BASE_URL}/pokemon-species/${idOrName}`, TTL_STATIC);
  },
  getSpeciesByUrl(url: string): Promise<ApiPokemonSpecies> {
    return cachedGet<ApiPokemonSpecies>(url, TTL_STATIC);
  },
  getEvolutionChainByUrl(url: string): Promise<ApiEvolutionChain> {
    return cachedGet<ApiEvolutionChain>(url, TTL_STATIC);
  },
  getType(idOrName: string | number): Promise<ApiType> {
    return cachedGet<ApiType>(`${BASE_URL}/type/${idOrName}`, TTL_NEVER);
  },
  getMoveByUrl(url: string): Promise<ApiMove> {
    return cachedGet<ApiMove>(url, TTL_STATIC);
  },
  getGrowthRateByUrl(url: string): Promise<ApiGrowthRate> {
    return cachedGet<ApiGrowthRate>(url, TTL_NEVER);
  },
  getPokemonIndex(): Promise<ApiResourceList> {
    return cachedGet<ApiResourceList>(`${BASE_URL}/pokemon-species?limit=2000`, TTL_STATIC);
  },
  getGeneration(idOrName: string | number): Promise<ApiGeneration> {
    return cachedGet<ApiGeneration>(`${BASE_URL}/generation/${idOrName}`, TTL_STATIC);
  },
};

const ALL_TYPE_NAMES = [
  'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost',
  'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon',
  'dark', 'fairy',
];

// Warms the SQLite cache with the full type chart so the damage calculator
// works offline even for matchups never manually triggered. Safe to call
// repeatedly — each type has an effectively infinite TTL, so once warmed
// this is a series of cache hits.
export async function prewarmTypeChart(): Promise<void> {
  for (const typeName of ALL_TYPE_NAMES) {
    try {
      await PokeApi.getType(typeName);
    } catch {
      // Offline on first launch: skip silently, chart fills in opportunistically later.
      return;
    }
  }
}
