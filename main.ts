// THE WORLD IN ONE PICTURE — Friday 4 December 2026
// A program that draws one page summing up the world's news of
// Friday 4 December 2026 and writes it as a PNG.
// Node standard library only. Deterministic: same bytes every run.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------- font
// A 5x7 bitmap font, drawn by hand for this entry. Each glyph is seven
// rows of five pixels. Only the characters the page needs are included.

const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", ".#.##", "#..##"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "€": [".###.", "#....", "#####", "#....", "#####", "#....", ".###."],
  "•": [".....", ".....", ".....", ".###.", ".###.", ".....", "....."],
};

// ---------------------------------------------------------------- png
// Minimal PNG writer: CRC32 by hand, zlib from the standard library.

const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(w: number, h: number, rgb: Uint8Array): Uint8Array {
  // Per-row filter: pick None or Up by the usual signed-byte heuristic.
  const stride = w * 3;
  const raw = new Uint8Array(h * (stride + 1));
  let prev: Uint8Array | null = null;
  for (let y = 0; y < h; y++) {
    const row = rgb.subarray(y * stride, (y + 1) * stride);
    const at = y * (stride + 1);
    let bestType = 0;
    let bestScore = Infinity;
    let best: Uint8Array = row;
    for (const type of [0, 2]) {
      const cand = new Uint8Array(stride);
      let score = 0;
      for (let i = 0; i < stride; i++) {
        const up = prev ? prev[i] : 0;
        const v = type === 0 ? row[i] : (row[i] - up) & 0xff;
        cand[i] = v;
        score += Math.abs(v < 128 ? v : v - 256);
      }
      if (score < bestScore) {
        bestScore = score;
        bestType = type;
        best = cand;
      }
    }
    raw[at] = bestType;
    raw.set(best, at + 1);
    prev = row;
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

// ---------------------------------------------------------------- canvas

type RGB = [number, number, number];

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = cy - r; yy <= cy + r; yy++)
    for (let xx = cx - r; xx <= cx + r; xx++) {
      const dx = xx - cx;
      const dy = yy - cy;
      if (dx * dx + dy * dy <= r * r) setPx(xx, yy, c);
    }
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB, thick = 2): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    fillRect(x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick, c);
  }
}

function ring(cx: number, cy: number, r: number, c: RGB, thick = 2): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    fillRect(
      Math.round(cx + r * Math.cos(rad)) - Math.floor(thick / 2),
      Math.round(cy + r * Math.sin(rad)) - Math.floor(thick / 2),
      thick,
      thick,
      c,
    );
  }
}

// ---------------------------------------------------------------- text

function drawChar(ch: string, x: number, y: number, s: number, c: RGB, bold: boolean): void {
  const g = GLYPHS[ch] ?? GLYPHS["?"];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (g[r][col] === "#") {
        fillRect(x + col * s, y + r * s, s, s, c);
        if (bold) fillRect(x + col * s + Math.max(1, s - 1), y + r * s, 1, s, c);
      }
}

function textWidth(text: string, s: number): number {
  return text.length * 6 * s - s;
}

function drawText(text: string, x: number, y: number, s: number, c: RGB, bold = false): number {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    drawChar(ch, cx, y, s, c, bold);
    cx += 6 * s;
  }
  return cx;
}

function drawTextCentered(text: string, y: number, s: number, c: RGB, bold = false): void {
  const w = textWidth(text, s);
  drawText(text, Math.round((W - w) / 2), y, s, c, bold);
}

// Greedy word wrap: returns lines that fit maxChars per line.
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur === "" ? word : cur + " " + word;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur !== "") lines.push(cur);
      cur = word;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

function drawWrapped(
  text: string,
  x: number,
  y: number,
  s: number,
  maxChars: number,
  c: RGB,
  lineGap = 2,
  bold = false,
  maxLines = 99,
): number {
  const lines = wrap(text, maxChars).slice(0, maxLines);
  lines.forEach((ln, i) => drawText(ln, x, y + i * (7 * s + lineGap), s, c, bold));
  return lines.length;
}

// ---------------------------------------------------------------- palette

