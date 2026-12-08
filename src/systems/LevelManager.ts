import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { createEntity } from '@/core/Registry';
import { TEX } from '@/core/textures';
import { levelHeight, levelWidth, kindForChar } from '@/data/legend';
import { CipherKey } from '@/entities/CipherKey';
import { EchoGlitch } from '@/entities/EchoGlitch';
import { PulseLaser } from '@/entities/PulseLaser';
import { Spring } from '@/entities/Spring';
import { Spikes } from '@/entities/Spikes';
import { tileCenter } from '@/utils/math';
import { computeTileHoverLift, computeTileHoverScale } from '@/utils/cursorTile';
import { isPhaseTileSolid } from '@/utils/phase';
import type { GameScene } from '@/scenes/GameScene';
import type { Goal } from '@/entities/Goal';
import type { LevelDef, SignalPhase, TileKind } from '@/types';

/**
 * Turns a level definition into a playable world.
 *
 * Upgraded for Decodify Signal-Shift edition:
 *  - builds merged static bodies for `solid`, `oneway`, `phaseA`, and `phaseB`
 *  - dynamically switches `phaseA` / `phaseB` solidity & wireframe textures
 *  - tracks PulseLaser instances for per-frame updates
 */
export class LevelManager {
  readonly tileSize: number;
  readonly widthTiles: number;
  readonly heightTiles: number;
  readonly widthPx: number;
  readonly heightPx: number;

  readonly solids: Phaser.Physics.Arcade.StaticGroup;
  readonly oneways: Phaser.Physics.Arcade.StaticGroup;
  readonly phaseABodies: Phaser.Physics.Arcade.StaticGroup;
  readonly phaseBBodies: Phaser.Physics.Arcade.StaticGroup;
  readonly lasers: PulseLaser[] = [];
  readonly echoes: EchoGlitch[] = [];
  readonly cipherKeys: CipherKey[] = [];

  goal?: Goal;
  hasPhaseTiles = false;

