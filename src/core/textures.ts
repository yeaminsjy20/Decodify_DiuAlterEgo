import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * Personalized "Cassette-Cat & Sticker-Pop Toybox Symphony" procedural art!
 *
 * Every sprite is drawn via HTML5 Canvas with crisp sticker rims, expressive eyes,
 * musical emblems, and joyful toy-like tactile detail — zero external dependencies.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  drone: 'drone',
  npc: 'npc',
  coin: 'coin',
  shard: 'shard',
  relay: 'relay',
  checkpoint: 'checkpoint',
  checkpointActive: 'checkpoint-active',
  cipherKey: 'cipher-key',
  cipherGate: 'cipher-gate',
  laserEmitter: 'laser-emitter',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  starParticle: 'star-particle',
  confetti: 'confetti-particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  tileCyberTop: 'tile-cyber-top',
  tileCyberFill: 'tile-cyber-fill',
  tileCyberOneway: 'tile-cyber-oneway',
  tilePhaseA: 'tile-phase-a',
  tilePhaseAGhost: 'tile-phase-a-ghost',
  tilePhaseB: 'tile-phase-b',
  tilePhaseBGhost: 'tile-phase-b-ghost',
  holoCursorTile: 'holo-cursor-tile',
  cursorFloatTile: 'cursor-float-tile',
  heartFull: 'heart-full',
  heartEmpty: 'heart-empty',
  scanlines: 'crt-scanlines',
} as const;

export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

function starPath(ctx: Ctx, cx: number, cy: number, spikes: number, outerR: number, innerR: number): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

