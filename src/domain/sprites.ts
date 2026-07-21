// Constructs sprite URLs directly from a species/pokemon numeric id instead
// of fetching full ApiPokemon per entry — avoids N+1 requests when rendering
// a full generation's grid (a /generation/{id} response only carries
// species name+url, not sprites).
export function extractIdFromUrl(url: string): number {
  const match = url.match(/\/(\d+)\/?$/);
  return match ? parseInt(match[1], 10) : 0;
}

export function spriteUrlForId(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}