const PAPER: RGB = [246, 241, 227];
const CARD: RGB = [255, 253, 244];
const NAVY: RGB = [18, 36, 72];
const INK: RGB = [26, 30, 40];
const RED: RGB = [176, 44, 36];
const GOLD: RGB = [196, 148, 10];
const SLATE: RGB = [88, 96, 112];
const SKY: RGB = [174, 205, 228];
const SEA: RGB = [64, 110, 150];
const SAND: RGB = [226, 205, 160];

// ---------------------------------------------------------------- scenes
// Small vector scenes for the three hero panels, drawn in a box.

function sceneChart(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  // skyline silhouette
  const base = y + h - 26;
  const bars: Array<[number, number]> = [
    [0, 46], [34, 70], [70, 54], [104, 88], [140, 62], [176, 96], [214, 58], [248, 76], [282, 50],
  ];
  for (const [bx, bh] of bars) fillRect(x + bx, base - bh, 30, bh, [38, 60, 104]);
  // falling chart line
  const pts: Array<[number, number]> = [
    [8, 26], [52, 34], [96, 30], [140, 52], [184, 66], [228, 96], [272, 118], [310, 148],
  ];
  for (let i = 0; i + 1 < pts.length; i++)
    line(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1], [255, 96, 80], 4);
  // arrow head at the end
  const [ax, ay] = [x + 310, y + 148];
  line(ax, ay, ax - 16, ay - 2, [255, 96, 80], 4);
  line(ax, ay, ax - 4, ay - 15, [255, 96, 80], 4);
  fillRect(x, base, w, 3, GOLD);
}

function sceneKyiv(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [30, 38, 66]);
  // buildings
  const base = y + h - 18;
  const bars: Array<[number, number, number]> = [
    [6, 34, 64], [48, 26, 92], [82, 40, 52], [130, 30, 104], [168, 44, 70], [220, 28, 88], [256, 38, 58], [300, 22, 44],
  ];
  for (const [bx, bw, bh] of bars) {
    fillRect(x + bx, base - bh, bw, bh, [52, 62, 92]);
    for (let wy = base - bh + 8; wy < base - 8; wy += 12)
      for (let wx = x + bx + 5; wx < x + bx + bw - 6; wx += 9)
        if ((wx * 7 + wy * 13) % 5 !== 0) fillRect(wx, wy, 4, 5, [240, 200, 90]);
  }
  // missile trails
  line(x + 40, y + 8, x + 150, y + 74, [255, 170, 60], 3);
  line(x + 96, y + 4, x + 196, y + 66, [255, 170, 60], 3);
  line(x + 210, y + 10, x + 268, y + 58, [255, 170, 60], 3);
  // explosion flash
  const ex = x + 196;
  const ey = y + 70;
  fillCircle(ex, ey, 13, [255, 120, 50]);
  fillCircle(ex, ey, 7, [255, 210, 110]);
  for (let a = 0; a < 360; a += 45) {
    const rad = (a * Math.PI) / 180;
    line(ex, ey, ex + Math.round(22 * Math.cos(rad)), ey + Math.round(22 * Math.sin(rad)), [255, 150, 60], 3);
  }
  fillRect(x, base, w, 3, [90, 100, 130]);
}

function sceneHormuz(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  fillCircle(x + w - 52, y + 30, 16, [250, 205, 90]);
  // far shore
  fillRect(x, y + 62, w, 14, SAND);
  fillRect(x, y + 58, 90, 8, SAND);
  fillRect(x + w - 120, y + 56, 120, 10, SAND);
  // sea
  fillRect(x, y + 76, w, h - 76, SEA);
  for (let i = 0; i < 9; i++) {
    const wy = y + 92 + i * 11;
    fillRect(x + ((i * 47) % 240) + 8, wy, 34, 3, [120, 165, 200]);
  }
  // tanker: hull, deck, bridge, tanks
  const sx = x + 58;
  const sy = y + 108;
  fillRect(sx, sy, 210, 20, [40, 44, 52]);
  fillRect(sx + 8, sy + 20, 194, 6, [120, 40, 36]);
  fillRect(sx + 12, sy - 12, 150, 12, [200, 90, 50]);
  fillRect(sx + 170, sy - 26, 26, 26, [235, 235, 230]);
  fillRect(sx + 178, sy - 34, 10, 8, [60, 60, 66]);
  for (let i = 0; i < 4; i++) fillCircle(sx + 34 + i * 34, sy - 6, 6, [160, 60, 44]);
  // a mine in the water, ahead of the ship
  fillCircle(x + w - 62, y + 118, 10, [30, 32, 38]);
  for (let a = 0; a < 360; a += 60) {
    const rad = (a * Math.PI) / 180;
    line(
      x + w - 62, y + 118,
      x + w - 62 + Math.round(15 * Math.cos(rad)),
      y + 118 + Math.round(15 * Math.sin(rad)),
      [30, 32, 38], 3,
    );
  }
}

