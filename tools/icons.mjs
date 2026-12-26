// Custom minimalist receipt + audit checkmark icon for Nebenkosten-Prüfer.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (!len2) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;

      // Document card silhouette (center rectangle with folded/clean top-right corner)
      const inCard = u >= 0.23 && u <= 0.77 && v >= 0.16 && v <= 0.84 && (u + v <= 1.44);
      // 3 crisp receipt lines
      const line1 = u >= 0.31 && u <= 0.65 && Math.abs(v - 0.31) < 0.022;
      const line2 = u >= 0.31 && u <= 0.58 && Math.abs(v - 0.41) < 0.022;
      const line3 = u >= 0.31 && u <= 0.50 && Math.abs(v - 0.51) < 0.022;

      // Circular audit seal at bottom-right of card
      const cx = 0.64, cy = 0.68, cr = 0.145;
      const dSeal = Math.hypot(u - cx, v - cy);
      const inSealRing = dSeal <= cr && dSeal >= cr - 0.032;
      const inSealBg = dSeal < cr - 0.032;

      // Checkmark inside seal
      const dCheck1 = distToSegment(u, v, 0.575, 0.685, 0.625, 0.735);
      const dCheck2 = distToSegment(u, v, 0.625, 0.735, 0.715, 0.630);
      const inCheck = Math.min(dCheck1, dCheck2) < 0.024;

      let color = 0x345747; // Forest green background
      if (inSealRing) {
        color = 0x345747;
      } else if (inSealBg) {
        color = inCheck ? 0xf5f3ec : 0xa3412d; // Terracotta audit seal + off-white check
      } else if (inCard) {
        color = (line1 || line2 || line3) ? 0x345747 : 0xf5f3ec;
      }

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
