import { registerEntity } from '@/core/Registry';
import { Checkpoint } from '@/entities/Checkpoint';
import { CipherGate } from '@/entities/CipherGate';
import { CipherKey } from '@/entities/CipherKey';
import { Coin } from '@/entities/Coin';
import { DataShard } from '@/entities/DataShard';
import { EchoGlitch } from '@/entities/EchoGlitch';
import { Goal } from '@/entities/Goal';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { PulseLaser } from '@/entities/PulseLaser';
import { RelayNode } from '@/entities/RelayNode';
import { SentinelDrone } from '@/entities/enemies/SentinelDrone';
import { Walker } from '@/entities/enemies/Walker';
import type { SignalPhase } from '@/types';

/**
 * Every object in a level JSON is created by a factory registered below.
 * Built-ins stay intact; custom Decodify Signal-Shift entities are registered
 * cleanly in the participant zone.
 */

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ------------------------------------------------- PARTICIPANT ZONE ___ */

/** Signal Relay Node: recharges Signal Dash mid-air. */
registerEntity('relay.node', (scene, spec) => new RelayNode(scene, spec.x, spec.y));

/** Rare Data Shard collectible (50 pts) for skill/secret routes. */
registerEntity('shard', (scene, spec) => new DataShard(scene, spec.x, spec.y));

/** Mid-level Checkpoint Sync Beacon. */
registerEntity('checkpoint', (scene, spec) => new Checkpoint(scene, spec.x, spec.y));

/** Cipher Key / D-E-C-O-D-E Letter fragment for unlocking Cipher Gates. */
registerEntity('cipher.key', (scene, spec) => {
  const letter = typeof spec.letter === 'string' ? spec.letter : undefined;
  return new CipherKey(scene, spec.x, spec.y, letter);
});

/** Echo Glitch: corrupted magenta clone that replays the player's path behind them. */
registerEntity('enemy.echo', (scene, spec) => {
  return new EchoGlitch(scene, spec.x, spec.y, {
    delayMs: spec.delayMs !== undefined ? Number(spec.delayMs) : undefined,
  });
});

/** Locked Firewall Gate requiring `keys` Cipher Keys. */
registerEntity('cipher.gate', (scene, spec) => {
  const required = Number(spec.keys ?? 1);
  return new CipherGate(scene, spec.x, spec.y, required);
});

/** Telegraphed Pulse Laser (optionally phase-locked to cyan or amber). */
registerEntity('hazard.laser', (scene, spec) => {
  const phase =
    spec.phase === 'cyan' || spec.phase === 'amber' ? (spec.phase as SignalPhase) : undefined;
  const orientation = spec.orientation === 'horizontal' ? 'horizontal' : 'vertical';
  return new PulseLaser(scene, spec.x, spec.y, {
    length: Number(spec.length ?? 4),
    orientation,
    offMs: spec.offMs !== undefined ? Number(spec.offMs) : undefined,
    warnMs: spec.warnMs !== undefined ? Number(spec.warnMs) : undefined,
    onMs: spec.onMs !== undefined ? Number(spec.onMs) : undefined,
    offsetMs: spec.offsetMs !== undefined ? Number(spec.offsetMs) : undefined,
    phase,
  });
});

/** Hovering Sentinel Drone enemy (200 pts + dash refill on stomp). */
registerEntity('enemy.drone', (scene, spec) => {
  return new SentinelDrone(scene, spec.x, spec.y, {
    range: spec.range !== undefined ? Number(spec.range) : undefined,
    speed: spec.speed !== undefined ? Number(spec.speed) : undefined,
  });
});

/** Cyber Oracle NPC variant (powered by AI dynamic dialogue + offline fallback). */
registerEntity('npc.oracle', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Oracle'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['Signal link established.', 'Press SHIFT to flip Cyan & Amber tiles.', 'Press X to Signal Dash!'],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});