// ---------------------------------------------------------------- icons
// Tiny pictograms drawn in a 28x28 box at (x, y), in one colour.

function icon(kind: string, x: number, y: number, c: RGB): void {
  const cx = x + 14;
  const cy = y + 14;
  switch (kind) {
    case "wave": // sea / rescue boat
      line(x + 3, y + 20, x + 25, y + 20, c, 3);
      line(x + 6, y + 20, x + 9, y + 25, c, 3);
      line(x + 22, y + 20, x + 19, y + 25, c, 3);
      fillRect(x + 12, y + 8, 4, 12, c);
      line(x + 16, y + 9, x + 24, y + 14, c, 2);
      line(x + 16, y + 9, x + 16, y + 15, c, 2);
      break;
    case "blast":
      fillCircle(cx, cy, 5, c);
      for (let a = 0; a < 360; a += 45) {
        const rad = (a * Math.PI) / 180;
        line(cx, cy, cx + Math.round(12 * Math.cos(rad)), cy + Math.round(12 * Math.sin(rad)), c, 3);
      }
      break;
    case "phone":
      fillRect(x + 9, y + 3, 10, 22, c);
      fillRect(x + 12, y + 20, 4, 3, PAPER);
      break;
    case "coin":
      ring(cx, cy, 11, c, 3);
      drawText("$", x + 9, y + 7, 2, c, true);
      break;
    case "medal":
      fillCircle(cx, cy + 5, 8, c);
      line(x + 9, y + 3, x + 12, y + 10, c, 3);
      line(x + 19, y + 3, x + 16, y + 10, c, 3);
      break;
    case "flag":
      fillRect(x + 7, y + 3, 3, 22, c);
      fillRect(x + 10, y + 3, 14, 9, c);
      break;
    case "church":
      fillRect(x + 12, y + 2, 4, 8, c);
      fillRect(x + 10, y + 5, 8, 3, c);
      fillRect(x + 6, y + 12, 16, 13, c);
      line(x + 4, y + 12, cx, y + 6, c, 3);
      line(x + 24, y + 12, cx, y + 6, c, 3);
      break;
    case "tent":
      line(x + 3, y + 24, cx, y + 5, c, 3);
      line(x + 25, y + 24, cx, y + 5, c, 3);
      line(cx, y + 14, cx, y + 24, c, 2);
      line(x + 3, y + 24, x + 25, y + 24, c, 3);
      break;
    case "shield":
      line(x + 6, y + 4, x + 22, y + 4, c, 3);
      line(x + 6, y + 4, x + 8, y + 18, c, 3);
      line(x + 22, y + 4, x + 20, y + 18, c, 3);
      line(x + 8, y + 18, cx, y + 25, c, 3);
      line(x + 20, y + 18, cx, y + 25, c, 3);
      fillCircle(cx, cy, 3, c);
      break;
    case "chat":
      fillRect(x + 4, y + 6, 20, 12, c);
      line(x + 9, y + 18, x + 9, y + 24, c, 3);
      fillRect(x + 7, y + 10, 14, 2, PAPER);
      fillRect(x + 7, y + 14, 9, 2, PAPER);
      break;
    case "peak":
      line(x + 2, y + 24, x + 11, y + 9, c, 3);
      line(x + 11, y + 9, x + 17, y + 17, c, 3);
      line(x + 17, y + 17, x + 21, y + 11, c, 3);
      line(x + 21, y + 11, x + 26, y + 24, c, 3);
      break;
    case "truck":
      fillRect(x + 3, y + 11, 13, 9, c);
      fillRect(x + 16, y + 14, 6, 6, c);
      fillCircle(x + 8, y + 22, 3, c);
      fillCircle(x + 19, y + 22, 3, c);
      break;
    case "box":
      fillRect(x + 5, y + 10, 18, 12, c);
      line(x + 3, y + 10, cx, y + 4, c, 3);
      line(x + 25, y + 10, cx, y + 4, c, 3);
      fillRect(x + 12, y + 14, 4, 5, PAPER);
      break;
    case "sun":
      fillCircle(cx, cy, 6, c);
      for (let a = 0; a < 360; a += 45) {
        const rad = (a * Math.PI) / 180;
        line(
          cx + Math.round(9 * Math.cos(rad)), cy + Math.round(9 * Math.sin(rad)),
          cx + Math.round(13 * Math.cos(rad)), cy + Math.round(13 * Math.sin(rad)), c, 3,
        );
      }
      break;
    case "dome":
      line(x + 3, y + 24, x + 25, y + 24, c, 3);
      line(x + 5, y + 24, x + 5, y + 13, c, 3);
      line(x + 12, y + 24, x + 12, y + 13, c, 3);
      line(x + 19, y + 24, x + 19, y + 13, c, 3);
      line(x + 3, y + 13, x + 25, y + 13, c, 3);
      fillCircle(cx, y + 8, 5, c);
      break;
    case "leaf":
      fillCircle(x + 12, y + 15, 8, c);
      line(x + 8, y + 22, x + 22, y + 6, c, 2);
      break;
    case "cloud":
      fillCircle(x + 10, y + 17, 6, c);
      fillCircle(x + 17, y + 13, 7, c);
      fillCircle(x + 20, y + 18, 5, c);
      fillRect(x + 5, y + 17, 19, 5, c);
      break;
    case "sign": // strike placard
      fillRect(x + 4, y + 3, 20, 12, c);
      fillRect(x + 8, y + 7, 12, 2, PAPER);
      fillRect(x + 8, y + 11, 9, 2, PAPER);
      fillRect(x + 12, y + 15, 4, 10, c);
      break;
    case "ball":
      ring(cx, cy, 11, c, 3);
      fillCircle(cx, cy, 3, c);
      line(cx, cy, cx, y + 4, c, 2);
      line(cx, cy, x + 23, y + 19, c, 2);
      line(cx, cy, x + 5, y + 19, c, 2);
      break;
    case "glove": // boxing glove-ish: rounded fist
      fillCircle(x + 13, y + 12, 8, c);
      fillRect(x + 7, y + 16, 13, 8, c);
      fillRect(x + 7, y + 21, 13, 2, PAPER);
      break;
    case "play": // screen / video
      fillRect(x + 4, y + 5, 20, 15, c);
      line(x + 12, y + 9, x + 12, y + 16, PAPER, 3);
      line(x + 12, y + 9, x + 19, y + 12, PAPER, 3);
      line(x + 12, y + 16, x + 19, y + 12, PAPER, 3);
      fillRect(x + 10, y + 22, 8, 3, c);
      break;
    case "gavel":
      line(x + 6, y + 22, x + 22, y + 6, c, 3);
      fillRect(x + 15, y + 3, 9, 6, c);
      fillRect(x + 4, y + 24, 12, 3, c);
      break;
    case "moon":
      fillCircle(x + 16, y + 12, 9, c);
      fillCircle(x + 21, y + 8, 8, PAPER);
      fillCircle(x + 8, y + 21, 2, c);
      fillCircle(x + 20, y + 22, 2, c);
      break;
    case "chart":
      line(x + 4, y + 4, x + 4, y + 24, c, 3);
      line(x + 4, y + 24, x + 25, y + 24, c, 3);
      line(x + 7, y + 18, x + 12, y + 12, c, 3);
      line(x + 12, y + 12, x + 17, y + 15, c, 3);
      line(x + 17, y + 15, x + 23, y + 7, c, 3);
      break;
    default: // generic star marker
      fillCircle(cx, cy, 5, c);
      break;
  }
}

