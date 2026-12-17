// Pure TypeScript Byte-Mode QR Code Encoder & Crisp SVG Generator (Versions 1..10, ECC Level L)
// Zero external dependencies so teacher Projector -> iPad scanning works reliably even offline.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(deg: number): number[] {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j++) {
      res[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return res;
}

interface QrVersionSpec {
  version: number;
  totalCodewords: number;
  ecPerBlock: number;
  g1Blocks: number;
  g1Data: number;
  g2Blocks: number;
  g2Data: number;
  align: number[];
}

// Level L specs for Versions 1..10 (supports up to 271 bytes — covers any classroom join URL)
const QR_SPECS_L: QrVersionSpec[] = [
  { version: 1, totalCodewords: 26, ecPerBlock: 7, g1Blocks: 1, g1Data: 19, g2Blocks: 0, g2Data: 0, align: [] },
  { version: 2, totalCodewords: 44, ecPerBlock: 10, g1Blocks: 1, g1Data: 34, g2Blocks: 0, g2Data: 0, align: [6, 18] },
  { version: 3, totalCodewords: 70, ecPerBlock: 15, g1Blocks: 1, g1Data: 55, g2Blocks: 0, g2Data: 0, align: [6, 22] },
  { version: 4, totalCodewords: 100, ecPerBlock: 20, g1Blocks: 1, g1Data: 80, g2Blocks: 0, g2Data: 0, align: [6, 26] },
  { version: 5, totalCodewords: 134, ecPerBlock: 26, g1Blocks: 1, g1Data: 108, g2Blocks: 0, g2Data: 0, align: [6, 30] },
  { version: 6, totalCodewords: 172, ecPerBlock: 18, g1Blocks: 2, g1Data: 68, g2Blocks: 0, g2Data: 0, align: [6, 34] },
  { version: 7, totalCodewords: 196, ecPerBlock: 20, g1Blocks: 2, g1Data: 78, g2Blocks: 0, g2Data: 0, align: [6, 22, 38] },
  { version: 8, totalCodewords: 242, ecPerBlock: 24, g1Blocks: 2, g1Data: 97, g2Blocks: 0, g2Data: 0, align: [6, 24, 42] },
  { version: 9, totalCodewords: 292, ecPerBlock: 30, g1Blocks: 2, g1Data: 116, g2Blocks: 0, g2Data: 0, align: [6, 26, 46] },
  { version: 10, totalCodewords: 346, ecPerBlock: 18, g1Blocks: 2, g1Data: 68, g2Blocks: 2, g2Data: 69, align: [6, 28, 50] },
];

function computeBchFormat(data5: number): number {
  let d = data5 << 10;
  const poly = 0x537;
  for (let bit = 14; bit >= 10; bit--) {
    if ((d >> bit) & 1) {
      d ^= poly << (bit - 10);
    }
  }
  return ((data5 << 10) | d) ^ 0x5412;
}

function computeBchVersion(version: number): number {
  let d = version << 12;
  const poly = 0x1f25;
  for (let bit = 17; bit >= 12; bit--) {
    if ((d >> bit) & 1) {
      d ^= poly << (bit - 12);
    }
  }
  return (version << 12) | d;
}

function encodeBytePayload(bytes: Uint8Array): { spec: QrVersionSpec; codewords: Uint8Array } {
  const chosen = QR_SPECS_L.find((s) => {
    const dataCap = s.g1Blocks * s.g1Data + s.g2Blocks * s.g2Data;
    const countBits = s.version <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + bytes.length * 8;
    return neededBits <= dataCap * 8;
  });

  if (!chosen) {
    throw new Error("QR payload exceeds maximum capacity.");
  }

  const totalDataBytes = chosen.g1Blocks * chosen.g1Data + chosen.g2Blocks * chosen.g2Data;
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode: Byte (0100)
  pushBits(0b0100, 4);
  pushBits(bytes.length, chosen.version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }

  // Terminator up to 4 bits
  const maxBits = totalDataBytes * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(totalDataBytes);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
    dataBytes[byteIdx++] = b;
  }

  const padSeq = [0xec, 0x11];
  let padTurn = 0;
  while (byteIdx < totalDataBytes) {
    dataBytes[byteIdx++] = padSeq[padTurn];
    padTurn ^= 1;
  }

  // Split into blocks & compute EC
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let cursor = 0;
  for (let i = 0; i < chosen.g1Blocks; i++) {
    const slice = dataBytes.subarray(cursor, cursor + chosen.g1Data);
    cursor += chosen.g1Data;
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, chosen.ecPerBlock));
  }
  for (let i = 0; i < chosen.g2Blocks; i++) {
    const slice = dataBytes.subarray(cursor, cursor + chosen.g2Data);
    cursor += chosen.g2Data;
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, chosen.ecPerBlock));
  }

  const out = new Uint8Array(chosen.totalCodewords);
  let outIdx = 0;
  const maxDataLen = Math.max(chosen.g1Data, chosen.g2Data);
  for (let col = 0; col < maxDataLen; col++) {
    for (const blk of dataBlocks) {
      if (col < blk.length) out[outIdx++] = blk[col];
    }
  }
  for (let col = 0; col < chosen.ecPerBlock; col++) {
    for (const ec of ecBlocks) {
      out[outIdx++] = ec[col];
    }
  }
  return { spec: chosen, codewords: out };
}