/* ----------------------------------------------------- World 1: Sticker Meadow */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#a86b43';
  ctx.fillRect(0, 0, 32, 32);

  // Playful warm biscuit polka-pebbles
  ctx.fillStyle = '#c48356';
  rounded(ctx, 3, 3, 26, 26, 5);
  ctx.fill();

  const rand = seededRandom(12);
  ctx.fillStyle = '#8f5530';
  for (let i = 0; i < 6; i++) {
    circle(ctx, 5 + rand() * 22, 12 + rand() * 15, 2.2);
    ctx.fill();
  }
  ctx.fillStyle = '#e6aa7e';
  for (let i = 0; i < 4; i++) {
    circle(ctx, 6 + rand() * 20, 6 + rand() * 14, 1.5);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(71, 38, 16, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  // Scalloped cheerful sticker-book grass frosting!
  ctx.fillStyle = '#2b9e44';
  ctx.fillRect(0, 0, 32, 11);
  for (let i = 0; i < 4; i++) {
    circle(ctx, 4 + i * 8, 11, 4);
    ctx.fill();
  }

  ctx.fillStyle = '#51cf66';
  ctx.fillRect(0, 0, 32, 8);
  for (let i = 0; i < 4; i++) {
    circle(ctx, 4 + i * 8, 8, 3.6);
    ctx.fill();
  }

  // Glossy candy highlight + tiny daisy dots
  ctx.fillStyle = '#b2f2bb';
  ctx.fillRect(2, 1.5, 11, 2.2);
  ctx.fillRect(18, 1.5, 9, 2.2);

  ctx.fillStyle = '#fff9db';
  circle(ctx, 9, 6, 1.3);
  ctx.fill();
  circle(ctx, 25, 5.5, 1.3);
  ctx.fill();
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Candy-wafer xylophone plank
  ctx.fillStyle = '#f08c00';
  rounded(ctx, 0, 5, 32, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd43b';
  rounded(ctx, 1, 5, 30, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(4, 6, 24, 2);
  // Cute xylophone screw pins
  ctx.fillStyle = '#d9480f';
  circle(ctx, 6, 10, 1.8);
  ctx.fill();
  circle(ctx, 26, 10, 1.8);
  ctx.fill();
}

/* ----------------------------------------------- World 2: Toy-Synth Studio */

function drawCyberFill(ctx: Ctx): void {
  // Toy-synth cassette casing tile
  ctx.fillStyle = '#241b4d';
  ctx.fillRect(0, 0, 32, 32);

  ctx.fillStyle = '#33276b';
  rounded(ctx, 2, 2, 28, 28, 5);
  ctx.fill();

  // Cute cassette reel spokes / soundwave dots
  ctx.strokeStyle = 'rgba(153, 233, 242, 0.25)';
  ctx.lineWidth = 1.4;
  circle(ctx, 16, 16, 7);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 212, 59, 0.45)';
  circle(ctx, 6, 6, 1.5);
  ctx.fill();
  circle(ctx, 26, 6, 1.5);
  ctx.fill();
  circle(ctx, 6, 26, 1.5);
  ctx.fill();
  circle(ctx, 26, 26, 1.5);
  ctx.fill();

  ctx.strokeStyle = 'rgba(18, 12, 41, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawCyberTop(ctx: Ctx): void {
  drawCyberFill(ctx);

  // Glossy synthesizer piano-key / candy-mint deck top!
  ctx.fillStyle = '#ff6b9d';
  ctx.fillRect(0, 6, 32, 4);

  ctx.fillStyle = '#38d9a9';
  ctx.fillRect(0, 0, 32, 7);

  ctx.fillStyle = '#c3fae8';
  ctx.fillRect(2, 1, 12, 2.5);
  ctx.fillRect(18, 1, 10, 2.5);
}

function drawCyberOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Colorful marimba tone-bar platform!
  ctx.fillStyle = '#ae3ec9';
  rounded(ctx, 0, 5, 32, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#f783ac';
  rounded(ctx, 1, 5, 30, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#fff0f6';
  ctx.fillRect(4, 6, 24, 2);
  ctx.fillStyle = '#ffe066';
  circle(ctx, 6, 10, 1.8);
  ctx.fill();
  circle(ctx, 26, 10, 1.8);
  ctx.fill();
}

function drawPixelHeart(ctx: Ctx, filled: boolean): void {
  ctx.clearRect(0, 0, 18, 18);
  // 9x8 pixel-art heart grid scaled 2x -> 18x16 crisp pixels!
  const mask = [
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ];
  const rim = '#241b4d';
  const main = filled ? '#ff4d6d' : '#4a3b7a';
  const shine = filled ? '#fff0f6' : '#705ca8';

  // Outline pass
  ctx.fillStyle = rim;
  mask.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] === '#') {
        ctx.fillRect(rx * 2 - 1, ry * 2, 4, 3);
      }
    }
  });

  // Fill pass
  ctx.fillStyle = main;
  mask.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] === '#') {
        ctx.fillRect(rx * 2, ry * 2 + 1, 2, 2);
      }
    }
  });

  // Pixel shine highlight on top-left lobe
  ctx.fillStyle = shine;
  ctx.fillRect(4, 5, 2, 2);
  if (filled) ctx.fillRect(2, 7, 2, 2);
}

function drawHoloCursorTile(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Translucent pixel-bracket reticle tile that floats under the player's cursor!
  ctx.fillStyle = 'rgba(99, 230, 190, 0.16)';
  ctx.fillRect(3, 3, 26, 26);

  // Crisp pixel corner brackets (L-shapes)
  ctx.fillStyle = '#ffe066';
  // Top-left
  ctx.fillRect(1, 1, 8, 3);
  ctx.fillRect(1, 1, 3, 8);
  // Top-right
  ctx.fillRect(23, 1, 8, 3);
  ctx.fillRect(28, 1, 3, 8);
  // Bottom-left
  ctx.fillRect(1, 28, 8, 3);
  ctx.fillRect(1, 23, 3, 8);
  // Bottom-right
  ctx.fillRect(23, 28, 8, 3);
  ctx.fillRect(28, 23, 3, 8);

  // Center pixel plus / sparkle
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(15, 12, 2, 8);
  ctx.fillRect(12, 15, 8, 2);
}