// ---------------------------------------------------------------- content
// Every story below happened, or was first reported, on Friday
// 4 December 2026. Headlines are kept short enough to stay legible.

interface Hero {
  tag: string;
  headline: string;
  summary: string;
  scene: (x: number, y: number, w: number, h: number) => void;
}

const HEROES: Hero[] = [
  {
    tag: "NEW YORK • MARKETS",
    headline: "NVIDIA SCARE SINKS AI STOCKS",
    summary:
      "NVIDIA -7.8% ON FILING DELAY REPORT. NASDAQ -2.37%. JOBS MISS; BITCOIN BELOW $50,000.",
    scene: sceneChart,
  },
  {
    tag: "KYIV • UKRAINE WAR",
    headline: "RUSSIAN MISSILES HIT KYIV, KILL 2",
    summary:
      "BALLISTIC MISSILES HIT THE CAPITAL FRIDAY EVENING. SUSPILNE TV HQ DAMAGED; 11 WOUNDED.",
    scene: sceneKyiv,
  },
  {
    tag: "HORMUZ • MIDDLE EAST",
    headline: "TANKERS HIT MINES IN HORMUZ STRAIT",
    summary:
      "IRAN SAYS 3 TANKERS STRUCK MINES. US DESTROYS AN IRANIAN MINE-LAYING SEA DRONE; TALKS OFFERED.",
    scene: sceneHormuz,
  },
];

