/**
 * 零依赖 QR 编码（byte 模式，版本 1–10，L/M/Q/H）。
 * 固定 mask 0：格式位与掩码一致即可被标准扫码器识别；不追求最小惩罚。
 */

export type KQRCodeLevel = 'L' | 'M' | 'Q' | 'H';

interface RSBlock {
  total: number;
  data: number;
}

// [count, totalCodewords, dataCodewords, ...] 依次为 v1–v10 的 L/M/Q/H
const RS_BLOCK_TABLE: number[][] = [
  [1, 26, 19], [1, 26, 16], [1, 26, 13], [1, 26, 9],
  [1, 44, 34], [1, 44, 28], [1, 44, 22], [1, 44, 16],
  [1, 70, 55], [1, 70, 44], [2, 35, 17], [2, 35, 13],
  [1, 100, 80], [2, 50, 32], [2, 50, 24], [4, 25, 9],
  [1, 134, 108], [2, 67, 43], [2, 33, 15, 2, 34, 16], [2, 33, 11, 2, 34, 12],
  [2, 86, 68], [4, 43, 27], [4, 43, 19], [4, 43, 15],
  [2, 98, 78], [4, 49, 31], [2, 32, 14, 4, 33, 15], [4, 39, 13, 1, 40, 14],
  [2, 121, 97], [2, 60, 38, 2, 61, 39], [4, 40, 18, 2, 41, 19], [4, 40, 14, 2, 41, 15],
  [2, 146, 116], [3, 58, 36, 2, 59, 37], [4, 36, 16, 4, 37, 17], [4, 36, 12, 4, 37, 13],
  [2, 86, 68, 2, 87, 69], [4, 69, 43, 1, 70, 44], [6, 43, 19, 2, 44, 20], [6, 43, 15, 2, 44, 16],
];

const ALIGNMENT_POSITIONS: number[][] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

const VERSION_INFO: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

const FORMAT_INFO: Record<KQRCodeLevel, number> = {
  L: 0x77c4,
  M: 0x5412,
  Q: 0x355f,
  H: 0x1689,
};

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
let gfValue = 1;
for (let i = 0; i < 255; i += 1) {
  GF_EXP[i] = gfValue;
  GF_LOG[gfValue] = i;
  gfValue <<= 1;
  if (gfValue & 0x100) gfValue ^= 0x11d;
}
for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];