  private activePhase: SignalPhase = 'cyan';
  private phaseAImages: Phaser.GameObjects.Image[] = [];
  private phaseBImages: Phaser.GameObjects.Image[] = [];
  private hoverableTiles: Array<{
    img: Phaser.GameObjects.Image;
    baseX: number;
    baseY: number;
  }> = [];
  private spawned: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private scene: GameScene,
    private def: LevelDef,
  ) {
    this.tileSize = def.tileSize ?? GAME.TILE_SIZE;
    this.widthTiles = levelWidth(def);
    this.heightTiles = levelHeight(def);
    this.widthPx = this.widthTiles * this.tileSize;
    this.heightPx = this.heightTiles * this.tileSize;

    this.solids = scene.physics.add.staticGroup();
    this.oneways = scene.physics.add.staticGroup();
    this.phaseABodies = scene.physics.add.staticGroup();
    this.phaseBBodies = scene.physics.add.staticGroup();
  }

  build(): void {
    this.buildTiles();
    this.buildBodies();
    this.spawnObjects();
    this.applyPhase('cyan');

    this.scene.physics.world.setBounds(0, 0, this.widthPx, this.heightPx);
  }

  /** Tile coordinates -> centre of that tile, in pixels. */
  tileToWorld(tx: number, ty: number): { x: number; y: number } {
    return { x: tileCenter(tx, this.tileSize), y: tileCenter(ty, this.tileSize) };
  }

  /** Is the tile under this world position currently solid? */
  isSolidAt(px: number, py: number): boolean {
    const col = Math.floor(px / this.tileSize);
    const row = Math.floor(py / this.tileSize);
    return isPhaseTileSolid(this.kindAt(col, row), this.activePhase);
  }

  /** Is there any terrain tile defined at `(col, row)`? */
  hasTileAt(col: number, row: number): boolean {
    return this.kindAt(col, row) !== null;
  }

  /**
   * Smoothly float & pop nearby tile sprites when the player moves their cursor
   * over them! Visual-only offset so static physics bodies stay 100% stable.
   */
  updateCursorHover(cursorWorldX: number, cursorWorldY: number, active: boolean, deltaMs: number): void {
    const blend = Math.min(1, deltaMs * 0.022);
    for (const entry of this.hoverableTiles) {
      if (!entry.img.active) continue;
      const targetLift = active
        ? computeTileHoverLift(entry.baseX, entry.baseY, cursorWorldX, cursorWorldY, 140, 16)
        : 0;
      const targetScale = active
        ? computeTileHoverScale(entry.baseX, entry.baseY, cursorWorldX, cursorWorldY, 140, 0.2)
        : 1;

      const desiredY = entry.baseY + targetLift;
      entry.img.y += (desiredY - entry.img.y) * blend;
      const nextScale = entry.img.scaleX + (targetScale - entry.img.scaleX) * blend;
      entry.img.setScale(nextScale);

      const liftRatio = Math.min(1, Math.abs(entry.img.y - entry.baseY) / 14);
      const targetAngle = liftRatio > 0.12 ? Math.sin(entry.baseX * 0.07) * 7 * liftRatio : 0;
      entry.img.angle += (targetAngle - entry.img.angle) * blend;

      if (liftRatio > 0.22) {
        entry.img.setTint(0xfff3bf);
      } else {
        entry.img.clearTint();
      }
    }
  }

  /** Switch active signal phase, toggling phase tile collisions and textures. */
  applyPhase(phase: SignalPhase): void {
    this.activePhase = phase;
    const cyanSolid = phase === 'cyan';

    for (const img of this.phaseAImages) {
      img.setTexture(cyanSolid ? TEX.tilePhaseA : TEX.tilePhaseAGhost);
      img.setAlpha(cyanSolid ? 1 : 0.7);
    }
    for (const img of this.phaseBImages) {
      img.setTexture(!cyanSolid ? TEX.tilePhaseB : TEX.tilePhaseBGhost);
      img.setAlpha(!cyanSolid ? 1 : 0.7);
    }

    for (const obj of this.phaseABodies.getChildren()) {
      const body = (obj as Phaser.GameObjects.Rectangle).body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = cyanSolid;
    }
    for (const obj of this.phaseBBodies.getChildren()) {
      const body = (obj as Phaser.GameObjects.Rectangle).body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) body.enable = !cyanSolid;
    }
  }

  private kindAt(x: number, y: number): TileKind | null {
    const row = this.def.map[y];
    if (!row) return null;
    const char = row[x] ?? '.';
    return kindForChar(this.def, char);
  }

  private buildTiles(): void {
    const isCyberTheme =
      this.def.theme === 'cyber' || this.def.theme === 'aurora' || this.def.theme === 'vault';
    const topTex = isCyberTheme ? TEX.tileCyberTop : TEX.tileGrass;
    const fillTex = isCyberTheme ? TEX.tileCyberFill : TEX.tileDirt;
    const onewayTex = isCyberTheme ? TEX.tileCyberOneway : TEX.tileOneway;

    for (let y = 0; y < this.heightTiles; y++) {
      for (let x = 0; x < this.widthTiles; x++) {
        const kind = this.kindAt(x, y);
        if (!kind) continue;

        const px = tileCenter(x, this.tileSize);
        const py = tileCenter(y, this.tileSize);

        switch (kind) {
          case 'solid': {
            const exposedTop = this.kindAt(x, y - 1) !== 'solid';
            const img = this.scene.add
              .image(px, py, exposedTop ? topTex : fillTex)
              .setDepth(DEPTH.tiles);
            this.hoverableTiles.push({ img, baseX: px, baseY: py });
            break;
          }
          case 'oneway': {
            const img = this.scene.add.image(px, py, onewayTex).setDepth(DEPTH.oneway);
            this.hoverableTiles.push({ img, baseX: px, baseY: py });
            break;
          }
          case 'phaseA': {
            this.hasPhaseTiles = true;
            const img = this.scene.add.image(px, py, TEX.tilePhaseA).setDepth(DEPTH.tiles + 1);
            this.phaseAImages.push(img);
            this.hoverableTiles.push({ img, baseX: px, baseY: py });
            break;
          }
          case 'phaseB': {
            this.hasPhaseTiles = true;
            const img = this.scene.add.image(px, py, TEX.tilePhaseBGhost).setDepth(DEPTH.tiles + 1);
            this.phaseBImages.push(img);
            this.hoverableTiles.push({ img, baseX: px, baseY: py });
            break;
          }
          case 'spike':
            this.spawned.push(new Spikes(this.scene, px, py));
            break;
          case 'spring':
            this.spawned.push(new Spring(this.scene, px, py));
            break;
        }
      }
    }
  }

  private buildBodies(): void {
    for (let y = 0; y < this.heightTiles; y++) {
      this.buildRunsInRow(y, 'solid', this.solids, false);
      this.buildRunsInRow(y, 'oneway', this.oneways, true);
      this.buildRunsInRow(y, 'phaseA', this.phaseABodies, false);
      this.buildRunsInRow(y, 'phaseB', this.phaseBBodies, false);
    }
  }

  private buildRunsInRow(
    y: number,
    kind: TileKind,
    targetGroup: Phaser.Physics.Arcade.StaticGroup,
    oneWay: boolean,
  ): void {
    let runStart = -1;

    const close = (endExclusive: number) => {
      if (runStart < 0) return;
      const count = endExclusive - runStart;
      const width = count * this.tileSize;
      const cx = runStart * this.tileSize + width / 2;
      const cy = y * this.tileSize + this.tileSize / 2;

      const rect = this.scene.add.rectangle(cx, cy, width, this.tileSize, 0x000000, 0);
      this.scene.physics.add.existing(rect, true);
      const body = rect.body as Phaser.Physics.Arcade.StaticBody;
      if (oneWay) {
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
      }
      targetGroup.add(rect);
      runStart = -1;
    };

    for (let x = 0; x <= this.widthTiles; x++) {
      const matches = x < this.widthTiles && this.kindAt(x, y) === kind;
      if (matches && runStart < 0) runStart = x;
      if (!matches) close(x);
    }
  }

  private spawnObjects(): void {
    for (const spec of this.def.objects ?? []) {
      const world = {
        ...spec,
        x: tileCenter(spec.x, this.tileSize),
        y: tileCenter(spec.y, this.tileSize),
      };

      const object = createEntity(this.scene, world);
      if (!object) continue;
      this.spawned.push(object);

      if (spec.type === 'goal') this.goal = object as Goal;
      if (object instanceof PulseLaser) this.lasers.push(object);
      if (object instanceof EchoGlitch) this.echoes.push(object);
      if (object instanceof CipherKey) this.cipherKeys.push(object);
    }
  }
}
