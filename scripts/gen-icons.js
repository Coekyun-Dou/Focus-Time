const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let crc = ~0;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let k = 0; k < 8; k++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function makePng(size) {
  const bytesPerPixel = 4;
  const stride = size * bytesPerPixel;
  const raw = Buffer.alloc((stride + 1) * size);

  const bg = [15, 23, 42];
  const shield = [56, 189, 248];
  const body = [14, 165, 233];

  function setPixel(x, y, rgb) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const offset = y * (stride + 1) + 1 + x * bytesPerPixel;
    raw[offset] = rgb[0];
    raw[offset + 1] = rgb[1];
    raw[offset + 2] = rgb[2];
    raw[offset + 3] = 255;
  }

  function inShield(x, y) {
    const cx = size / 2;
    const shieldTop = size * 0.28;
    const shieldBottom = size * 0.55;
    if (y < shieldTop || y > shieldBottom) return false;
    const t = (y - shieldTop) / (shieldBottom - shieldTop);
    const half = size * 0.23 * (1 - Math.abs(t - 0.4) * 0.6);
    return Math.abs(x - cx) <= half;
  }

  function inBody(x, y) {
    return x >= size * 0.36 && x <= size * 0.64 && y >= size * 0.55 && y <= size * 0.85;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = bg;
      if (inShield(x, y)) color = shield;
      if (inBody(x, y)) color = body;
      const kx = Math.round(size / 2);
      const ky = Math.round(size * 0.68);
      const kr = Math.max(1, Math.round(size * 0.045));
      if ((x - kx) ** 2 + (y - ky) ** 2 <= kr ** 2) color = bg;
      if (Math.abs(x - kx) <= Math.max(1, Math.round(kr * 0.5)) && y >= ky && y <= ky + Math.round(size * 0.12)) {
        color = bg;
      }
      setPixel(x, y, color);
    }
  }

  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = path.join(__dirname, '..', 'src', 'icons');
for (const size of [16, 48, 128]) {
  const png = makePng(size);
  const file = path.join(outDir, `icon${size}.png`);
  fs.writeFileSync(file, png);
  console.log(`Created ${file} (${png.length} bytes)`);
}
