// AI Matching Engine Utility for SmartRecover
// Implements accurate, deterministic multi-factor evaluation:
// Priority 1: Image Similarity (Real pixel CV: 256-bit dHash/vHash + Luma NCC + Sobel Edge NCC + 8x8 RGB + 80-bin HSV)
// Priority 2: Semantic Description NLP (Exact match, stemming, synonyms, brand/model/color/marks conflicts, token cosine + bigram Dice)
// Priority 3: Campus Location Proximity (Structured campus zone matrix, null when unspecified)
// Mandatory Rules:
//   1. Object type integrity (e.g. phone !== calculator, watch !== calculator)
//   2. HARD IMAGE GATE: If BOTH reports have images and they do NOT visually match (< 70%),
//      the pair is strictly REJECTED even if descriptions and locations are 100% identical!
//   3. Minimum 2 independent criteria must pass their thresholds.
//   4. Confidence percentage is the exact mathematical weighted average (no artificial flooring or capping).

import { compareImageSignatures } from './imageMatcher.js';

/**
 * Matching Thresholds & Scoring Weights Configuration
 */
export const MATCHING_CONFIG = {
  THRESHOLDS: {
    IMAGE: 70,        // Strict pixel visual match threshold (different images must never pass)
    DESCRIPTION: 60,  // Semantic description similarity must be >= 60%
    LOCATION: 60,     // Campus location proximity must be >= 60%
    MIN_CRITERIA: 2   // MUST satisfy at least 2 independent criteria
  },
  WEIGHTS_WITH_IMAGE: {
    IMAGE: 0.55,       // Priority 1 (Highest weight — mandatory gate when both have images)
    DESCRIPTION: 0.30, // Priority 2
    LOCATION: 0.15     // Priority 3
  },
  WEIGHTS_NO_IMAGE: {
    DESCRIPTION: 0.70, // Priority 2
    LOCATION: 0.30     // Priority 3
  }
};

/**
 * Common campus asset taxonomy mapping.
 * Prevents cross-type matches (e.g. phone vs calculator, laptop vs watch).
 * Avoids ambiguous brand-only or overloaded terms (e.g. bare 'casio' or 'notebook').
 */
export const OBJECT_TAXONOMY = {
  phone: [
    'smartphone', 'cellphone', 'handset', 'iphone', 'galaxy s', 'oneplus',
    'redmi', 'pixel', 'realme', 'vivo', 'oppo', 'xiaomi', 'mobile', 'phone', 'android'
  ],
  calculator: [
    'scientific calculator', 'graphing calculator', 'calculator', 'calculater',
    'fx-991ex', 'fx-991es', 'fx-991', 'fx-82', 'ti-84', 'calc'
  ],
  laptop: [
    'macbook pro', 'macbook air', 'macbook', 'thinkpad', 'chromebook',
    'laptop', 'pavilion', 'inspiron', 'legion', 'ideapad'
  ],
  tablet: [
    'galaxy tab', 'ipad pro', 'ipad air', 'ipad', 'tablet', 'tab'
  ],
  watch: [
    'smartwatch', 'apple watch', 'analog watch', 'digital watch', 'wristwatch',
    'watch', 'fitbit', 'fossil', 'fastrack', 'titan', 'rolex', 'timex', 'fireboltt'
  ],
  earphones: [
    'airpods pro', 'airpods', 'airpod', 'earphones', 'headphones',
    'earbuds', 'headset', 'tws', 'buds', 'boat', 'sony xm'
  ],
  bag: [
    'laptop bag', 'school bag', 'college bag', 'backpack', 'rucksack',
    'handbag', 'duffel', 'skybags', 'wildcraft', 'american tourister', 'tote', 'bag'
  ],
  wallet: [
    'money clip', 'cardholder', 'billfold', 'wallet', 'purse', 'clutch'
  ],
  keys: [
    'bike key', 'car key', 'room key', 'hostel key', 'keychain', 'keys', 'key'
  ],
  id_card: [
    'identity card', 'college id', 'hall ticket', 'smart card',
    'admit card', 'library card', 'id card', 'pass'
  ],
  bottle: [
    'water bottle', 'metal bottle', 'flask', 'thermos', 'sipper',
    'bottle', 'milton', 'tupperware'
  ],
  umbrella: [
    'rain umbrella', 'umbrella', 'parasol'
  ],
  glasses: [
    'sunglasses', 'spectacles', 'eyeglasses', 'eyewear',
    'glasses', 'specs', 'rayban', 'goggles', 'frames'
  ],
  charger: [
    'charging cable', 'power bank', 'type c cable', 'lightning cable',
    'usb cable', 'charger', 'adapter'
  ],
  book: [
    'record book', 'drawing sheet', 'spiral notebook', 'textbook',
    'notebook', 'assignment', 'journal', 'diary', 'notes', 'book'
  ]
};