interface Tile {
  tag: string;
  headline: string;
  iconKind: string;
}

const TILES: Tile[] = [
  { tag: "UKRAINE", headline: "WHALE PUSH FREES 37 TOWNS", iconKind: "flag" },
  { tag: "SAROV", headline: "5 DIE IN NUCLEAR CENTRE BLAST", iconKind: "blast" },
  { tag: "MOSCOW", headline: "KREMLIN FAKE CALL SPARKS ENVOY ROW", iconKind: "phone" },
  { tag: "BRUSSELS", headline: "€1.8BN EU DEFENCE AID TO UKRAINE", iconKind: "coin" },
  { tag: "OSLO", headline: "NOBEL PANEL CHIEF VOTED OUT", iconKind: "medal" },
  { tag: "ROME", headline: "ITALY HALTED BY GENERAL STRIKE", iconKind: "sign" },
  { tag: "VATICAN", headline: "CHURCH GASLIT ABUSE VICTIMS", iconKind: "church" },
  { tag: "BEIRUT", headline: "HEZBOLLAH FANS BLOCK CITY ROADS", iconKind: "flag" },
  { tag: "JERUSALEM", headline: "NETANYAHU UNITY BID REJECTED", iconKind: "chat" },
  { tag: "GAZA", headline: "STORMS FLOOD GAZA TENT CAMPS", iconKind: "tent" },
  { tag: "SAUDI", headline: "HOUTHI MISSILE INTERCEPTED", iconKind: "shield" },
  { tag: "TEHRAN", headline: "PAKISTAN OFFERS IRAN TALKS ROLE", iconKind: "chat" },
  { tag: "DHAKA", headline: "4 SECURITY MEN DIE IN HILLS AMBUSH", iconKind: "peak" },
  { tag: "NEW DELHI", headline: "DELHI REBUTS DHAKA CHARGE", iconKind: "chat" },
  { tag: "SENEGAL", headline: "NAVY SAVES 1,350 MIGRANTS", iconKind: "wave" },
  { tag: "SUDAN", headline: "REPORT: UAE ARMED RSF VIA BERBERA", iconKind: "truck" },
  { tag: "CAPE TOWN", headline: "122 BODIES IN FUNERAL FRAUD PROBE", iconKind: "box" },
  { tag: "ETHIOPIA", headline: "MPS BACK ABIY PATH TO PRESIDENCY", iconKind: "dome" },
  { tag: "SYDNEY", headline: "39C HEATWAVE + FIRE BANS", iconKind: "sun" },
  { tag: "PNG", headline: "MPS VOTE 81-25 NO TO BOUGAINVILLE", iconKind: "box" },
  { tag: "WASH. DC", headline: "DEMOCRATS SEAL 260TH HOUSE SEAT", iconKind: "dome" },
  { tag: "OTTAWA", headline: "CARNEY: CLIMATE GOALS MISSED", iconKind: "leaf" },
  { tag: "WORLD", headline: "BILLIONAIRES TOP 3,000, HOLD $20TN", iconKind: "coin" },
  { tag: "CLIMATE", headline: "RECORD EL NINO TO LAST INTO 2027", iconKind: "cloud" },
];

// ---------------------------------------------------------------- layout

fillRect(0, 0, W, H, PAPER);

