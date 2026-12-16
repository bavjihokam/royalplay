// Generates crisp branded RoyalPlay PNG icons for Android PWA without external native deps
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generatePng(size, maskable = false) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const pad = maskable ? size * 0.16 : size * 0.06;
  const radius = size / 2 - pad;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter byte
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Base RoyalPlay dark background #101318 -> #191F29 gradient
      const t = (x + y) / (2 * size);
      let r = Math.round(16 + t * 14);
      let g = Math.round(19 + t * 18);
      let b = Math.round(24 + t * 24);
      let a = 255;

      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Outer green-blue luminous ring
      if (Math.abs(dist - radius * 0.88) < size * 0.045) {
        const ringMix = (dx / radius + 1) / 2;
        r = Math.round(24 * (1 - ringMix) + 39 * ringMix);
        g = Math.round(185 * (1 - ringMix) + 117 * ringMix);
        b = Math.round(120 * (1 - ringMix) + 232 * ringMix);
      } else if (dist < radius * 0.82) {
        // Inner dark navy badge #191F29
        r = 25;
        g = 31;
        b = 41;
      }

      // Stylized Crown + Bolt emblem in center (RoyalPlay)
      const nx = (x - cx) / (radius * 0.65);
      const ny = (y - cy) / (radius * 0.65);

      const inCrownBase = ny > 0.18 && ny < 0.42 && Math.abs(nx) < 0.62;
      const inLeftPeak =
        ny >= -0.35 &&
        ny <= 0.22 &&
        nx >= -0.62 &&
        nx <= -0.18 &&
        ny >= -0.35 + Math.abs(nx + 0.45) * 1.6;
      const inMidPeak =
        ny >= -0.52 &&
        ny <= 0.22 &&
        Math.abs(nx) <= 0.34 &&
        ny >= -0.52 + Math.abs(nx) * 1.9;
      const inRightPeak =
        ny >= -0.35 &&
        ny <= 0.22 &&
        nx >= 0.18 &&
        nx <= 0.62 &&
        ny >= -0.35 + Math.abs(nx - 0.45) * 1.6;

      if (inCrownBase || inLeftPeak || inMidPeak || inRightPeak) {
        r = 24;
        g = 185;
        b = 120;
      }

      // Accent blue gem on center peak
      if (Math.hypot(nx, ny + 0.56) < 0.11) {
        r = 39;
        g = 117;
        b = 232;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = path.join(__dirname, "..", "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(path.join(outDir, "icon-192.png"), generatePng(192, false));
fs.writeFileSync(path.join(outDir, "icon-512.png"), generatePng(512, false));
fs.writeFileSync(path.join(outDir, "icon-maskable-512.png"), generatePng(512, true));
fs.writeFileSync(path.join(outDir, "apple-touch-icon.png"), generatePng(180, false));
console.log("Generated RoyalPlay PWA PNG icons in public/icons/");
