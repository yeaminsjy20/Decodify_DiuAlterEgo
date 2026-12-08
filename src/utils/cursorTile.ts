/**
 * Pure Phaser-free math & placement rules for cursor-reactive floating tiles.
 */

/**
 * Compute vertical hover lift (negative Y offset in pixels) for a tile near
 * the mouse cursor using a smooth quadratic magnetic curve.
 */
export function computeTileHoverLift(
  tileX: number,
  tileY: number,
  cursorX: number,
  cursorY: number,
  radiusPx = 140,
  maxLiftPx = 16,
): number {
  if (radiusPx <= 0 || maxLiftPx <= 0) return 0;
  const dist = Math.hypot(tileX - cursorX, tileY - cursorY);
  if (dist >= radiusPx) return 0;
  const t = 1 - dist / radiusPx;
  return -maxLiftPx * t * t;
}

/**
 * Compute hover scale multiplier (`1.0` -> `1.0 + maxExtraScale`) for a tile
 * near the mouse cursor.
 */
export function computeTileHoverScale(
  tileX: number,
  tileY: number,
  cursorX: number,
  cursorY: number,
  radiusPx = 140,
  maxExtraScale = 0.2,
): number {
  if (radiusPx <= 0 || maxExtraScale <= 0) return 1;
  const dist = Math.hypot(tileX - cursorX, tileY - cursorY);
  if (dist >= radiusPx) return 1;
  const t = 1 - dist / radiusPx;
  return 1 + maxExtraScale * t * t;
}

/**
 * Pure check deciding whether a cursor-conjured Floating Melody Tile can be
 * placed at `(col, row)` without overlapping map terrain or trapping the player.
 */
export function canPlaceCursorTile(params: {
  col: number;
  row: number;
  widthTiles: number;
  heightTiles: number;
  hasTerrainAt: (col: number, row: number) => boolean;
  playerTileX: number;
  playerTileY: number;
}): boolean {
  const { col, row, widthTiles, heightTiles, hasTerrainAt, playerTileX, playerTileY } = params;
  if (col < 0 || col >= widthTiles || row < 1 || row >= heightTiles - 1) {
    return false;
  }
  if (hasTerrainAt(col, row)) {
    return false;
  }
  // Prevent spawning directly on top of Pip's body
  if (Math.abs(col + 0.5 - playerTileX) < 0.85 && Math.abs(row + 0.5 - playerTileY) < 1.1) {
    return false;
  }
  return true;
}