// Masthead
fillRect(0, 0, W, 84, NAVY);
drawText("THE WORLD IN ONE PICTURE", 24, 26, 4, [245, 240, 225]);
drawText("ONE DAY • ONE PAGE", 24, 60, 1, GOLD);
const rightNote = "ALL THE NEWS THAT FITS";
drawText(rightNote, W - 24 - textWidth(rightNote, 2), 30, 2, GOLD);
fillRect(0, 84, W, 5, RED);

// Date line
drawTextCentered("FRIDAY 4 DECEMBER 2026", 104, 6, NAVY, true);
drawTextCentered("THE DAY'S NEWS FROM EVERY CONTINENT • 33 STORIES", 152, 2, SLATE);
fillRect(16, 172, W - 32, 2, NAVY);

// Heroes
const heroY = 186;
const heroH = 306;
const heroW = 326;
HEROES.forEach((hero, i) => {
  const x = 16 + i * (heroW + 7);
  fillRect(x, heroY, heroW, heroH, CARD);
  fillRect(x, heroY, heroW, 3, NAVY);
  fillRect(x, heroY + heroH - 3, heroW, 3, NAVY);
  fillRect(x, heroY, 3, heroH, NAVY);
  fillRect(x + heroW - 3, heroY, 3, heroH, NAVY);
  hero.scene(x + 10, heroY + 10, heroW - 20, 150);
  drawText(hero.tag, x + 12, heroY + 168, 2, RED, true);
  drawWrapped(hero.headline, x + 12, heroY + 190, 3, 16, NAVY, 3, true, 2);
  drawWrapped(hero.summary, x + 12, heroY + 244, 2, 25, INK, 1, false, 4);
});

// Grid of tiles
const gridY = 508;
const colW = 162;
const rowH = 103;
const gap = 4;
TILES.forEach((tile, i) => {
  const col = i % 6;
  const row = Math.floor(i / 6);
  const x = 16 + col * (colW + gap);
  const y = gridY + row * (rowH + gap);
  fillRect(x, y, colW, rowH, CARD);
  fillRect(x, y, colW, 2, [210, 200, 170]);
  icon(tile.iconKind, x + 6, y + 6, NAVY);
  drawText(tile.tag, x + 40, y + 12, 2, RED, true);
  drawWrapped(tile.headline, x + 8, y + 42, 2, 12, INK, 2, true, 3);
});

// Footer ticker: six more stories in two rows of three.
interface TickerItem {
  tag: string;
  text: string;
}

const TICKER: TickerItem[] = [
  { tag: "NBA", text: "GIANNIS 29 PTS AS HEAT EDGE WIZARDS 125-121" },
  { tag: "NHL", text: "RANGERS 10, SHARKS 3; AVALANCHE 4, WINGS 0" },
  { tag: "BOXING", text: "ADAM AZIM WINS IBF TITLE ELIMINATOR" },
  { tag: "WEB", text: "TIKTOK PULLS MIGRANT BOAT VIDEOS FOR SENEGAL" },
  { tag: "UK", text: "3 CHARGED IN SHEFFIELD ARMS PLANT PLOT" },
  { tag: "US", text: "EX-NASA MAN ADMITS STEALING MOON ROVER WHEEL" },
];

const WHITE: RGB = [242, 238, 228];

function tickerItem(x: number, y: number, item: TickerItem): void {
  drawText(item.tag, x, y, 2, GOLD, true);
  const off = (item.tag.length + 1) * 12;
  const firstMax = Math.floor((320 - off) / 12);
  const words = item.text.split(" ");
  const lines: string[] = [];
  let cur = "";
  let limit = firstMax;
  for (const word of words) {
    const next = cur === "" ? word : cur + " " + word;
    if (next.length <= limit) {
      cur = next;
    } else {
      lines.push(cur);
      cur = word;
      limit = 26;
    }
  }
  if (cur !== "") lines.push(cur);
  lines.slice(0, 2).forEach((ln, i) => {
    drawText(ln, i === 0 ? x + off : x, y + i * 16, 2, WHITE);
  });
}

fillRect(0, 940, W, 84, NAVY);
fillRect(0, 940, W, 3, RED);
TICKER.forEach((item, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  tickerItem(16 + col * 336, 950 + row * 38, item);
});

// ---------------------------------------------------------------- out

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePng(W, H, px));
