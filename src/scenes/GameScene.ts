import Phaser from 'phaser';
import { requestAdaptiveHint, requestNpcDialogue } from '@/ai/oracle';
import { telemetry, type DeathCause } from '@/ai/telemetry';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { SignalRunner, createPlayer } from '@/content/player';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import type { Checkpoint } from '@/entities/Checkpoint';
import type { CipherGate } from '@/entities/CipherGate';
import type { CipherKey } from '@/entities/CipherKey';
import type { Coin } from '@/entities/Coin';
import type { DataShard } from '@/entities/DataShard';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { RelayNode } from '@/entities/RelayNode';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { assist } from '@/systems/AssistSettings';
import { audio } from '@/systems/AudioManager';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import { canPlaceCursorTile } from '@/utils/cursorTile';
import { tileCenter } from '@/utils/math';
import { computeRank, togglePhase } from '@/utils/phase';
import type { LevelDef, RunResult, SignalPhase } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  shards: Phaser.Physics.Arcade.Group;
  relays: Phaser.Physics.Arcade.StaticGroup;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  keys: Phaser.Physics.Arcade.Group;
  gates: Phaser.Physics.Arcade.StaticGroup;
  lasers: Phaser.Physics.Arcade.StaticGroup;
  echoes: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The main level scene: owns physics, Phase-Decode Shift, Signal Dash relays,
 * checkpoints, Cipher Gates, telegraphed lasers, speedrun timer, and AI Oracle.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;
  activePhase: SignalPhase = 'cyan';

  private finished = false;
  private dying = false;
  private hitstopMs = 0;
  private keysCollected = 0;
  private keysRequired = 0;
  private cipherLetters: string[] = [];
  private cipherMask: boolean[] = [];
  private hintInFlight = false;
  private timerEmitAccum = 0;
  private coinCombo = 0;
  private lastCoinAt = 0;
  private holoCursor?: Phaser.GameObjects.Image;
  private wasPointerDown = false;
  private activeCursorTile?: {
    sprite: Phaser.GameObjects.Image;
    bodyRect: Phaser.GameObjects.Rectangle;
    expireTimer: Phaser.Time.TimerEvent;
  };
  private tuning?: TuningPanel;
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.hitstopMs = 0;
    this.activePhase = 'cyan';
    this.keysCollected = 0;
    this.hintInFlight = false;
    this.timerEmitAccum = 0;
    this.coinCombo = 0;
    this.lastCoinAt = 0;
    this.wasPointerDown = Boolean(this.game.input.activePointer?.isDown);
    this.activeCursorTile = undefined;
    this.platformPrev.clear();

    gameState.startLevel(def.id);
    telemetry.resetForLevel(def.id, def.name);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;
    this.physics.world.timeScale = 1 / assist.timeScale;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      shards: this.physics.add.group({ allowGravity: false }),
      relays: this.physics.add.staticGroup(),
      checkpoints: this.physics.add.staticGroup(),
      keys: this.physics.add.group({ allowGravity: false }),
      gates: this.physics.add.staticGroup(),
      lasers: this.physics.add.staticGroup(),
      echoes: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();

    // Count required Cipher Keys / Letters from spawned keys
    this.keysRequired = this.groups.keys.getLength();
    const lettered = this.level.cipherKeys.filter((k) => Boolean(k.letter));
    this.cipherLetters =
      lettered.length === this.keysRequired && lettered.length > 0
        ? lettered.map((k) => k.letter ?? '')
        : [];
    this.cipherMask = this.cipherLetters.map(() => false);

    const savedCheckpoint = gameState.getCheckpointFor(def.id);
    const spawn = savedCheckpoint ?? this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    // Restore any Cipher Keys already collected before reaching the saved checkpoint
    if (savedCheckpoint && gameState.checkpointKeyIndices.length > 0) {
      for (const idx of gameState.checkpointKeyIndices) {
        const key = this.level.cipherKeys[idx];
        if (key && !key.collected) {
          key.collected = true;
          key.destroy();
          this.keysCollected += 1;
          if (idx < this.cipherMask.length) this.cipherMask[idx] = true;
        }
      }
      for (const child of this.groups.gates.getChildren()) {
        (child as CipherGate).updateProgress(this.keysCollected);
      }
    }

    this.setupCamera();
    this.setupCollisions();

    // Launch parallel HUD scene
    this.scene.launch(SCENES.HUD, {
      levelId: def.id,
      hasPhase: this.level.hasPhaseTiles,
      keysRequired: this.keysRequired,
      letters: this.cipherLetters,
    });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });
    bus.emit('phase:changed', { phase: this.activePhase });
    bus.emit('dash:changed', { ready: true });
    bus.emit('keys:changed', {
      collected: this.keysCollected,
      required: this.keysRequired,
      letters: this.cipherLetters,
      collectedMask: [...this.cipherMask],
    });

    if (def.id.startsWith('ai-') && gameState.lastAiSource) {
      bus.emit('ai:status', {
        status: gameState.lastAiSource === 'live' ? 'live' : 'offline',
      });
    } else {
      bus.emit('ai:status', { status: 'ready' });
    }

    this.hydrateAiNpcDialogue();
    this.setupCursorFloatingTiles();
    this.bindKeys();

    this.events.once('shutdown', () => {
      this.scene.stop(SCENES.HUD);
      this.destroyActiveCursorTile();
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    this.physics.world.gravity.y = TUNING.gravity;
    this.physics.world.timeScale = 1 / assist.timeScale;

    if (this.finished || this.dying) return;

    if (this.hitstopMs > 0) {
      this.hitstopMs = Math.max(0, this.hitstopMs - delta);
      return;
    }

    const scaledDelta = delta * assist.timeScale;

    // Phase-Decode Shift toggle (`SHIFT` / `E`)
    if (input.consumePhase()) {
      this.flipSignalPhase();
    }

    // Update speedrun timer
    gameState.levelElapsedMs += delta;
    this.timerEmitAccum += delta;
    if (this.timerEmitAccum >= 80) {
      this.timerEmitAccum = 0;
      bus.emit('timer:tick', { elapsedMs: gameState.levelElapsedMs });
      telemetry.setProgress(gameState.levelElapsedMs, gameState.levelCoins);
    }

    // Update telegraphed Pulse Lasers
    for (const laser of this.level.lasers) {
      laser.tick(scaledDelta, this.activePhase);
    }

    this.player.update(time, scaledDelta);
    this.carryRiders();

    // Update Echo Glitch chasers
    for (const echo of this.level.echoes) {
      echo.tick(scaledDelta, this.player);
    }

    // Update cursor-reactive floating tile wave & holo-cursor preview
    this.updateCursorTileSystem(time, delta);

    if (this.player.y > this.level.heightPx + 120) {
      this.killPlayer('fall');
    }
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(200, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.level.phaseABodies);
    this.physics.add.collider(this.player, this.level.phaseBBodies);
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.gates);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.level.phaseABodies);
    this.physics.add.collider(this.groups.enemies, this.level.phaseBBodies);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.shards, (_p, object) => {
      this.handleShard(object as DataShard);
    });

    this.physics.add.overlap(this.player, this.groups.relays, (_p, object) => {
      this.handleRelay(object as RelayNode);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      this.handleCheckpoint(object as Checkpoint);
    });

    this.physics.add.overlap(this.player, this.groups.keys, (_p, object) => {
      this.handleCipherKey(object as CipherKey);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer('spike');
    });

    this.physics.add.overlap(this.player, this.groups.lasers, () => {
      this.killPlayer('laser');
    });

    this.physics.add.overlap(this.player, this.groups.echoes, () => {
      this.killPlayer('echo');
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.finished) {
        gameState.clearCheckpoint();
        this.scene.restart({ levelId: this.levelDef.id });
      }
    });
    this.input.keyboard?.on('keydown-H', () => {
      if (!this.finished && !this.dying) void this.triggerAdaptiveHint();
    });
    this.input.keyboard?.on('keydown-M', () => {
      const muted = audio.toggleMute();
      bus.emit('toast', { text: muted ? 'Audio muted (M to unmute)' : 'Audio enabled' });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------ phase mechanic */

  private flipSignalPhase(): void {
    this.activePhase = togglePhase(this.activePhase);
    this.level.applyPhase(this.activePhase);
    telemetry.recordPhaseFlip();

    // Anti-crush safety nudge: if flipping solidifies a tile at the player's feet, lift slightly.
    if (this.level.isSolidAt(this.player.x, this.player.y + 8)) {
      this.player.y -= 26;
      this.player.body.setVelocityY(Math.min(this.player.body.velocity.y, -180));
    }

    audio.playPhaseShift(this.activePhase);
    const tint = this.activePhase === 'cyan' ? 0x38d9a9 : 0xff922b;
    this.player.setTint(this.activePhase === 'cyan' ? 0xc3fae8 : 0xffe066);
    this.time.delayedCall(160, () => {
      if (this.player.active && !this.player.dead) this.player.clearTint();
    });
    this.burst(this.player.x, this.player.y, tint, 9, true);
    this.popFloatingText(
      this.player.x,
      this.player.y - 24,
      this.activePhase === 'cyan' ? 'SIDE A!' : 'SIDE B!',
      this.activePhase === 'cyan' ? '#63e6be' : '#ffd43b',
    );
    this.cameras.main.flash(
      85,
      this.activePhase === 'cyan' ? 20 : 80,
      this.activePhase === 'cyan' ? 70 : 50,
      this.activePhase === 'cyan' ? 90 : 12,
    );
    bus.emit('phase:changed', { phase: this.activePhase });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    const now = this.time.now;
    this.coinCombo = now - this.lastCoinAt < 2000 ? this.coinCombo + 1 : 0;
    this.lastCoinAt = now;

    const bonus = this.coinCombo >= 4 ? 15 : 10;
    gameState.addCoin(bonus);
    audio.playCoinNote(this.coinCombo);
    this.burst(coin.x, coin.y, 0xffd43b, 7, true);

    const label =
      this.coinCombo >= 7
        ? `* ENCORE x${this.coinCombo + 1}!`
        : this.coinCombo >= 3
          ? `+ GROOVY x${this.coinCombo + 1}!`
          : `+${bonus}`;
    this.popFloatingText(
      coin.x,
      coin.y - 12,
      label,
      this.coinCombo >= 3 ? '#ff8787' : '#ffe066',
    );
  }

  private handleShard(shard: DataShard): void {
    if (!shard.collect()) return;
    gameState.addCoin(shard.bonusPoints);
    audio.playShard();
    this.burst(shard.x, shard.y, 0xff6b9d, 14, true);
    this.popFloatingText(shard.x, shard.y - 16, `* VINYL +${shard.bonusPoints}!`, '#63e6be');
    bus.emit('toast', { text: `* GOLD VINYL SPIN! +${shard.bonusPoints} PTS` });
  }

  private handleRelay(relay: RelayNode): void {
    if (!relay.trigger()) return;
    if (this.player instanceof SignalRunner) {
      this.player.rechargeDash();
    }
    if (this.player.body.velocity.y > -200) {
      this.player.body.setVelocityY(-260);
    }
    audio.playRelay();
    this.burst(relay.x, relay.y, 0x63e6be, 11, true);
    this.popFloatingText(relay.x, relay.y - 16, '* ENCORE!', '#99e9f2');
    this.hitstopMs = 28;
  }

  private handleCheckpoint(cp: Checkpoint): void {
    if (!cp.activate()) return;
    const collectedIndices = this.level.cipherKeys
      .map((k, idx) => (k.collected ? idx : -1))
      .filter((idx) => idx >= 0);
    gameState.setCheckpoint(this.levelDef.id, cp.spawnX, cp.spawnY, collectedIndices);
    audio.playCheckpoint();
    this.burst(cp.x, cp.y - 22, 0x34d399, 12);
    bus.emit('toast', { text: 'CHECKPOINT SYNCED — Progress & keys locked!' });
  }

  private handleCipherKey(key: CipherKey): void {
    if (!key.collect()) return;
    this.keysCollected += 1;
    gameState.addScore(150);
    audio.playKeyUnlock();
    this.burst(key.x, key.y, 0xfbbf24, 14);

    if (key.letter && this.cipherLetters.length > 0) {
      const idx = this.level.cipherKeys.indexOf(key);
      if (idx >= 0 && idx < this.cipherMask.length) {
        this.cipherMask[idx] = true;
      }
    }

    bus.emit('keys:changed', {
      collected: this.keysCollected,
      required: this.keysRequired,
      letters: this.cipherLetters,
      collectedMask: [...this.cipherMask],
    });

    let gateOpened = false;
    for (const child of this.groups.gates.getChildren()) {
      const gate = child as CipherGate;
      if (gate.updateProgress(this.keysCollected)) {
        gateOpened = true;
        this.burst(gate.x, gate.y - 48, 0x34d399, 18);
      }
    }

    if (gateOpened) {
      this.cameras.main.shake(100, 0.004);
      const word = this.cipherLetters.length > 0 ? this.cipherLetters.join('') : 'CIPHER';
      bus.emit('toast', { text: `${word} COMPLETE — Firewall Gate shattered!` });
    } else if (key.letter) {
      bus.emit('toast', {
        text: `CIPHER LETTER [${key.letter}] decoded (${this.keysCollected}/${this.keysRequired})`,
      });
    } else {
      bus.emit('toast', {
        text: `CIPHER KEY ${this.keysCollected}/${this.keysRequired} acquired`,
      });
    }
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;
    const dashingStrike = player instanceof SignalRunner && player.isDashing;
    const stomping =
      dashingStrike || (player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18);

    if (stomping) {
      enemy.kill();
      if (!dashingStrike) player.bounce();
      else if (player instanceof SignalRunner) player.rechargeDash();
      gameState.addScore(enemy.points);
      audio.playStomp();
      this.burst(enemy.x, enemy.y, 0xff6b9d, 12, true);
      this.popFloatingText(enemy.x, enemy.y - 16, `BOP! +${enemy.points}`, '#fcc2d7');
      this.cameras.main.shake(65, 0.0035);
      this.hitstopMs = 35;
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    audio.playHurt();
    this.burst(player.x, player.y, 0xff6b6b, 6);
    if (!gameState.loseLife()) {
      telemetry.recordDeath(
        'enemy',
        Math.floor(player.x / GAME.TILE_SIZE),
        Math.floor(player.y / GAME.TILE_SIZE),
        this.activePhase,
      );
      this.gameOver();
    }
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    audio.playSpring();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 8);
  }

  /* ---------------------------------------------------------- AI Oracle */

  private hydrateAiNpcDialogue(): void {
    const npcs = this.groups.npcs.getChildren() as Npc[];
    const primaryNpc = npcs[0];
    if (!primaryNpc) return;

    const snap = telemetry.snapshot();
    void requestNpcDialogue(primaryNpc.npcName, snap, this.levelDef.theme ?? 'cyber').then(
      (result) => {
        if (!this.scene.isActive() || !primaryNpc.active) return;
        primaryNpc.setLines(result.lines);
        bus.emit('ai:status', {
          status: result.source === 'live' ? 'live' : 'offline',
        });
      },
    );
  }

  private async triggerAdaptiveHint(): Promise<void> {
    if (this.hintInFlight) return;
    this.hintInFlight = true;
    bus.emit('ai:status', { status: 'thinking' });
    bus.emit('toast', { text: 'Glitch Oracle analyzing your run...' });

    if (this.player instanceof SignalRunner) {
      telemetry.setProgress(gameState.levelElapsedMs, gameState.levelCoins);
    }
    const result = await requestAdaptiveHint(telemetry.snapshot(), this.level.hasPhaseTiles);
    this.hintInFlight = false;

    if (!this.scene.isActive()) return;
    bus.emit('ai:status', {
      status: result.source === 'live' ? 'live' : 'offline',
    });
    const tag = result.source === 'live' ? 'AI ORACLE' : 'ORACLE OFFLINE';
    bus.emit('toast', { text: `[${tag} · ${result.tactic}] ${result.hint}` });
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(cause: DeathCause = 'unknown'): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    gameState.recordDeath();
    telemetry.recordDeath(
      cause,
      Math.floor(this.player.x / GAME.TILE_SIZE),
      Math.floor(this.player.y / GAME.TILE_SIZE),
      this.activePhase,
    );

    this.player.kill();
    audio.playDeath();
    const alive = gameState.loseLife();
    this.cameras.main.shake(150, 0.01);

    this.time.delayedCall(760, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    gameState.clearCheckpoint();
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    const timeMs = Math.round(gameState.levelElapsedMs);
    const deaths = gameState.levelDeaths;
    const rank = computeRank({
      timeMs,
      deaths,
      coins: gameState.levelCoins,
      parTimeMs: Math.max(20_000, this.level.widthTiles * 600),
    });

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
      bestTimeMs: timeMs,
      rank,
    });

    const next = nextLevel(this.levelDef.id);
    if (next && !this.levelDef.id.startsWith('ai-')) {
      save.unlock(next.id);
    }

    gameState.clearCheckpoint();

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
      timeMs,
      rank,
    });

    audio.playWin();
    this.celebrateConfetti(this.player.x, this.player.y - 20);
    this.popFloatingText(this.player.x, this.player.y - 38, '* STAGE CLEAR! *', '#ffe066');
    this.cameras.main.flash(180, 255, 245, 220);

    this.time.delayedCall(620, () => this.finishRun('complete', timeMs, deaths, rank));
  }

  private finishRun(
    outcome: RunResult['outcome'],
    timeMs?: number,
    deaths?: number,
    rank?: RunResult['rank'],
  ): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const isAi = this.levelDef.id.startsWith('ai-');
    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      timeMs: timeMs ?? Math.round(gameState.levelElapsedMs),
      deaths: deaths ?? gameState.levelDeaths,
      rank,
      aiGenerated: isAi,
      aiSource: isAi ? (gameState.lastAiSource ?? 'fallback') : undefined,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* ------------------------------------------- cursor floating tiles */

  private setupCursorFloatingTiles(): void {
    // Ensure parallel HudScene above GameScene never blocks pointer events
    this.input.setGlobalTopOnly(false);

    this.holoCursor = this.add
      .image(-100, -100, TEX.holoCursorTile)
      .setDepth(DEPTH.effects - 1)
      .setAlpha(0)
      .setVisible(false);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.finished || this.dying || this.scene.isPaused()) return;
      if (pointer.y <= 58 || pointer.y >= GAME.HEIGHT) return;
      // Ignore clicks on top-right Pause button area
      if (pointer.x > GAME.WIDTH - 48 && pointer.y < 58) return;
      const worldX = pointer.x + this.cameras.main.scrollX;
      const worldY = pointer.y + this.cameras.main.scrollY;
      const col = Math.floor(worldX / this.level.tileSize);
      const row = Math.floor(worldY / this.level.tileSize);
      this.tryConjureFloatingTile(col, row);
    });
  }

  private updateCursorTileSystem(time: number, delta: number): void {
    const pointer = this.game.input.activePointer;
    const hasCoords = pointer.x > 0 || pointer.y > 0;
    const inPlayArea =
      hasCoords &&
      pointer.y > 58 &&
      pointer.y < GAME.HEIGHT &&
      pointer.x >= 0 &&
      pointer.x <= GAME.WIDTH;
    const worldX = pointer.x + this.cameras.main.scrollX;
    const worldY = pointer.y + this.cameras.main.scrollY;

    // 1. Magnetic hover-float wave across all nearby tiles under the cursor!
    this.level.updateCursorHover(worldX, worldY, inPlayArea, delta);

    // 2. Fallback held-click check in case pointerdown started before scene focus
    const isDown = pointer.isDown;
    if (isDown && !this.wasPointerDown && inPlayArea && !this.finished && !this.dying) {
      const col = Math.floor(worldX / this.level.tileSize);
      const row = Math.floor(worldY / this.level.tileSize);
      this.tryConjureFloatingTile(col, row);
    }
    this.wasPointerDown = isDown;

    // 3. Floating Holo-Tile preview tracking the cursor in empty air
    if (!this.holoCursor) return;
    if (!inPlayArea) {
      this.holoCursor.setVisible(false);
      return;
    }

    const ts = this.level.tileSize;
    const col = Math.floor(worldX / ts);
    const row = Math.floor(worldY / ts);
    const placeable = canPlaceCursorTile({
      col,
      row,
      widthTiles: this.level.widthTiles,
      heightTiles: this.level.heightTiles,
      hasTerrainAt: (c, r) => this.level.hasTileAt(c, r),
      playerTileX: this.player.x / ts,
      playerTileY: this.player.y / ts,
    });

    if (!placeable) {
      this.holoCursor.setVisible(false);
      return;
    }

    const cx = tileCenter(col, ts);
    const cy = tileCenter(row, ts) + Math.sin(time * 0.008) * 4;
    this.holoCursor
      .setPosition(cx, cy)
      .setVisible(true)
      .setAlpha(0.72 + 0.22 * Math.sin(time * 0.01));
  }

  private tryConjureFloatingTile(col: number, row: number): void {
    const ts = this.level.tileSize;
    const ok = canPlaceCursorTile({
      col,
      row,
      widthTiles: this.level.widthTiles,
      heightTiles: this.level.heightTiles,
      hasTerrainAt: (c, r) => this.level.hasTileAt(c, r),
      playerTileX: this.player.x / ts,
      playerTileY: this.player.y / ts,
    });
    if (!ok) return;

    this.destroyActiveCursorTile();

    const cx = tileCenter(col, ts);
    const cy = tileCenter(row, ts);

    const sprite = this.add
      .image(cx, cy, TEX.cursorFloatTile)
      .setDepth(DEPTH.oneway + 1)
      .setScale(0.4);

    this.tweens.add({
      targets: sprite,
      scale: 1,
      duration: 150,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: sprite,
      y: cy - 4,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // One-way physics cushion: jump up through from below, stand firmly on top!
    const bodyRect = this.add.rectangle(cx, cy - 2, ts, 14, 0x000000, 0);
    this.physics.add.existing(bodyRect, true);
    const staticBody = bodyRect.body as Phaser.Physics.Arcade.StaticBody;
    staticBody.checkCollision.down = false;
    staticBody.checkCollision.left = false;
    staticBody.checkCollision.right = false;
    this.level.oneways.add(bodyRect);

    audio.playCoinNote(4);
    this.burst(cx, cy, 0x63e6be, 8, true);
    this.popFloatingText(cx, cy - 18, 'FLOAT TILE!', '#99e9f2');

    // Blink warning before vanishing after 4 seconds
    this.time.delayedCall(3100, () => {
      if (sprite.active) {
        this.tweens.add({
          targets: sprite,
          alpha: 0.25,
          duration: 130,
          yoyo: true,
          repeat: 3,
        });
      }
    });

    const expireTimer = this.time.delayedCall(4000, () => {
      if (this.activeCursorTile?.sprite === sprite) {
        this.burst(cx, cy, 0xffe066, 6, true);
        this.destroyActiveCursorTile();
      }
    });

    this.activeCursorTile = { sprite, bodyRect, expireTimer };
  }

  private destroyActiveCursorTile(): void {
    if (!this.activeCursorTile) return;
    const { sprite, bodyRect, expireTimer } = this.activeCursorTile;
    expireTimer.remove(false);
    if (sprite.active) sprite.destroy();
    if (bodyRect.active) {
      this.level.oneways.remove(bodyRect, true, true);
    }
    this.activeCursorTile = undefined;
  }

  /* -------------------------------------------------------- platform ride */

  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number, stars = false): void {
    const tex = stars && this.textures.exists(TEX.starParticle) ? TEX.starParticle : TEX.particle;
    const emitter = this.add.particles(x, y, tex, {
      speed: { min: 65, max: 200 },
      angle: { min: 195, max: 345 },
      lifespan: 450,
      gravityY: 500,
      scale: { start: stars ? 0.85 : 0.9, end: 0 },
      rotate: stars ? { min: -120, max: 120 } : 0,
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(720, () => emitter.destroy());
  }

  private celebrateConfetti(x: number, y: number): void {
    const tex = this.textures.exists(TEX.confetti) ? TEX.confetti : TEX.particle;
    const emitter = this.add.particles(x, y, tex, {
      speed: { min: 130, max: 340 },
      angle: { min: 210, max: 330 },
      lifespan: 900,
      gravityY: 420,
      scale: { start: 1.15, end: 0.2 },
      rotate: { min: -180, max: 180 },
      tint: [0xff6b9d, 0xffd43b, 0x38d9a9, 0x74c0fc, 0xff922b],
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects + 2);
    emitter.explode(36);
    this.burst(x, y, 0xffe066, 16, true);
    this.time.delayedCall(950, () => emitter.destroy());
  }

  private popFloatingText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color,
        stroke: '#241b4d',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects + 3);

    this.tweens.add({
      targets: txt,
      y: y - 28,
      alpha: { from: 1, to: 0 },
      scale: { from: 0.85, to: 1.1 },
      duration: 620,
      ease: 'Back.easeOut',
      onComplete: () => txt.destroy(),
    });
  }
}
