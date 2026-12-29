// Real Pixel-Level Computer Vision Image Matching Utility for SmartRecover
// Computes compact, deterministic visual feature signatures from image pixels:
//   1. 256-bit horizontal + 256-bit vertical perceptual gradient hash (dHash + vHash)
//   2. 16x16 grayscale luminance grid (zero-mean NCC, brightness/contrast invariant)
//   3. 16x16 Sobel edge magnitude grid (shape & texture structure NCC)
//   4. 8x8 perceptual RGB spatial color layout + 4x4 center-object color focus
//   5. 80-bin HSV color histogram (72 chromatic + 8 achromatic bins, Bhattacharyya similarity)
//   6. Natural aspect ratio
//
// Works in both browser (HTML5 Canvas) and Node.js (via computeImageSignatureFromPixels).
// Zero external dependencies and zero fake base64 byte sampling.

export const IMAGE_SIG_VERSION = 4;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta > 0) {
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : delta / max;
  const v = max;
  return { h, s, v };
}

function luma(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Downsample an RGBA pixel buffer to targetW x targetH using area-box averaging
 * so resized versions of the same photo produce nearly identical signatures.
 */
function downsampleRgba(rgba, srcW, srcH, dstW, dstH) {
  const out = new Float32Array(dstW * dstH * 3);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let y = 0; y < dstH; y++) {
    const sy0 = Math.floor(y * scaleY);
    const sy1 = Math.min(srcH, Math.max(sy0 + 1, Math.ceil((y + 1) * scaleY)));
    for (let x = 0; x < dstW; x++) {
      const sx0 = Math.floor(x * scaleX);
      const sx1 = Math.min(srcW, Math.max(sx0 + 1, Math.ceil((x + 1) * scaleX)));

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;

      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          const idx = (sy * srcW + sx) * 4;
          const alpha = rgba[idx + 3] / 255;
          // Composite transparent pixels onto white background consistently
          rSum += rgba[idx] * alpha + 255 * (1 - alpha);
          gSum += rgba[idx + 1] * alpha + 255 * (1 - alpha);
          bSum += rgba[idx + 2] * alpha + 255 * (1 - alpha);
          count++;
        }
      }

      const oIdx = (y * dstW + x) * 3;
      const inv = count > 0 ? 1 / count : 0;
      out[oIdx] = rSum * inv;
      out[oIdx + 1] = gSum * inv;
      out[oIdx + 2] = bSum * inv;
    }
  }

  return out;
}

function bitsToHex(bits) {
  let hex = '';
  for (let i = 0; i < bits.length; i += 4) {
    const nibble =
      ((bits[i] || 0) << 3) |
      ((bits[i + 1] || 0) << 2) |
      ((bits[i + 2] || 0) << 1) |
      (bits[i + 3] || 0);
    hex += nibble.toString(16);
  }
  return hex;
}

function hexBitSimilarity(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== hexB.length) return 0;
  const popcount = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
  let diffBits = 0;
  const totalBits = hexA.length * 4;
  for (let i = 0; i < hexA.length; i++) {
    const a = parseInt(hexA[i], 16);
    const b = parseInt(hexB[i], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) return 0;
    diffBits += popcount[a ^ b];
  }
  return 1 - diffBits / totalBits;
}

/**
 * Zero-mean Normalized Cross-Correlation (NCC).
 * Invariant to linear brightness/contrast changes.
 * Returns null if either array has near-zero variance (flat solid image).
 */
function computeNCC(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length || vecA.length === 0) return null;
  const n = vecA.length;
  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < n; i++) {
    meanA += vecA[i];
    meanB += vecB[i];
  }
  meanA /= n;
  meanB /= n;

  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i++) {
    const da = vecA[i] - meanA;
    const db = vecB[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }

  if (denA < 1e-6 && denB < 1e-6) {
    // Both signals are flat/constant; similarity depends on how close their constant level is
    return Math.abs(meanA - meanB) < 10 ? 1 : 0;
  }
  if (denA < 1e-6 || denB < 1e-6) {
    return 0;
  }
  return num / Math.sqrt(denA * denB);
}

/**
 * Computes a deterministic visual feature signature from raw RGBA pixels.
 * Safe to run in both Browser and Node.js.
 */