// Precompute aliases sorted longest-first so specific terms ("casio watch", "laptop bag")
// always beat shorter generic terms ("watch", "bag").
const SORTED_TAXONOMY_ENTRIES = Object.entries(OBJECT_TAXONOMY)
  .flatMap(([typeKey, aliases]) => aliases.map((alias) => ({ typeKey, alias })))
  .sort((a, b) => b.alias.length - a.alias.length);

/**
 * Detects the core asset object type.
 * Checks itemName first (most reliable), then falls back to description/category.
 */
export function detectObjectType(item) {
  if (!item) return null;

  const sources = [
    String(item.itemName || item.name || '').toLowerCase(),
    String(item.description || '').toLowerCase(),
    String(item.category || '').toLowerCase()
  ];

  for (const text of sources) {
    if (!text.trim()) continue;
    for (const { typeKey, alias } of SORTED_TAXONOMY_ENTRIES) {
      const escaped = alias.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(text)) {
        return typeKey;
      }
    }
  }
  return null;
}

/**
 * Known brands catalogue for semantic matching
 */
export const KNOWN_BRANDS = [
  'american tourister', 'fire-boltt', 'tupperware', 'wildcraft', 'skybags',
  'samsung', 'oneplus', 'xiaomi', 'realme', 'google', 'apple', 'lenovo',
  'fastrack', 'ray-ban', 'milton', 'casio', 'titan', 'redmi', 'noise',
  'dell', 'asus', 'acer', 'sony', 'boat', 'vivo', 'oppo', 'hp'
];

/**
 * Known model identifiers (multi-word & longer identifiers sorted first)
 */
export const KNOWN_MODELS = [
  'iphone 15 pro max', 'iphone 14 pro max', 'iphone 13 pro max', 'iphone 12 pro max',
  'iphone 15 pro', 'iphone 14 pro', 'iphone 13 pro', 'iphone 12 pro',
  'iphone 16', 'iphone 15', 'iphone 14', 'iphone 13', 'iphone 12', 'iphone 11',
  's24 ultra', 's23 ultra', 's22 ultra', 's24 plus', 's23 plus',
  's24', 's23', 's22', 's21', 'galaxy',
  'macbook pro', 'macbook air', 'airpods pro', 'airpods',
  'fx-991ex', 'fx-991es', 'fx-991', 'fx-82', 'ti-84',
  'thinkpad', 'pavilion', 'inspiron', 'legion',
  'pro max', 'm3', 'm2', 'm1'
];

/**
 * Distinctive condition / marks patterns (ordered specific-first)
 */
export const DISTINCTIVE_MARKS = [
  'cracked screen protector', 'scratch near rear camera', 'scratch near camera',
  'screen protector', 'transparent cover', 'silicone cover', 'cracked screen',
  'leather strap', 'metal belt', 'black case', 'pink cover', 'blue zip',
  'keychain', 'engraved', 'initials', 'stickers', 'sticker', 'scratches',
  'scratch', 'cracked', 'dents', 'dent', 'broken', 'pouch'
];

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'this', 'that', 'from', 'near', 'found', 'lost',
  'item', 'items', 'please', 'help', 'have', 'been', 'was', 'were', 'are', 'is',
  'there', 'some', 'any', 'contact', 'color', 'colour', 'inside', 'about', 'very',
  'good', 'condition', 'details', 'student', 'college', 'campus', 'reported',
  'desk', 'floor', 'left', 'missing', 'belonging', 'belongs', 'no', 'distinctive'
]);