function drawCursorFloatTile(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Conjured Floating Melody Cloud-Pad!
  // White pixel sticker border
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(2, 3, 28, 20);
  ctx.fillRect(1, 5, 30, 16);

  // Candy lavender-mint cushion fill
  ctx.fillStyle = '#5f3dc4';
  ctx.fillRect(3, 5, 26, 16);

  // Mint top deck bar
  ctx.fillStyle = '#63e6be';
  ctx.fillRect(3, 5, 26, 5);
  ctx.fillStyle = '#e6fcf5';
  ctx.fillRect(5, 6, 10, 2);

  // Golden pixel note in center
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(13, 15, 4, 3);
  ctx.fillRect(16, 11, 2, 6);
  ctx.fillRect(17, 11, 4, 2);

  // Little floating thruster sparkles underneath
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(7, 25, 4, 2);
  ctx.fillRect(21, 25, 4, 2);
  ctx.fillStyle = '#ff6b9d';
  ctx.fillRect(14, 27, 4, 2);
}

function drawScanlines(ctx: Ctx): void {
  ctx.clearRect(0, 0, 4, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, 0, 4, 1);
}

/* ------------------------------------------- Cassette Side A / Side B Blocks */

function drawPhaseSolid(
  ctx: Ctx,
  primary: string,
  hi: string,
  dark: string,
  doubleNote: boolean,
): void {
  ctx.clearRect(0, 0, 32, 32);
  // White sticker border so phase blocks pop joyfully!
  ctx.fillStyle = '#ffffff';
  rounded(ctx, 0.5, 0.5, 31, 31, 7);
  ctx.fill();

  ctx.fillStyle = dark;
  rounded(ctx, 2, 2, 28, 28, 6);
  ctx.fill();

  ctx.fillStyle = primary;
  rounded(ctx, 3, 3, 26, 25, 5);
  ctx.fill();

  // Candy top sheen
  ctx.fillStyle = hi;
  rounded(ctx, 5, 4, 22, 5, 2.5);
  ctx.fill();

  // Musical Note Emblem stamped in center!
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  if (!doubleNote) {
    // Eighth note ♪
    circle(ctx, 14, 21, 3.2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16.5, 21);
    ctx.lineTo(16.5, 11);
    ctx.lineTo(21, 13);
    ctx.stroke();
  } else {
    // Beamed double note ♫
    circle(ctx, 11.5, 21, 2.7);
    ctx.fill();
    circle(ctx, 19.5, 20, 2.7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13.8, 21);
    ctx.lineTo(13.8, 11.5);
    ctx.lineTo(21.8, 10.5);
    ctx.lineTo(21.8, 20);
    ctx.stroke();
  }
}