export function computeImageSignatureFromPixels(rgba, width, height) {
  if (!rgba || !width || !height || width < 2 || height < 2) return null;

  // 1. 32x32 RGB grid for color histogram + Sobel edges
  const rgb32 = downsampleRgba(rgba, width, height, 32, 32);

  // 80-bin HSV histogram: 72 chromatic (8 H x 3 S x 3 V) + 8 achromatic (8 V)
  const hist = new Float32Array(80);
  const chromaHist = new Float32Array(72);
  let chromaWeight = 0;
  const totalPixels32 = 32 * 32;

  for (let i = 0; i < totalPixels32; i++) {
    const r = rgb32[i * 3];
    const g = rgb32[i * 3 + 1];
    const b = rgb32[i * 3 + 2];
    const { h, s, v } = rgbToHsv(r, g, b);

    if (s < 0.16 || v < 0.08) {
      // Achromatic (black, white, gray)
      const vBin = Math.min(7, Math.floor(v * 8));
      hist[72 + vBin] += 1;
    } else {
      const hBin = Math.min(7, Math.floor(h / 45));
      const sBin = Math.min(2, Math.floor(((s - 0.16) / 0.84) * 3));
      const vBin = Math.min(2, Math.floor(((v - 0.08) / 0.92) * 3));
      const cIdx = hBin * 9 + sBin * 3 + vBin;
      hist[cIdx] += 1;
      chromaHist[cIdx] += 1;
      chromaWeight += 1;
    }
  }

  const hsvHist = Array.from(hist, (val) => Math.round((val / totalPixels32) * 10000));
  const chromaRatio = chromaWeight / totalPixels32;
  const chromaDist = Array.from(chromaHist, (val) =>
    chromaWeight > 0 ? Math.round((val / chromaWeight) * 10000) : 0
  );

  // 2. 16x16 grayscale grid (luma) + Sobel edge magnitude grid
  const rgb16 = downsampleRgba(rgba, width, height, 16, 16);
  const gray16 = new Array(256);
  for (let i = 0; i < 256; i++) {
    gray16[i] = Math.round(luma(rgb16[i * 3], rgb16[i * 3 + 1], rgb16[i * 3 + 2]));
  }

  // Sobel edges on 16x16 grid (pad borders by clamping)
  const edge16 = new Array(256);
  const getG = (x, y) => {
    const cx = Math.max(0, Math.min(15, x));
    const cy = Math.max(0, Math.min(15, y));
    return gray16[cy * 16 + cx];
  };
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const gx =
        -getG(x - 1, y - 1) + getG(x + 1, y - 1) -
        2 * getG(x - 1, y) + 2 * getG(x + 1, y) -
        getG(x - 1, y + 1) + getG(x + 1, y + 1);
      const gy =
        -getG(x - 1, y - 1) - 2 * getG(x, y - 1) - getG(x + 1, y - 1) +
        getG(x - 1, y + 1) + 2 * getG(x, y + 1) + getG(x + 1, y + 1);
      edge16[y * 16 + x] = Math.min(255, Math.round(Math.hypot(gx, gy) / 4));
    }
  }

  // 3. 256-bit horizontal dHash (17x16) and 256-bit vertical vHash (16x17)
  const rgb17x16 = downsampleRgba(rgba, width, height, 17, 16);
  const dBits = [];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const leftIdx = (y * 17 + x) * 3;
      const rightIdx = (y * 17 + (x + 1)) * 3;
      const left = luma(rgb17x16[leftIdx], rgb17x16[leftIdx + 1], rgb17x16[leftIdx + 2]);
      const right = luma(rgb17x16[rightIdx], rgb17x16[rightIdx + 1], rgb17x16[rightIdx + 2]);
      dBits.push(left > right ? 1 : 0);
    }
  }

  const rgb16x17 = downsampleRgba(rgba, width, height, 16, 17);
  const vBits = [];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const topIdx = (y * 16 + x) * 3;
      const botIdx = ((y + 1) * 16 + x) * 3;
      const top = luma(rgb16x17[topIdx], rgb16x17[topIdx + 1], rgb16x17[topIdx + 2]);
      const bot = luma(rgb16x17[botIdx], rgb16x17[botIdx + 1], rgb16x17[botIdx + 2]);
      vBits.push(top > bot ? 1 : 0);
    }
  }

  // 4. 8x8 perceptual RGB spatial color layout (192 values 0..255)
  const rgb8 = downsampleRgba(rgba, width, height, 8, 8);
  const colorGrid = Array.from(rgb8, (val) => Math.round(val));

  // 5. Inner 52% object-interior crop (x/y in [0.24, 0.76]) for fine camera/mark/surface detail
  // Avoids letting outer object silhouettes on matching white/beige desks dominate similarity.
  const cx0 = Math.floor(width * 0.24);
  const cy0 = Math.floor(height * 0.24);
  const cw = Math.max(4, Math.floor(width * 0.52));
  const ch = Math.max(4, Math.floor(height * 0.52));
  const centerRgba = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const sIdx = ((cy0 + y) * width + (cx0 + x)) * 4;
      const dIdx = (y * cw + x) * 4;
      centerRgba[dIdx] = rgba[sIdx];
      centerRgba[dIdx + 1] = rgba[sIdx + 1];
      centerRgba[dIdx + 2] = rgba[sIdx + 2];
      centerRgba[dIdx + 3] = rgba[sIdx + 3];
    }
  }
  const centerRgb16 = downsampleRgba(centerRgba, cw, ch, 16, 16);
  const centerGray16 = new Array(256);
  for (let i = 0; i < 256; i++) {
    centerGray16[i] = Math.round(luma(centerRgb16[i * 3], centerRgb16[i * 3 + 1], centerRgb16[i * 3 + 2]));
  }
  const centerEdge16 = new Array(256);
  const getCG = (x, y) => {
    const px = Math.max(0, Math.min(15, x));
    const py = Math.max(0, Math.min(15, y));
    return centerGray16[py * 16 + px];
  };
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const gx =
        -getCG(x - 1, y - 1) + getCG(x + 1, y - 1) -
        2 * getCG(x - 1, y) + 2 * getCG(x + 1, y) -
        getCG(x - 1, y + 1) + getCG(x + 1, y + 1);
      const gy =
        -getCG(x - 1, y - 1) - 2 * getCG(x, y - 1) - getCG(x + 1, y - 1) +
        getCG(x - 1, y + 1) + 2 * getCG(x, y + 1) + getCG(x + 1, y + 1);
      centerEdge16[y * 16 + x] = Math.min(255, Math.round(Math.hypot(gx, gy) / 4));
    }
  }

  // Mean color summary (used for quick sanity checks & transparency)
  let rMean = 0;
  let gMean = 0;
  let bMean = 0;
  for (let i = 0; i < 64; i++) {
    rMean += colorGrid[i * 3];
    gMean += colorGrid[i * 3 + 1];
    bMean += colorGrid[i * 3 + 2];
  }

  return {
    version: IMAGE_SIG_VERSION,
    aspectRatio: Number((width / height).toFixed(4)),
    dHash: bitsToHex(dBits),
    vHash: bitsToHex(vBits),
    gray16,
    edge16,
    centerGray16,
    centerEdge16,
    colorGrid,
    hsvHist,
    chromaDist,
    chromaRatio: Number(chromaRatio.toFixed(4)),
    meanRgb: [Math.round(rMean / 64), Math.round(gMean / 64), Math.round(bMean / 64)]
  };
}