const SYNONYM_MAP = {
  mobile: 'phone',
  smartphone: 'phone',
  cellphone: 'phone',
  handset: 'phone',
  backpack: 'bag',
  rucksack: 'bag',
  spectacles: 'glasses',
  eyeglasses: 'glasses',
  specs: 'glasses',
  earbuds: 'earphones',
  earpod: 'earphones',
  airpod: 'airpods',
  headset: 'headphones',
  grey: 'gray',
  golden: 'gold',
  scratched: 'scratch',
  scratches: 'scratch',
  cracked: 'crack',
  cracks: 'crack',
  dented: 'dent',
  dents: 'dent',
  stickers: 'sticker',
  covers: 'cover',
  cases: 'case',
  bottles: 'bottle',
  flask: 'bottle',
  thermos: 'bottle',
  sipper: 'bottle',
  calculater: 'calculator',
  calc: 'calculator',
  keys: 'key'
};

function normalizeToken(word) {
  let w = word.toLowerCase().trim();
  if (SYNONYM_MAP[w]) return SYNONYM_MAP[w];
  if (w.length > 4 && w.endsWith('es') && !w.endsWith('glasses')) {
    w = w.slice(0, -2);
  } else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('glasses') && !w.endsWith('airpods')) {
    w = w.slice(0, -1);
  } else if (w.length > 5 && w.endsWith('ed')) {
    w = w.slice(0, -2);
  } else if (w.length > 6 && w.endsWith('ing')) {
    w = w.slice(0, -3);
  }
  return SYNONYM_MAP[w] || w;
}

/**
 * Extract clean normalized keywords (excluding stop words)
 */
export function extractKeywords(text) {
  if (!text) return [];
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word))
    .map(normalizeToken)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

function normalizeFullText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract color tokens from text (normalized e.g. grey -> gray, golden -> gold).
 */
export function extractColors(text) {
  if (!text) return [];
  const colorList = [
    'dark blue', 'light blue', 'black', 'blue', 'navy', 'white', 'silver',
    'grey', 'gray', 'red', 'maroon', 'green', 'gold', 'golden', 'yellow',
    'purple', 'pink', 'brown', 'orange', 'beige', 'teal', 'violet'
  ];
  const found = new Set();
  const lower = String(text).toLowerCase();
  for (const color of colorList) {
    const regex = new RegExp(`\\b${color}\\b`, 'i');
    if (regex.test(lower)) {
      found.add(normalizeToken(color));
    }
  }
  return [...found];
}

/**
 * Extract brand from text.
 */
export function extractBrand(text) {
  if (!text) return null;
  const lower = String(text).toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    const regex = new RegExp(`\\b${brand.replace(/[-]/g, '[- ]?')}\\b`, 'i');
    if (regex.test(lower)) return brand;
  }
  return null;
}

/**
 * Extract primary model identifier from text (backward-compatible single string).
 */
export function extractModel(text) {
  const models = extractModels(text);
  return models.length > 0 ? models[0] : null;
}

/**
 * Extract all specific model identifiers from text without duplicating substrings.
 */
export function extractModels(text) {
  if (!text) return [];
  const lower = String(text).toLowerCase();
  const found = [];
  for (const model of KNOWN_MODELS) {
    // Skip if already covered as substring of a more specific extracted model
    if (found.some((existing) => existing.includes(model))) continue;
    const regex = new RegExp(`\\b${model.replace(/[-]/g, '[- ]?')}\\b`, 'i');
    if (regex.test(lower)) {
      found.push(model);
    }
  }
  return found;
}

/**
 * Extract distinctive marks or damages from text (deduping substring overlaps).
 */
export function extractDistinctiveMarks(text) {
  if (!text) return [];
  const lower = String(text).toLowerCase();
  const matched = [];
  for (const mark of DISTINCTIVE_MARKS) {
    if (lower.includes(mark)) {
      const canonical = normalizeToken(mark.replace(/scratches|scratch/g, 'scratch').replace(/dents|dent/g, 'dent').replace(/stickers|sticker/g, 'sticker'));
      if (!matched.some((existing) => existing.includes(canonical) || canonical.includes(existing))) {
        matched.push(mark);
      }
    }
  }
  return matched;
}

function tokenCosineSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const freqA = new Map();
  const freqB = new Map();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) || 0) + 1);

  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const [t, c] of freqA.entries()) {
    magA += c * c;
    if (freqB.has(t)) dot += c * freqB.get(t);
  }
  for (const c of freqB.values()) {
    magB += c * c;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 0 ? dot / denom : 0;
}

function bigramDiceSimilarity(tokensA, tokensB) {
  if (tokensA.length < 2 || tokensB.length < 2) return null;
  const bigramsA = new Set();
  const bigramsB = new Set();
  for (let i = 0; i < tokensA.length - 1; i++) bigramsA.add(`${tokensA[i]} ${tokensA[i + 1]}`);
  for (let i = 0; i < tokensB.length - 1; i++) bigramsB.add(`${tokensB[i]} ${tokensB[i + 1]}`);

  let overlap = 0;
  for (const bg of bigramsA) {
    if (bigramsB.has(bg)) overlap++;
  }
  return (2 * overlap) / (bigramsA.size + bigramsB.size);
}

/**
 * Priority 1: Detailed Pixel-Level Image Comparison
 * Returns an object: { score, pending, method, metrics } or null if either report lacks an image.
 * Never compares filenames or raw base64 character noise!
 */
export function evaluateImageSimilarity(itemOrUrlA, itemOrUrlB) {
  const isObjA = typeof itemOrUrlA === 'object' && itemOrUrlA !== null;
  const isObjB = typeof itemOrUrlB === 'object' && itemOrUrlB !== null;

  const urlA = isObjA ? (itemOrUrlA.imageUrl || itemOrUrlA.imagePreview) : itemOrUrlA;
  const urlB = isObjB ? (itemOrUrlB.imageUrl || itemOrUrlB.imagePreview) : itemOrUrlB;
  const sigA = isObjA ? itemOrUrlA.imageSignature : null;
  const sigB = isObjB ? itemOrUrlB.imageSignature : null;

  if (!urlA || !urlB) {
    return null;
  }

  const cleanA = String(urlA).trim();
  const cleanB = String(urlB).trim();
  if (!cleanA || !cleanB) {
    return null;
  }

  // 1. Byte-for-byte identical URL or data URL -> exact 100% visual match
  if (cleanA === cleanB) {
    return {
      score: 100,
      pending: false,
      method: 'Exact Identical Image',
      metrics: {
        hashSimilarity: 100,
        luminanceNCC: 100,
        edgeSimilarity: 100,
        colorLayout: 100,
        colorHistogram: 100,
        aspectRatio: 100,
        gateTriggered: null
      }
    };
  }

  // 2. Real Pixel Computer Vision Signature Comparison (Primary Method)
  if (sigA && sigB) {
    const cvResult = compareImageSignatures(sigA, sigB);
    if (cvResult) {
      return {
        score: cvResult.score,
        pending: false,
        method: cvResult.method,
        metrics: cvResult.metrics
      };
    }
  }

  // 3. Different Unsplash photo IDs (known distinct remote photos)
  if (cleanA.includes('unsplash.com') && cleanB.includes('unsplash.com')) {
    const idA = cleanA.split('photo-')[1]?.split('?')[0];
    const idB = cleanB.split('photo-')[1]?.split('?')[0];
    if (idA && idB) {
      if (idA === idB) {
        return {
          score: 100,
          pending: false,
          method: 'Exact Photo ID Match',
          metrics: { gateTriggered: null }
        };
      }
      return {
        score: 0,
        pending: false,
        method: 'Distinct Photo ID Check',
        metrics: { gateTriggered: 'Different Photo IDs' }
      };
    }
  }

  // 4. Different images without precomputed pixel signatures yet:
  //    DO NOT guess with fake base64 byte sampling or filename equality!
  return {
    score: null,
    pending: true,
    method: 'Awaiting Pixel Computer Vision Analysis',
    metrics: { gateTriggered: 'Pixel Signatures Required' }
  };
}

/**
 * Backward-compatible numeric image similarity helper.
 * Returns 0-100 number, or null if either image is missing or awaiting pixel analysis.
 */
export function calculateImageSimilarity(imgUrlA, imgUrlB) {
  const res = evaluateImageSimilarity(imgUrlA, imgUrlB);
  if (!res || res.pending) return null;
  return res.score;
}