function buildMatrixForMask(
  spec: QrVersionSpec,
  codewords: Uint8Array,
  maskId: number,
): { size: number; modules: Uint8Array } {
  const size = 17 + spec.version * 4;
  const modules = new Uint8Array(size * size);
  const isFunc = new Uint8Array(size * size);

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    modules[r * size + c] = dark ? 1 : 0;
    isFunc[r * size + c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (topR: number, leftC: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const isSep = r === -1 || r === 7 || c === -1 || c === 7;
        const dark =
          !isSep &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setFunc(topR + r, leftC + c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const pts = spec.align;
  for (const ar of pts) {
    for (const ac of pts) {
      if (isFunc[ar * size + ac]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFunc(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Dark module & reserve format strips
  setFunc(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }

  // Version info blocks (v >= 7)
  if (spec.version >= 7) {
    const verBits = computeBchVersion(spec.version);
    for (let i = 0; i < 18; i++) {
      const dark = ((verBits >> i) & 1) === 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setFunc(r, c, dark);
      setFunc(c, r, dark);
    }
  }

  // Zigzag placement
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (isFunc[r * size + c]) continue;
        let dark = false;
        if (bitIndex < totalBits) {
          const b = codewords[bitIndex >> 3];
          dark = ((b >> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex++;
        }
        // Apply mask
        let inv = false;
        switch (maskId) {
          case 0: inv = (r + c) % 2 === 0; break;
          case 1: inv = r % 2 === 0; break;
          case 2: inv = c % 3 === 0; break;
          case 3: inv = (r + c) % 3 === 0; break;
          case 4: inv = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
          case 5: inv = ((r * c) % 2 + ((r * c) % 3)) === 0; break;
          case 6: inv = (((r * c) % 2 + ((r * c) % 3)) % 2) === 0; break;
          default: inv = (((r + c) % 2 + ((r * c) % 3)) % 2) === 0; break;
        }
        modules[r * size + c] = dark !== inv ? 1 : 0;
      }
    }
    upward = !upward;
  }

  // Format info: ECC L = 01
  const fmt = computeBchFormat((0b01 << 3) | maskId);
  for (let i = 0; i < 15; i++) {
    const dark = ((fmt >> i) & 1) === 1;
    // Around top-left
    if (i < 6) setFunc(8, i, dark);
    else if (i === 6) setFunc(8, 7, dark);
    else if (i === 7) setFunc(8, 8, dark);
    else if (i === 8) setFunc(7, 8, dark);
    else setFunc(14 - i, 8, dark);

    // Split top-right & bottom-left
    if (i < 8) setFunc(size - 1 - i, 8, dark);
    else setFunc(8, size - 15 + i, dark);
  }
  setFunc(size - 8, 8, true);

  return { size, modules };
}

function penaltyScore(size: number, m: Uint8Array): number {
  let score = 0;
  // Rule 1: runs of >= 5 same color
  for (let r = 0; r < size; r++) {
    let runColor = m[r * size];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      const val = m[r * size + c];
      if (val === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = val;
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = m[c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      const val = m[r * size + c];
      if (val === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = val;
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = m[r * size + c];
      if (
        m[r * size + c + 1] === v &&
        m[(r + 1) * size + c] === v &&
        m[(r + 1) * size + c + 1] === v
      ) {
        score += 3;
      }
    }
  }
  // Rule 4: dark ratio balance
  let darkCount = 0;
  for (let i = 0; i < m.length; i++) darkCount += m[i];
  const pct = (darkCount * 100) / m.length;
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQrMatrix(text: string): { version: number; size: number; modules: Uint8Array } {
  const bytes = new TextEncoder().encode(String(text || ""));
  const { spec, codewords } = encodeBytePayload(bytes);
  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix: { size: number; modules: Uint8Array } | null = null;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = buildMatrixForMask(spec, codewords, mask);
    const sc = penaltyScore(candidate.size, candidate.modules);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }

  const finalMat = bestMatrix || buildMatrixForMask(spec, codewords, bestMask);
  return {
    version: spec.version,
    size: finalMat.size,
    modules: finalMat.modules,
  };
}

export function renderQrSvg(
  text: string,
  opts?: { sizePx?: number; quietModules?: number; darkColor?: string; lightColor?: string },
): string {
  const { size, modules } = encodeQrMatrix(text);
  const quiet = opts?.quietModules ?? 3;
  const vb = size + quiet * 2;
  const px = opts?.sizePx ?? 168;
  const dark = opts?.darkColor || "#161b18";
  const light = opts?.lightColor || "#ffffff";

  const pathParts: string[] = [];
  for (let r = 0; r < size; r++) {
    let runStart = -1;
    for (let c = 0; c <= size; c++) {
      const isDark = c < size && modules[r * size + c] === 1;
      if (isDark && runStart === -1) {
        runStart = c;
      } else if (!isDark && runStart !== -1) {
        const len = c - runStart;
        pathParts.push(`M${runStart + quiet},${r + quiet}h${len}v1h-${len}z`);
        runStart = -1;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="Classroom QR join code"><rect width="${vb}" height="${vb}" fill="${light}"/><path d="${pathParts.join("")}" fill="${dark}"/></svg>`;
}