/**
 * Browser-only: Loads an image URL or base64 data URL into an HTML5 Canvas
 * and extracts its real pixel feature signature.
 * Resolves to null on failure (e.g., CORS block or corrupted image) instead of fabricating a score.
 */
export function extractImageSignatureFromUrl(src) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !src) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timeout = setTimeout(() => resolve(null), 8000);

    img.onload = () => {
      clearTimeout(timeout);
      try {
        const maxDim = 256;
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const cw = Math.max(16, Math.round(w * scale));
        const ch = Math.max(16, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        const imageData = ctx.getImageData(0, 0, cw, ch);
        const sig = computeImageSignatureFromPixels(imageData.data, cw, ch);
        if (sig) {
          // Preserve original natural aspect ratio
          sig.aspectRatio = Number((w / h).toFixed(4));
        }
        resolve(sig);
      } catch {
        // Canvas tainted by CORS or decoding error
        resolve(null);
      }
    };

    img.onerror = () => {
      clearTimeout(timeout);
      resolve(null);
    };

    img.src = src;
  });
}

/**
 * Browser-only: Compresses an uploaded image data URL to a crisp thumbnail
 * (max 720px on longest side, JPEG quality 0.75) so multiple photo reports fit
 * comfortably inside browser localStorage without QuotaExceededError.
 * Always falls back to the original src on error.
 */
export function compressImageForStorage(src, maxDim = 720, quality = 0.75) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !src || !String(src).startsWith('data:image')) {
    return Promise.resolve(src);
  }
  return new Promise((resolve) => {
    const img = new Image();
    const timeout = setTimeout(() => resolve(src), 5000);
    img.onload = () => {
      clearTimeout(timeout);
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(src);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length < src.length ? compressed : src);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => {
      clearTimeout(timeout);
      resolve(src);
    };
    img.src = src;
  });
}

