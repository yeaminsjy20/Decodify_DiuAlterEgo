import { describe, expect, it } from 'vitest';
import {
  canPlaceCursorTile,
  computeTileHoverLift,
  computeTileHoverScale,
} from '@/utils/cursorTile';

describe('Cursor-Reactive Floating Tiles', () => {
  it('lifts and scales tiles smoothly when the cursor is directly over or near them', () => {
    // Directly under cursor -> maximum upward lift (-16px) and pop scale (1.20)
    expect(computeTileHoverLift(100, 100, 100, 100, 140, 16)).toBeCloseTo(-16, 4);
    expect(computeTileHoverScale(100, 100, 100, 100, 140, 0.2)).toBeCloseTo(1.2, 4);

    // Halfway to radius -> quadratic falloff (t = 0.5 -> 0.25 of max)
    expect(computeTileHoverLift(100, 100, 170, 100, 140, 16)).toBeCloseTo(-4, 4);

    // Outside radius -> zero lift, base scale 1.0
    expect(computeTileHoverLift(100, 100, 300, 300, 140, 16)).toBe(0);
    expect(computeTileHoverScale(100, 100, 300, 300, 140, 0.2)).toBe(1);
  });

  it('validates safe empty-air coordinates for conjuring Floating Melody Tiles', () => {
    const occupied = new Set(['5,10', '6,10']);
    const hasTerrainAt = (c: number, r: number) => occupied.has(`${c},${r}`);

    // Valid empty air cell away from player
    expect(
      canPlaceCursorTile({
        col: 8,
        row: 9,
        widthTiles: 40,
        heightTiles: 16,
        hasTerrainAt,
        playerTileX: 3.5,
        playerTileY: 12.5,
      }),
    ).toBe(true);

    // Rejects existing terrain tile
    expect(
      canPlaceCursorTile({
        col: 5,
        row: 10,
        widthTiles: 40,
        heightTiles: 16,
        hasTerrainAt,
        playerTileX: 3.5,
        playerTileY: 12.5,
      }),
    ).toBe(false);

    // Rejects cell overlapping Pip's body
    expect(
      canPlaceCursorTile({
        col: 3,
        row: 12,
        widthTiles: 40,
        heightTiles: 16,
        hasTerrainAt,
        playerTileX: 3.5,
        playerTileY: 12.5,
      }),
    ).toBe(false);

    // Rejects out-of-bounds or ceiling/bottom border rows
    expect(
      canPlaceCursorTile({
        col: -1,
        row: 5,
        widthTiles: 40,
        heightTiles: 16,
        hasTerrainAt,
        playerTileX: 3.5,
        playerTileY: 12.5,
      }),
    ).toBe(false);
    expect(
      canPlaceCursorTile({
        col: 4,
        row: 0,
        widthTiles: 40,
        heightTiles: 16,
        hasTerrainAt,
        playerTileX: 3.5,
        playerTileY: 12.5,
      }),
    ).toBe(false);
  });
});