/**
 * Priority 2: Semantic Description NLP Similarity Engine
 * Computes calibrated 0-100 similarity with NO inflated neutral defaults.
 * Detects brand, model, and color conflicts strictly.
 */
export function calculateSemanticDescriptionSimilarity(itemA, itemB) {
  if (!itemA || !itemB) return 0;

  const nameA = normalizeFullText(itemA.itemName || itemA.name || '');
  const descA = normalizeFullText(itemA.description || '');
  const nameB = normalizeFullText(itemB.itemName || itemB.name || '');
  const descB = normalizeFullText(itemB.description || '');

  const textA = `${nameA} ${descA}`.trim();
  const textB = `${nameB} ${descB}`.trim();

  if (!textA || !textB) return 0;

  // Exact identical normalized name + description
  if (nameA === nameB && descA === descB && descA.length > 0) {
    return 100;
  }

  const tokensA = extractKeywords(textA);
  const tokensB = extractKeywords(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  // Hard semantic attribute checks
  const brandA = extractBrand(textA);
  const brandB = extractBrand(textB);
  const brandConflict = Boolean(brandA && brandB && brandA !== brandB);

  const modelsA = extractModels(textA);
  const modelsB = extractModels(textB);
  const sharedModels = modelsA.filter((m) =>
    modelsB.some((mb) => mb === m || mb.includes(m) || m.includes(mb))
  );
  const modelConflict = modelsA.length > 0 && modelsB.length > 0 && sharedModels.length === 0;

  const colorsA = extractColors(textA);
  const colorsB = extractColors(textB);
  const sharedColors = colorsA.filter((c) => colorsB.includes(c));
  const colorConflict = colorsA.length > 0 && colorsB.length > 0 && sharedColors.length === 0;

  const marksA = extractDistinctiveMarks(textA);
  const marksB = extractDistinctiveMarks(textB);
  const sharedMarks = marksA.filter((m) =>
    marksB.some((mb) => mb === m || mb.includes(m) || m.includes(mb))
  );

  // Textual similarity components
  const cosine = tokenCosineSimilarity(tokensA, tokensB);
  const uniqueA = new Set(tokensA);
  const uniqueB = new Set(tokensB);
  let sharedCount = 0;
  for (const t of uniqueA) {
    if (uniqueB.has(t)) sharedCount++;
  }
  const unionSize = uniqueA.size + uniqueB.size - sharedCount;
  const jaccard = unionSize > 0 ? sharedCount / unionSize : 0;
  const bigramDice = bigramDiceSimilarity(tokensA, tokensB);

  const textScore =
    bigramDice !== null
      ? cosine * 0.45 + jaccard * 0.25 + bigramDice * 0.30
      : cosine * 0.65 + jaccard * 0.35;

  // Dynamically weight ONLY attributes actually mentioned (zero fake neutral padding!)
  let totalWeight = 0.45;
  let weightedSum = textScore * 100 * 0.45;

  if (brandA || brandB) {
    totalWeight += 0.18;
    const bScore = brandA && brandB ? (brandA === brandB ? 100 : 0) : 35;
    weightedSum += bScore * 0.18;
  }

  if (modelsA.length > 0 || modelsB.length > 0) {
    totalWeight += 0.17;
    let mScore = 30;
    if (modelsA.length > 0 && modelsB.length > 0) {
      mScore = sharedModels.length > 0
        ? (sharedModels.length / Math.max(modelsA.length, modelsB.length)) * 100
        : 0;
    }
    weightedSum += mScore * 0.17;
  }

  if (marksA.length > 0 || marksB.length > 0) {
    totalWeight += 0.12;
    let markScore = 35;
    if (marksA.length > 0 && marksB.length > 0) {
      markScore = sharedMarks.length > 0
        ? Math.min(100, (sharedMarks.length / Math.max(marksA.length, marksB.length)) * 100)
        : 10;
    }
    weightedSum += markScore * 0.12;
  }

  if (colorsA.length > 0 || colorsB.length > 0) {
    totalWeight += 0.08;
    let cScore = 40;
    if (colorsA.length > 0 && colorsB.length > 0) {
      cScore = sharedColors.length > 0
        ? (sharedColors.length / Math.min(colorsA.length, colorsB.length)) * 100
        : 0;
    }
    weightedSum += cScore * 0.08;
  }

  let finalScore = weightedSum / totalWeight;

  // Hard conflict caps (prevents contradicting reports from passing description threshold)
  if (brandConflict) {
    finalScore = Math.min(finalScore, 20);
  } else if (modelConflict) {
    finalScore = Math.min(finalScore, 25);
  } else if (colorConflict) {
    finalScore = Math.min(finalScore, 22);
  }

  // Generic-only guard: if only 1-2 generic tokens overlap and no brand/model/marks match, cap low
  if (sharedCount <= 1 && !brandA && !brandB && sharedMarks.length === 0 && sharedModels.length === 0) {
    finalScore = Math.min(finalScore, 42);
  }

  return Math.max(0, Math.min(100, Math.round(finalScore)));
}

/**
 * Priority 3: Campus Location Proximity Engine
 * Evaluates contextual and physical proximity across campus venues.
 * Returns null if either location is unspecified (never auto-passes!).
 */
export const CAMPUS_ZONES = {
  library: ['main library', 'central library', 'library', 'reading room', 'library desk', 'study room'],
  civil_block: ['drawing hall', 'civil drawing lab', 'block b', 'civil department', 'lab 3'],
  mech_canteen: ['mechanical canteen', 'mech canteen', 'food court', 'cafeteria', 'canteen'],
  sports: ['sports complex', 'badminton court', 'indoor sports', 'sports ground', 'badminton', 'gym'],
  security: ['campus gate 1', 'security booth', 'security desk', 'main gate', 'gate 2'],
  parking: ['parking area', 'college parking', 'bike parking', 'car parking', 'parking lot', 'parking'],
  hostel: ['hostel block', 'boys hostel', 'girls hostel', 'hostel mess', 'hostel', 'dorm']
};

const GENERIC_LOC_WORDS = new Set([
  'floor', 'room', 'area', 'block', 'college', 'campus', 'near', 'main',
  'side', 'front', 'back', 'outside', 'inside', 'building', 'ground', 'desk', 'hall'
]);

export function calculateLocationSimilarity(locA, locB) {
  if (!locA || !locB) return null;

  const cleanA = normalizeFullText(locA);
  const cleanB = normalizeFullText(locB);
  if (!cleanA || !cleanB) return null;

  // Exact match
  if (cleanA === cleanB) return 100;
  // Substring containment (e.g. "main library" inside "main library 2nd floor")
  if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) return 92;

  // Determine campus zones
  let zoneA = null;
  let zoneB = null;
  for (const [zoneKey, keywords] of Object.entries(CAMPUS_ZONES)) {
    if (!zoneA && keywords.some((k) => cleanA.includes(k))) zoneA = zoneKey;
    if (!zoneB && keywords.some((k) => cleanB.includes(k))) zoneB = zoneKey;
  }

  if (zoneA && zoneB) {
    return zoneA === zoneB ? 88 : 15;
  }

  // Meaningful token overlap excluding generic structural words like "floor"/"block"
  const tokensA = extractKeywords(cleanA).filter((t) => !GENERIC_LOC_WORDS.has(t));
  const tokensB = extractKeywords(cleanB).filter((t) => !GENERIC_LOC_WORDS.has(t));
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const shared = [...setA].filter((t) => setB.has(t));
  const union = setA.size + setB.size - shared.length;

  if (union === 0) return 20;
  const jaccard = shared.length / union;
  if (shared.length >= 2) return Math.round(70 + jaccard * 25);
  if (shared.length === 1) return Math.round(45 + jaccard * 30);

  return 15;
}