function bhattacharyyaCoefficient(histA, histB) {
  if (!histA || !histB || histA.length !== histB.length) return 0;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < histA.length; i++) {
    sumA += histA[i];
    sumB += histB[i];
  }
  if (sumA <= 0 || sumB <= 0) return 0;
  let coeff = 0;
  for (let i = 0; i < histA.length; i++) {
    coeff += Math.sqrt((histA[i] / sumA) * (histB[i] / sumB));
  }
  return clamp01(coeff);
}

/**
 * Gently smooth the 8 achromatic Value bins [72..79] with a tiny [0.2, 0.6, 0.2] kernel
 * so a minor brightness shift (+5 to +15) doesn't clip across a hard bin edge,
 * while black vs white and all chromatic hue bins remain strictly separated.
 */
function smoothHsvAchromatic(hist) {
  if (!hist || hist.length !== 80) return hist;
  const out = hist.slice();
  for (let v = 0; v < 8; v++) {
    const idx = 72 + v;
    const prev = v > 0 ? hist[idx - 1] : 0;
    const curr = hist[idx];
    const next = v < 7 ? hist[idx + 1] : 0;
    const wSum = (v > 0 ? 0.2 : 0) + 0.6 + (v < 7 ? 0.2 : 0);
    out[idx] = (prev * (v > 0 ? 0.2 : 0) + curr * 0.6 + next * (v < 7 ? 0.2 : 0)) / wSum;
  }
  return out;
}

/**
 * Compares two pixel feature signatures and returns a calibrated 0-100 similarity score
 * along with detailed component metrics and divergence-gate flags.
 */