function gfMul(a: number, b: number) {
  if (!a || !b) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function generatorPoly(degree: number) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], ecCount: number) {
  const gen = generatorPoly(ecCount);
  const remainder = new Array(ecCount).fill(0);
  for (const byte of data) {
    const factor = byte ^ remainder[0];
    remainder.shift();
    remainder.push(0);
    for (let j = 0; j < ecCount; j += 1) {
      remainder[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return remainder;
}

function blocksFor(version: number, level: KQRCodeLevel): RSBlock[] {
  const raw = RS_BLOCK_TABLE[(version - 1) * 4 + 'LMQH'.indexOf(level)];
  const blocks: RSBlock[] = [];
  for (let i = 0; i < raw.length; i += 3) {
    const count = raw[i];
    const total = raw[i + 1];
    const data = raw[i + 2];
    for (let j = 0; j < count; j += 1) blocks.push({ total, data });
  }
  return blocks;
}

function utf8Bytes(text: string) {
  if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(text));
  return Array.from(unescape(encodeURIComponent(text)), char => char.charCodeAt(0));
}

function dataCapacity(version: number, level: KQRCodeLevel) {
  return blocksFor(version, level).reduce((sum, block) => sum + block.data, 0);
}

function chooseVersion(bytes: number, level: KQRCodeLevel) {
  for (let version = 1; version <= 10; version += 1) {
    const headerBits = 4 + (version >= 10 ? 16 : 8);
    if (dataCapacity(version, level) * 8 >= headerBits + bytes * 8) return version;
  }
  return 0;
}

function makeData(bytes: number[], version: number, level: KQRCodeLevel) {
  const capacity = dataCapacity(version, level);
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  push(4, 4);
  push(bytes.length, version >= 10 ? 16 : 8);
  for (const byte of bytes) push(byte, 8);
  const maxBits = capacity * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0;
    for (let j = 0; j < 8; j += 1) value = (value << 1) | bits[i + j];
    words.push(value);
  }
  let pad = 0xec;
  while (words.length < capacity) {
    words.push(pad);
    pad = pad === 0xec ? 0x11 : 0xec;
  }
  return words;
}

function interleave(words: number[], version: number, level: KQRCodeLevel) {
  const blocks = blocksFor(version, level);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (const block of blocks) {
    const data = words.slice(offset, offset + block.data);
    offset += block.data;
    dataBlocks.push(data);
    ecBlocks.push(rsEncode(data, block.total - block.data));
  }
  const result: number[] = [];
  const maxData = Math.max(...dataBlocks.map(block => block.length));
  for (let i = 0; i < maxData; i += 1) {
    for (const block of dataBlocks) if (i < block.length) result.push(block[i]);
  }
  const maxEc = Math.max(...ecBlocks.map(block => block.length));
  for (let i = 0; i < maxEc; i += 1) {
    for (const block of ecBlocks) if (i < block.length) result.push(block[i]);
  }
  return result;
}

function buildMatrix(version: number, level: KQRCodeLevel, bytes: number[]) {
  const size = version * 4 + 17;
  const modules: Array<Array<boolean | null>> = Array.from({ length: size }, () =>
    new Array<boolean | null>(size).fill(null),
  );

  const setFunction = (row: number, col: number, dark: boolean) => {
    if (row >= 0 && row < size && col >= 0 && col < size) modules[row][col] = dark;
  };

  const finder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const dark =
          (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
          (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        modules[rr][cc] = dark;
      }
    }
  };

  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);

  const positions = ALIGNMENT_POSITIONS[version - 1];
  for (const row of positions) {
    for (const col of positions) {
      if (modules[row]?.[col] !== null) continue;
      for (let r = -2; r <= 2; r += 1) {
        for (let c = -2; c <= 2; c += 1) {
          modules[row + r][col + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1;
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i += 1) {
    if (modules[i][6] === null) modules[i][6] = i % 2 === 0;
    if (modules[6][i] === null) modules[6][i] = i % 2 === 0;
  }

  if (version >= 7) {
    const bits = VERSION_INFO[version];
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >> i) & 1) === 1;
      modules[Math.floor(i / 3)][(i % 3) + size - 11] = dark;
      modules[(i % 3) + size - 11][Math.floor(i / 3)] = dark;
    }
  }

  const format = FORMAT_INFO[level];
  for (let i = 0; i < 15; i += 1) {
    const dark = ((format >> i) & 1) === 1;
    if (i < 6) modules[i][8] = dark;
    else if (i < 8) modules[i + 1][8] = dark;
    else modules[size - 15 + i][8] = dark;

    if (i < 8) modules[8][size - i - 1] = dark;
    else if (i < 9) modules[8][15 - i] = dark;
    else modules[8][15 - i - 1] = dark;
  }
  modules[size - 8][8] = true;

  const data = interleave(makeData(bytes, version, level), version, level);
  let bitIndex = 7;
  let byteIndex = 0;
  let row = size - 1;
  let direction = -1;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (;;) {
      for (let offset = 0; offset < 2; offset += 1) {
        const targetCol = col - offset;
        if (modules[row][targetCol] !== null) continue;
        let dark = byteIndex < data.length
          ? ((data[byteIndex] >>> bitIndex) & 1) === 1
          : false;
        if ((row + targetCol) % 2 === 0) dark = !dark;
        modules[row][targetCol] = dark;
        bitIndex -= 1;
        if (bitIndex < 0) {
          bitIndex = 7;
          byteIndex += 1;
        }
      }
      row += direction;
      if (row < 0 || row >= size) {
        row -= direction;
        direction = -direction;
        break;
      }
    }
  }

  return modules.map(line => line.map(cell => cell === true));
}

export function createQRCode(text: string, level: KQRCodeLevel = 'M') {
  const bytes = utf8Bytes(text);
  const version = chooseVersion(bytes.length, level);
  if (!version) throw new Error('二维码内容过长（当前支持版本 1–10）');
  return buildMatrix(version, level, bytes);
}