function drawPhaseGhost(ctx: Ctx, stroke: string): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = stroke;
  ctx.globalAlpha = 0.14;
  rounded(ctx, 2, 2, 28, 28, 6);
  ctx.fill();

  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([5, 4]);
  rounded(ctx, 2.5, 2.5, 27, 27, 6);
  ctx.stroke();
  ctx.setLineDash([]);

  // Tiny twinkling star in center of sticker cutout
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = stroke;
  starPath(ctx, 16, 16, 4, 4.5, 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/* ------------------------------------------- Hazards, Pads & Moving Platforms */

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // High-contrast hot-coral buzz-thorns with white sticker edge so players spot them instantly
  ctx.fillStyle = '#3b1847';
  rounded(ctx, 2, 25, 28, 6, 2);
  ctx.fill();

  for (let i = 0; i < 3; i++) {
    const x = 3 + i * 9;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 4.5, 11);
    ctx.lineTo(x + 9, 26);
    ctx.closePath();
    ctx.fillStyle = '#ff4d6d';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#ffb3c1';
    ctx.fillRect(x + 4, 15, 1.5, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Cheerful Carnival Bongo / Drum Bounce-Pad!
  ctx.fillStyle = '#3b1847';
  rounded(ctx, 3, 26, 26, 5, 2);
  ctx.fill();

  // Golden accordion spring
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, 25);
  ctx.lineTo(24, 22);
  ctx.lineTo(8, 19);
  ctx.lineTo(24, 16);
  ctx.stroke();

  // Bright berry-red drumhead with white zig-zag carnival trim
  ctx.fillStyle = '#ff4d6d';
  rounded(ctx, 3, 9, 26, 8, 4);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  rounded(ctx, 3, 9, 26, 8, 4);
  ctx.stroke();

  ctx.fillStyle = '#ffe066';
  starPath(ctx, 16, 13, 5, 3.2, 1.5);
  ctx.fill();
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  // Flying Cassette-Skateboard Moving Platform!
  ctx.fillStyle = '#ffffff';
  rounded(ctx, 0, 1, 96, 20, 7);
  ctx.fill();

  ctx.fillStyle = '#5f3dc4';
  rounded(ctx, 2, 3, 92, 16, 6);
  ctx.fill();

  // Candy stripes on deck
  ctx.fillStyle = '#38d9a9';
  rounded(ctx, 4, 4, 88, 5, 2.5);
  ctx.fill();

  // Three glowing cassette mini-wheels
  [16, 48, 80].forEach((x) => {
    ctx.fillStyle = '#ffd43b';
    circle(ctx, x, 14, 3.5);
    ctx.fill();
    ctx.fillStyle = '#3b1847';
    circle(ctx, x, 14, 1.5);
    ctx.fill();
  });
}

/* ------------------------------------------- Collectibles & Stage Props */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  // Chunky Golden Star-Token with white sticker pop!
  ctx.fillStyle = '#ffffff';
  circle(ctx, 12, 12, 11);
  ctx.fill();

  ctx.fillStyle = '#f59f00';
  circle(ctx, 12, 12, 9.5);
  ctx.fill();

  ctx.fillStyle = '#ffe066';
  circle(ctx, 12, 12, 7.5);
  ctx.fill();

  ctx.fillStyle = '#e67700';
  starPath(ctx, 12, 12, 5, 5.2, 2.4);
  ctx.fill();

  ctx.fillStyle = '#fff9db';
  circle(ctx, 8.5, 8, 1.8);
  ctx.fill();
}