/**
 * Intelligent Multi-Factor Candidate Evaluator
 * Enforces:
 * 1. Object Type Anti-Mismatch (phone !== calculator, watch !== calculator)
 * 2. MANDATORY IMAGE GATE: When BOTH reports have images, they MUST pass IMAGE threshold (>= 70%).
 *    Different images with identical descriptions will ALWAYS be rejected!
 * 3. Strict Minimum 2-Independent-Criteria Rule
 * 4. Exact mathematical weighted confidence score (no artificial floor/ceiling)
 */
export function evaluateMatchCandidate(lostItem, foundItem) {
  if (!lostItem || !foundItem) {
    return {
      isEligible: false,
      confidenceScore: 0,
      imageScore: null,
      descriptionScore: 0,
      locationScore: null,
      satisfiedCriteria: [],
      rejectionCode: 'INVALID_DATA',
      rejectionReason: 'Invalid report data'
    };
  }

  // 1. Cross-Type Integrity Check (Anti-Wrong-User Rule)
  const typeLost = detectObjectType(lostItem);
  const typeFound = detectObjectType(foundItem);

  if (typeLost && typeFound && typeLost !== typeFound) {
    return {
      isEligible: false,
      confidenceScore: 0,
      satisfiedCriteria: [],
      imageScore: null,
      descriptionScore: 0,
      locationScore: null,
      rejectionCode: 'OBJECT_TYPE_MISMATCH',
      rejectionReason: `Object Type Mismatch: ${typeLost.toUpperCase()} cannot match ${typeFound.toUpperCase()}`
    };
  }

  // 2. Compute Priority Scores
  const hasImgA = Boolean(lostItem.imageUrl || lostItem.imagePreview);
  const hasImgB = Boolean(foundItem.imageUrl || foundItem.imagePreview);
  const bothHaveImages = hasImgA && hasImgB;

  const imageEval = bothHaveImages ? evaluateImageSimilarity(lostItem, foundItem) : null;
  const imageScore = imageEval && !imageEval.pending ? imageEval.score : null;
  const imagePending = Boolean(imageEval && imageEval.pending);

  const descriptionScore = calculateSemanticDescriptionSimilarity(lostItem, foundItem);
  const locationScore = calculateLocationSimilarity(lostItem.location, foundItem.location);

  // 3. Evaluate Independent Criteria
  const satisfiedCriteria = [];
  const imagePassed = imageScore !== null && imageScore >= MATCHING_CONFIG.THRESHOLDS.IMAGE;
  if (imagePassed) satisfiedCriteria.push('Image Similarity');

  const descPassed = descriptionScore >= MATCHING_CONFIG.THRESHOLDS.DESCRIPTION;
  if (descPassed) satisfiedCriteria.push('Description Similarity');

  const locPassed = locationScore !== null && locationScore >= MATCHING_CONFIG.THRESHOLDS.LOCATION;
  if (locPassed) satisfiedCriteria.push('Location Proximity');

  // 4. Calculate EXACT Renormalized Weighted Confidence Score
  let wImage = 0;
  let wDesc = 0;
  let wLoc = 0;

  if (imageScore !== null) {
    wImage = MATCHING_CONFIG.WEIGHTS_WITH_IMAGE.IMAGE;
    wDesc = MATCHING_CONFIG.WEIGHTS_WITH_IMAGE.DESCRIPTION;
    wLoc = locationScore !== null ? MATCHING_CONFIG.WEIGHTS_WITH_IMAGE.LOCATION : 0;
  } else {
    wDesc = MATCHING_CONFIG.WEIGHTS_NO_IMAGE.DESCRIPTION;
    wLoc = locationScore !== null ? MATCHING_CONFIG.WEIGHTS_NO_IMAGE.LOCATION : 0;
  }

  const wSum = wImage + wDesc + wLoc;
  const normImage = wSum > 0 ? wImage / wSum : 0;
  const normDesc = wSum > 0 ? wDesc / wSum : 0;
  const normLoc = wSum > 0 ? wLoc / wSum : 0;

  const confidenceScore = Math.round(
    (imageScore !== null ? imageScore * normImage : 0) +
    descriptionScore * normDesc +
    (locationScore !== null ? locationScore * normLoc : 0)
  );

  const weightsUsed = {
    image: Math.round(normImage * 100),
    description: Math.round(normDesc * 100),
    location: Math.round(normLoc * 100)
  };

  // 5. HARD GATE: Wait for pixel CV analysis if both images exist without signatures
  if (imagePending) {
    return {
      isEligible: false,
      isPendingImageAnalysis: true,
      confidenceScore,
      satisfiedCriteria,
      imageScore: null,
      descriptionScore,
      locationScore,
      weightsUsed,
      imageMetrics: imageEval?.metrics || null,
      rejectionCode: 'IMAGE_ANALYSIS_PENDING',
      rejectionReason: 'Awaiting pixel-level image comparison before determining match eligibility.'
    };
  }

  // 6. MANDATORY HARD IMAGE GATE:
  // If BOTH reports have images and visual similarity fails (< 70%),
  // NEVER allow description + location to override a visual mismatch!
  if (bothHaveImages && !imagePassed) {
    const gateNote = imageEval?.metrics?.gateTriggered ? ` (${imageEval.metrics.gateTriggered})` : '';
    return {
      isEligible: false,
      imageMismatch: true,
      confidenceScore,
      satisfiedCriteria,
      imageScore,
      descriptionScore,
      locationScore,
      weightsUsed,
      imageMetrics: imageEval?.metrics || null,
      rejectionCode: 'IMAGE_MISMATCH',
      rejectionReason: `Image Mismatch: visual similarity is ${imageScore}% (< ${MATCHING_CONFIG.THRESHOLDS.IMAGE}% required)${gateNote}. Different images cannot match even with identical descriptions.`
    };
  }

  // 7. Enforce Minimum 2-Independent-Criteria Rule
  if (satisfiedCriteria.length < MATCHING_CONFIG.THRESHOLDS.MIN_CRITERIA) {
    return {
      isEligible: false,
      confidenceScore,
      satisfiedCriteria,
      imageScore,
      descriptionScore,
      locationScore,
      weightsUsed,
      imageMetrics: imageEval?.metrics || null,
      rejectionCode: 'INSUFFICIENT_CRITERIA',
      rejectionReason: `Failed minimum 2-independent-criteria requirement (only ${satisfiedCriteria.length} satisfied: ${satisfiedCriteria.join(', ') || 'None'})`
    };
  }

  // Exact breakdown for Admin inspection and "View Score" modal
  const breakdown = {
    imageScore: imageScore !== null
      ? `${imageScore}%`
      : bothHaveImages
        ? 'Pending Analysis'
        : hasImgA || hasImgB
          ? 'N/A (Only One Photo Provided)'
          : 'N/A (No Photo Uploaded)',
    imageMethod: imageEval?.method || null,
    imageMetrics: imageEval?.metrics || null,
    descriptionScore: `${descriptionScore}%`,
    locationScore: locationScore !== null ? `${locationScore}%` : 'N/A (Unspecified)',
    weightsUsed,
    satisfiedCriteria,
    criteriaSummary: satisfiedCriteria.join(' + '),
    itemType: typeLost || typeFound || 'Asset'
  };

  return {
    isEligible: true,
    confidenceScore,
    satisfiedCriteria,
    imageScore,
    descriptionScore,
    locationScore,
    weightsUsed,
    imageMetrics: imageEval?.metrics || null,
    breakdown
  };
}

