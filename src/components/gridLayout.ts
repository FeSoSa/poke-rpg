// Computes a responsive column count + exact per-card width for a FlatList
// grid, given the available container width and a target (not exact) card
// size: pick columns by dividing available width by target size, then
// stretch cards evenly to fill the remainder exactly (avoids dead space).
export function computeGridColumns(
  containerWidth: number,
  targetCardSize: number,
  gap: number
): { columns: number; cardSize: number } {
  const columns = Math.max(1, Math.floor(containerWidth / (targetCardSize + gap)));
  const cardSize = Math.floor(containerWidth / columns) - gap;
  return { columns, cardSize };
}