function drawShard(ctx: Ctx): void {
  ctx.clearRect(0, 0, 26, 26);
  // Collectible Golden-Rainbow Vinyl Record Disc!
  ctx.fillStyle = '#ffffff';
  circle(ctx, 13, 13, 12);
  ctx.fill();

  ctx.fillStyle = '#241b4d';
  circle(ctx, 13, 13, 10.5);
  ctx.fill();

  // Iridescent vinyl sheen arcs
  ctx.strokeStyle = '#38d9a9';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(13, 13, 8, 0.2, 1.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(13, 13, 8, 3.3, 4.3);
  ctx.stroke();

  // Hot-pink & gold center record label
  ctx.fillStyle = '#ff6b9d';
  circle(ctx, 13, 13, 4.8);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  circle(ctx, 13, 13, 2);
  ctx.fill();
}

function drawRelay(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  // Iridescent Encore Star-Bubble!
  ctx.fillStyle = 'rgba(102, 217, 232, 0.28)';
  circle(ctx, 14, 14, 12.5);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  circle(ctx, 14, 14, 11.5);
  ctx.stroke();

  ctx.strokeStyle = '#38d9a9';
  ctx.lineWidth = 1.5;
  circle(ctx, 14, 14, 9.8);
  ctx.stroke();

  // Bright 5-point star inside the bubble!
  ctx.fillStyle = '#ffd43b';
  starPath(ctx, 14, 14, 5, 7, 3.2);
  ctx.fill();

  // Bubble shine
  ctx.fillStyle = '#ffffff';
  circle(ctx, 9, 8.5, 2.2);
  ctx.fill();
}

function drawCheckpoint(ctx: Ctx, active: boolean): void {
  ctx.clearRect(0, 0, 32, 48);
  // Cute Retro Stage Microphone / Jukebox Beacon!
  ctx.fillStyle = '#3b1847';
  rounded(ctx, 4, 40, 24, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#e9ecef';
  ctx.fillRect(14, 16, 4, 25);

  // Mic / Speaker head
  ctx.fillStyle = '#ffffff';
  circle(ctx, 16, 12, 10);
  ctx.fill();
  ctx.fillStyle = active ? '#38d9a9' : '#868e96';
  circle(ctx, 16, 12, 8.2);
  ctx.fill();

  // Cute star or heart emblem inside
  ctx.fillStyle = active ? '#fff9db' : '#dee2e6';
  starPath(ctx, 16, 12, 5, 5, 2.3);
  ctx.fill();
}

function drawCipherKey(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  // Toy-Block Sticker Badge
  ctx.fillStyle = '#ffffff';
  rounded(ctx, 2, 2, 24, 24, 7);
  ctx.fill();
  ctx.fillStyle = '#ff922b';
  rounded(ctx, 4, 4, 20, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  starPath(ctx, 14, 14, 5, 7, 3.2);
  ctx.fill();
}

function drawCipherGate(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // Velvet Stage Curtain / Candy-Striped Ribbon Barrier!
  ctx.fillStyle = '#ffd43b';
  rounded(ctx, 3, 0, 26, 11, 4);
  ctx.fill();
  rounded(ctx, 3, 85, 26, 11, 4);
  ctx.fill();

  // Shimmering stage laser-ribbons
  ctx.fillStyle = 'rgba(255, 77, 109, 0.45)';
  ctx.fillRect(8, 11, 16, 74);
  ctx.fillStyle = '#ff6b9d';
  ctx.fillRect(12, 11, 3, 74);
  ctx.fillRect(17, 11, 3, 74);

  // Cute Padlock Star Medallion in center
  ctx.fillStyle = '#ffffff';
  rounded(ctx, 6, 36, 20, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#5f3dc4';
  rounded(ctx, 8, 38, 16, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd43b';
  starPath(ctx, 16, 48, 5, 5.5, 2.5);
  ctx.fill();
}

function drawLaserEmitter(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // Toy Synth Speaker Cannon
  ctx.fillStyle = '#ffffff';
  rounded(ctx, 3, 3, 26, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#3b1847';
  rounded(ctx, 5, 5, 22, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#ff4d6d';
  circle(ctx, 16, 16, 6.5);
  ctx.fill();
  ctx.fillStyle = '#fff0f6';
  circle(ctx, 16, 16, 2.8);
  ctx.fill();
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // Grand Carnival Finish Flagpole with Star Topper & Checkered Pennant!
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(12, 10, 7, 86);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(13, 10, 5, 86);

  // Golden star topper
  ctx.fillStyle = '#ffffff';
  starPath(ctx, 15.5, 8, 5, 7.5, 3.5);
  ctx.fill();
  ctx.fillStyle = '#ff922b';
  starPath(ctx, 15.5, 8, 5, 6, 2.8);
  ctx.fill();

  // Cheerful waving carnival pennant flag
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.moveTo(19, 13);
  ctx.lineTo(32, 22);
  ctx.lineTo(19, 31);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.moveTo(19, 13);
  ctx.lineTo(26, 17.5);
  ctx.lineTo(19, 22);
  ctx.closePath();
  ctx.fill();
}

/* ------------------------------------------- Characters & Critters */

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // "DJ Boombox" — smiling retro boombox buddy with bouncing antenna & speaker cheeks!
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 8);
  ctx.lineTo(20, 2);
  ctx.stroke();
  ctx.fillStyle = '#ff6b9d';
  circle(ctx, 20, 2.5, 2.2);
  ctx.fill();

  // Carry handle
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  rounded(ctx, 9, 5, 14, 5, 2);
  ctx.stroke();

  // White sticker outline + teal boombox body
  ctx.fillStyle = '#ffffff';
  rounded(ctx, 3, 8, 26, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#22b8cf';
  rounded(ctx, 4.5, 9.5, 23, 17, 5);
  ctx.fill();

  // Cute glowing face screen in center
  ctx.fillStyle = '#181433';
  rounded(ctx, 7, 12, 18, 11, 3.5);
  ctx.fill();

  // Happy ^ ^ eyes + rosy cheeks!
  ctx.fillStyle = '#63e6be';
  circle(ctx, 12, 17, 2);
  ctx.fill();
  circle(ctx, 20, 17, 2);
  ctx.fill();
  ctx.fillStyle = '#ff8787';
  circle(ctx, 9.5, 19.5, 1.3);
  ctx.fill();
  circle(ctx, 22.5, 19.5, 1.3);
  ctx.fill();

  // Little dancing sneakers
  ctx.fillStyle = '#ff6b9d';
  rounded(ctx, 7, 27, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 19, 27, 6, 4, 2);
  ctx.fill();
}

function drawWalker(ctx: Ctx): void {
  // "Fuzz-Bop" — adorable grumpy marshmallow-plum critter with cute horns & rosy cheeks!
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 29 - h;

    // Tiny golden horns
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.moveTo(ox + 9, top + 3);
    ctx.lineTo(ox + 6, top - 3);
    ctx.lineTo(ox + 13, top + 1);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ox + 23, top + 3);
    ctx.lineTo(ox + 26, top - 3);
    ctx.lineTo(ox + 19, top + 1);
    ctx.fill();

    // White sticker rim
    ctx.fillStyle = '#ffffff';
    rounded(ctx, ox + 5, top - 1, 22, h + 2, 9);
    ctx.fill();

    // Berry-plum body
    ctx.fillStyle = '#9c36b5';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.fillStyle = '#da77f2';
    rounded(ctx, ox + 8, top + 2, 16, 6, 4);
    ctx.fill();

    // Big expressive googly eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 12, top + 8.5, 3.4);
    ctx.fill();
    circle(ctx, ox + 20, top + 8.5, 3.4);
    ctx.fill();
    ctx.fillStyle = '#241b4d';
    circle(ctx, ox + 12.6, top + 9, 1.6);
    ctx.fill();
    circle(ctx, ox + 20.6, top + 9, 1.6);
    ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = '#ff8787';
    circle(ctx, ox + 9, top + 12, 1.4);
    ctx.fill();
    circle(ctx, ox + 23, top + 12, 1.4);
    ctx.fill();

    // Bouncy sneakers
    ctx.fillStyle = '#ff6b9d';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

function drawDrone(ctx: Ctx): void {
  // "Vinyl-Bee" — cute hovering turntable UFO critter with fluttering candy wings!
  ctx.clearRect(0, 0, 64, 32);
  const drawFrame = (ox: number, wingLift: number) => {
    // Fluttering translucent mint wings
    ctx.fillStyle = '#99e9f2';
    rounded(ctx, ox + 1, 8 + wingLift, 10, 6, 3);
    ctx.fill();
    rounded(ctx, ox + 21, 8 + wingLift, 10, 6, 3);
    ctx.fill();

    // White sticker rim + coral-berry UFO saucer body
    ctx.fillStyle = '#ffffff';
    rounded(ctx, ox + 5, 7, 22, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    rounded(ctx, ox + 6.5, 8.5, 19, 14, 7);
    ctx.fill();

    // Cute dark visor with glowing golden eyes
    ctx.fillStyle = '#241b4d';
    rounded(ctx, ox + 9, 11, 14, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    circle(ctx, ox + 13, 14.5, 1.8);
    ctx.fill();
    circle(ctx, ox + 19, 14.5, 1.8);
    ctx.fill();

    // Bottom musical note glow
    ctx.fillStyle = '#ffd43b';
    circle(ctx, ox + 16, 25, 2.5);
    ctx.fill();
  };
  drawFrame(0, 0);
  drawFrame(32, -3);
}

function drawHero(ctx: Ctx): void {
  // "PIP THE CASSETTE-CAT" — cream-white kitty bot with cat-ear headphones,
  // big glossy eyes, rosy cheeks, and a fluttering coral-gold cassette ribbon scarf!
  const bodyCream = '#fff9f2';
  const bodyShade = '#ffe3e3';
  const headphoneBand = '#38d9a9';
  const earPink = '#ff6b9d';
  const scarf = '#ff4d6d';
  const scarfTip = '#ffd43b';
  const shoe = '#5f3dc4';
  const ink = '#241b4d';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    const bob = isRun && phase % 2 === 1 ? 1 : 0;
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // Fluttering rainbow ribbon tail behind Pip
    ctx.fillStyle = scarf;
    const tailWave = isRun && phase % 2 === 0 ? -1 : 1;
    rounded(ctx, ox + 3, 17 + bob + tailWave, 7, 3.5, 1.5);
    ctx.fill();
    ctx.fillStyle = scarfTip;
    ctx.fillRect(ox + 2, 18 + bob + tailWave, 3, 2);

    // Bouncy purple sneakers
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4.5, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4.5, 2);
    ctx.fill();

    // Cute cat ears on top!
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(ox + 8, 9 + bob);
    ctx.lineTo(ox + 9, 2 + bob);
    ctx.lineTo(ox + 14, 7 + bob);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ox + 24, 9 + bob);
    ctx.lineTo(ox + 23, 2 + bob);
    ctx.lineTo(ox + 18, 7 + bob);
    ctx.fill();

    // Inner pink cat ears
    ctx.fillStyle = earPink;
    ctx.beginPath();
    ctx.moveTo(ox + 9.5, 8 + bob);
    ctx.lineTo(ox + 10, 3.8 + bob);
    ctx.lineTo(ox + 13, 7 + bob);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ox + 22.5, 8 + bob);
    ctx.lineTo(ox + 22, 3.8 + bob);
    ctx.lineTo(ox + 19, 7 + bob);
    ctx.fill();

    // Rounded kitty body with crisp dark-indigo sticker outline
    ctx.fillStyle = ink;
    rounded(ctx, ox + 7, 6 + bob, 18, 21, 7);
    ctx.fill();

    ctx.fillStyle = bodyCream;
    rounded(ctx, ox + 8, 7 + bob, 16, 19, 6);
    ctx.fill();

    ctx.fillStyle = bodyShade;
    rounded(ctx, ox + 8, 20 + bob, 16, 6, 5);
    ctx.fill();

    // Mint-cyan headphone arch & side earcups!
    ctx.strokeStyle = headphoneBand;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox + 16, 12 + bob, 8.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.fillStyle = headphoneBand;
    rounded(ctx, ox + 5.5, 10 + bob, 3.5, 6, 1.5);
    ctx.fill();
    rounded(ctx, ox + 23, 10 + bob, 3.5, 6, 1.5);
    ctx.fill();

    // Cozy coral ribbon scarf
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 8, 17.5 + bob, 16, 3.8, 2);
    ctx.fill();

    // Tiny cassette window detail on tummy
    ctx.fillStyle = '#38d9a9';
    rounded(ctx, ox + 12, 22 + bob, 8, 3, 1);
    ctx.fill();

    // Expressive glossy eyes + rosy cheeks!
    if (hurt) {
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 1.6;
      [13, 20].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 1.6, 11.2 + bob);
        ctx.lineTo(ox + x + 1.6, 14.4 + bob);
        ctx.moveTo(ox + x + 1.6, 11.2 + bob);
        ctx.lineTo(ox + x - 1.6, 14.4 + bob);
        ctx.stroke();
      });
    } else {
      // Big dark glossy eyes with white sparkle highlights
      ctx.fillStyle = ink;
      circle(ctx, ox + 13, 12.8 + bob, 2.3);
      ctx.fill();
      circle(ctx, ox + 20, 12.8 + bob, 2.3);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      circle(ctx, ox + 12.3, 12 + bob, 0.9);
      ctx.fill();
      circle(ctx, ox + 19.3, 12 + bob, 0.9);
      ctx.fill();

      // Rosy pink cheeks
      ctx.fillStyle = '#ff8787';
      circle(ctx, ox + 10.2, 15 + bob, 1.4);
      ctx.fill();
      circle(ctx, ox + 22.4, 15 + bob, 1.4);
      ctx.fill();

      // Tiny happy cat mouth 'w'
      ctx.fillStyle = ink;
      ctx.fillRect(ox + 15.5, 14.4 + bob, 2, 1.2);
    }

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.tileCyberFill, 32, 32, drawCyberFill);
  makeCanvas(scene, TEX.tileCyberTop, 32, 32, drawCyberTop);
  makeCanvas(scene, TEX.tileCyberOneway, 32, 32, drawCyberOneway);
  makeCanvas(scene, TEX.holoCursorTile, 32, 32, drawHoloCursorTile);
  makeCanvas(scene, TEX.cursorFloatTile, 32, 32, drawCursorFloatTile);
  makeCanvas(scene, TEX.heartFull, 18, 18, (ctx) => drawPixelHeart(ctx, true));
  makeCanvas(scene, TEX.heartEmpty, 18, 18, (ctx) => drawPixelHeart(ctx, false));
  makeCanvas(scene, TEX.scanlines, 4, 4, drawScanlines);
  makeCanvas(scene, TEX.tilePhaseA, 32, 32, (ctx) =>
    drawPhaseSolid(ctx, '#22b8cf', '#99e9f2', '#0b7285', false),
  );
  makeCanvas(scene, TEX.tilePhaseAGhost, 32, 32, (ctx) => drawPhaseGhost(ctx, '#66d9e8'));
  makeCanvas(scene, TEX.tilePhaseB, 32, 32, (ctx) =>
    drawPhaseSolid(ctx, '#ff922b', '#ffe066', '#d9480f', true),
  );
  makeCanvas(scene, TEX.tilePhaseBGhost, 32, 32, (ctx) => drawPhaseGhost(ctx, '#ffc078'));
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.shard, 26, 26, drawShard);
  makeCanvas(scene, TEX.relay, 28, 28, drawRelay);
  makeCanvas(scene, TEX.checkpoint, 32, 48, (ctx) => drawCheckpoint(ctx, false));
  makeCanvas(scene, TEX.checkpointActive, 32, 48, (ctx) => drawCheckpoint(ctx, true));
  makeCanvas(scene, TEX.cipherKey, 28, 28, drawCipherKey);
  makeCanvas(scene, TEX.cipherGate, 32, 96, drawCipherGate);
  makeCanvas(scene, TEX.laserEmitter, 32, 32, drawLaserEmitter);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.drone, 64, 32, drawDrone);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });
  makeCanvas(scene, TEX.starParticle, 14, 14, (ctx) => {
    ctx.fillStyle = '#ffffff';
    starPath(ctx, 7, 7, 5, 6.5, 3);
    ctx.fill();
  });
  makeCanvas(scene, TEX.confetti, 10, 6, (ctx) => {
    ctx.fillStyle = '#ffffff';
    rounded(ctx, 0, 0, 10, 6, 2);
    ctx.fill();
  });

  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);
  addStripFrames(scene, TEX.walker, 2, 32);
  addStripFrames(scene, TEX.drone, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