/**
 * Backward compatibility helper for existing checkItemsMatch calls
 */
export function checkItemsMatch(lostItem, foundItem) {
  const result = evaluateMatchCandidate(lostItem, foundItem);
  if (!result.isEligible) return null;

  return {
    isMatch: true,
    similarityPercentage: result.confidenceScore,
    objectType: result.breakdown?.itemType || 'Asset',
    photoSimilarity: result.imageScore,
    textSimilarity: result.descriptionScore,
    locationScore: result.locationScore,
    satisfiedCriteria: result.satisfiedCriteria,
    breakdown: {
      itemTypeMatch: `100% (${result.breakdown?.itemType?.toUpperCase() || 'ASSET'} Verified)`,
      visualSimilarity: result.breakdown?.imageScore,
      locationProximity: result.breakdown?.locationScore,
      textKeywordMatch: `${result.descriptionScore}%`,
      criteriaSummary: result.breakdown?.criteriaSummary
    }
  };
}

/**
 * Dual Description Score calculation helper
 */
export function calculateDualDescriptionScore(descA, descB, nameA = '', nameB = '') {
  const itemA = { itemName: nameA, description: descA };
  const itemB = { itemName: nameB, description: descB };
  const score = calculateSemanticDescriptionSimilarity(itemA, itemB);

  const wordsA = [...new Set(extractKeywords(`${nameA} ${descA}`))];
  const wordsB = [...new Set(extractKeywords(`${nameB} ${descB}`))];
  const sharedWords = wordsA.filter((w) => wordsB.includes(w));

  return {
    percentage: score,
    sharedWords,
    jaccardRatio: score
  };
}