export function compareImageSignatures(sigA, sigB) {
  if (!sigA || !sigB) return null;

  // 1. Perceptual gradient hashes (256-bit horizontal + 256-bit vertical)
  // Unrelated images average ~0.50 bit match, so calibrate [0.50..1.0] -> [0..1]
  const hSim = hexBitSimilarity(sigA.dHash, sigB.dHash);
  const vSim = hexBitSimilarity(sigA.vHash, sigB.vHash);
  const rawHashSim = (hSim + vSim) / 2;
  const structHashSim = clamp01((rawHashSim - 0.50) / 0.50);

  // 2. Luminance spatial NCC (brightness & contrast invariant)
  const rawLumaNCC = computeNCC(sigA.gray16, sigB.gray16);
  const lumaSim = rawLumaNCC === null ? 0 : clamp01(rawLumaNCC);

  // 3. Sobel edge structure NCC (object silhouette & texture geometry)
  const rawEdgeNCC = computeNCC(sigA.edge16, sigB.edge16);
  const edgeSim = rawEdgeNCC === null ? 0 : clamp01(rawEdgeNCC);

  // 3b. Fine object-interior detail NCC (inner 64% crop — ignores shared desk/background!)
  const hasCenterDetail = Array.isArray(sigA.centerGray16) && Array.isArray(sigB.centerGray16);
  const centerLumaRaw = hasCenterDetail ? computeNCC(sigA.centerGray16, sigB.centerGray16) : null;
  const centerEdgeRaw = hasCenterDetail ? computeNCC(sigA.centerEdge16, sigB.centerEdge16) : null;
  const centerLumaSim = centerLumaRaw === null ? lumaSim : clamp01(centerLumaRaw);
  const centerEdgeSim = centerEdgeRaw === null ? edgeSim : clamp01(centerEdgeRaw);
  const interiorDetailSim = centerLumaSim * 0.45 + centerEdgeSim * 0.55;

  // 4. Spatial 8x8 RGB color layout (global + 4x4 center object focus)
  let totalDist = 0;
  let centerDist = 0;
  let centerCount = 0;
  const sqrt3 = Math.sqrt(3);

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const idx = (y * 8 + x) * 3;
      const dr = (sigA.colorGrid[idx] - sigB.colorGrid[idx]) / 255;
      const dg = (sigA.colorGrid[idx + 1] - sigB.colorGrid[idx + 1]) / 255;
      const db = (sigA.colorGrid[idx + 2] - sigB.colorGrid[idx + 2]) / 255;
      const dist = Math.hypot(dr, dg, db) / sqrt3;
      totalDist += dist;
      if (x >= 2 && x <= 5 && y >= 2 && y <= 5) {
        centerDist += dist;
        centerCount++;
      }
    }
  }

  const avgRgbDist = totalDist / 64;
  const centerRgbDist = centerCount > 0 ? centerDist / centerCount : avgRgbDist;
  const globalLayoutSim = clamp01(1 - avgRgbDist / 0.36);
  const centerLayoutSim = clamp01(1 - centerRgbDist / 0.36);
  const spatialColorSim = globalLayoutSim * 0.6 + centerLayoutSim * 0.4;

  // 5. HSV color histogram similarity (Bhattacharyya coefficient with gentle V-bin smoothing)
  const rawHsvBhatt = bhattacharyyaCoefficient(
    smoothHsvAchromatic(sigA.hsvHist),
    smoothHsvAchromatic(sigB.hsvHist)
  );
  const hsvSim = clamp01((rawHsvBhatt - 0.25) / 0.75);

  // If both images have meaningful chromatic (non-gray) content, verify chroma hues align!
  let chromaSim = hsvSim;
  const bothHaveChroma = sigA.chromaRatio >= 0.15 && sigB.chromaRatio >= 0.15;
  const oneStronglyColored =
    (sigA.chromaRatio >= 0.35 && sigB.chromaRatio < 0.08) ||
    (sigB.chromaRatio >= 0.35 && sigA.chromaRatio < 0.08);

  if (bothHaveChroma) {
    const rawChromaBhatt = bhattacharyyaCoefficient(sigA.chromaDist, sigB.chromaDist);
    chromaSim = clamp01((rawChromaBhatt - 0.10) / 0.90);
  } else if (oneStronglyColored) {
    // One colorful item vs one black/white/gray item -> clear color mismatch
    chromaSim = 0.1;
  }

  const combinedColorSim = bothHaveChroma || oneStronglyColored
    ? hsvSim * 0.5 + chromaSim * 0.5
    : hsvSim;

  // 6. Aspect ratio compatibility
  const arA = sigA.aspectRatio || 1;
  const arB = sigB.aspectRatio || 1;
  const aspectRatioMatch = Math.min(arA, arB) / Math.max(arA, arB);

  // Exact / near-identical pixel match check
  if (avgRgbDist <= 0.015 && rawHashSim >= 0.985 && rawHsvBhatt >= 0.985 && aspectRatioMatch >= 0.95) {
    const exactScore = avgRgbDist <= 0.002 && rawHashSim >= 0.998 ? 100 : 99;
    return {
      score: exactScore,
      metrics: {
        hashSimilarity: Math.round(structHashSim * 100),
        luminanceNCC: Math.round(lumaSim * 100),
        edgeSimilarity: Math.round(edgeSim * 100),
        interiorDetail: Math.round(interiorDetailSim * 100),
        colorLayout: Math.round(spatialColorSim * 100),
        colorHistogram: Math.round(combinedColorSim * 100),
        aspectRatio: Math.round(aspectRatioMatch * 100),
        gateTriggered: null
      },
      method: 'Pixel Computer Vision (Exact Match)'
    };
  }

  // Weighted composite score
  let score =
    structHashSim * 20 +
    lumaSim * 15 +
    edgeSim * 15 +
    interiorDetailSim * 20 +
    spatialColorSim * 12 +
    combinedColorSim * 18;

  // Mild penalty for severely mismatched orientation/aspect ratio (e.g. portrait vs wide landscape)
  if (aspectRatioMatch < 0.65) {
    score *= 0.7 + 0.3 * (aspectRatioMatch / 0.65);
  }

  // Hard anti-false-positive divergence gates:
  // Prevent unrelated images that accidentally agree on only brightness, background, OR color from passing.
  let gateTriggered = null;
  if (oneStronglyColored) {
    score = Math.min(score, 28);
    gateTriggered = 'Color Saturation Mismatch (Colored vs Monochrome)';
  } else if (combinedColorSim < 0.40) {
    score = Math.min(score, 35);
    gateTriggered = 'Color Distribution Mismatch';
  } else if (lumaSim < 0.35 && structHashSim < 0.45) {
    score = Math.min(score, 38);
    gateTriggered = 'Spatial Structure Mismatch';
  } else if (edgeSim < 0.35 && structHashSim < 0.50) {
    score = Math.min(score, 40);
    gateTriggered = 'Object Edge/Shape Mismatch';
  } else if (hasCenterDetail && (centerEdgeSim < 0.45 || centerLumaSim < 0.48)) {
    score = Math.min(score, 42);
    gateTriggered = 'Object Interior Detail Mismatch';
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    metrics: {
      hashSimilarity: Math.round(structHashSim * 100),
      luminanceNCC: Math.round(lumaSim * 100),
      edgeSimilarity: Math.round(edgeSim * 100),
      interiorDetail: Math.round(interiorDetailSim * 100),
      colorLayout: Math.round(spatialColorSim * 100),
      colorHistogram: Math.round(combinedColorSim * 100),
      aspectRatio: Math.round(aspectRatioMatch * 100),
      gateTriggered
    },
    method: 'Pixel Computer Vision (dHash + NCC + Sobel + Interior + HSV)'
  };
}
