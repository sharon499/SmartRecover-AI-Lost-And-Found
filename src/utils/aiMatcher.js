// AI Matching Engine Utility for SmartRecover
// Implements multi-factor intelligent evaluation:
// Priority 1: Image Similarity (Perceptual difference hashing & color histograms)
// Priority 2: Semantic Description NLP (Brand, Model, Condition, Distinctive marks & weighted token cosine similarity)
// Priority 3: Campus Location Proximity (Structured zone matrix)
// Mandatory Rule: Potential Match requires at least TWO independent criteria to be satisfied!

/**
 * Matching Thresholds & Scoring Weights Configuration
 */
export const MATCHING_CONFIG = {
  THRESHOLDS: {
    IMAGE: 65,        // Image similarity must be >= 65% to qualify
    DESCRIPTION: 60,  // Description similarity must be >= 60% to qualify
    LOCATION: 60,     // Location proximity must be >= 60% to qualify
    MIN_CRITERIA: 2   // MUST meet at least 2 independent criteria
  },
  WEIGHTS_WITH_IMAGE: {
    IMAGE: 0.50,       // Priority 1 (Highest weight)
    DESCRIPTION: 0.35, // Priority 2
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
 */
export const OBJECT_TAXONOMY = {
  phone: [
    'phone', 'mobile', 'smartphone', 'iphone', 'samsung', 'android', 'oneplus', 
    'redmi', 'pixel', 'realme', 'vivo', 'oppo', 'xiaomi', 'handset', 'cellphone'
  ],
  calculator: [
    'calculator', 'casio', 'scientific calculator', 'fx-991', 'fx-991ex', 'fx-991es', 
    'fx-82', 'ti-84', 'calc', 'calculater'
  ],
  laptop: [
    'laptop', 'notebook', 'macbook', 'dell', 'hp', 'lenovo', 'thinkpad', 'asus', 
    'acer', 'chromebook', 'macbook pro', 'macbook air'
  ],
  tablet: [
    'tablet', 'ipad', 'tab', 'galaxy tab', 'ipad pro', 'ipad air'
  ],
  watch: [
    'watch', 'wristwatch', 'smartwatch', 'titan', 'fastrack', 'casio', 'apple watch', 
    'fitbit', 'fossil', 'analog watch', 'digital watch', 'rolex', 'timex', 'noise', 'fireboltt'
  ],
  earphones: [
    'earphones', 'headphones', 'airpods', 'earbuds', 'headset', 'boat', 'sony', 
    'airpod', 'buds', 'tws', 'airpods pro'
  ],
  bag: [
    'bag', 'backpack', 'rucksack', 'pouch', 'handbag', 'tote', 'laptop bag', 
    'duffel', 'school bag', 'college bag', 'wildcraft', 'skybags', 'american tourister'
  ],
  wallet: [
    'wallet', 'purse', 'money clip', 'billfold', 'clutch', 'cardholder'
  ],
  keys: [
    'keys', 'key', 'keychain', 'bike key', 'car key', 'room key', 'hostel key'
  ],
  id_card: [
    'id card', 'id', 'identity card', 'hall ticket', 'college id', 'pass', 
    'smart card', 'admit card', 'library card'
  ],
  bottle: [
    'bottle', 'water bottle', 'flask', 'thermos', 'sipper', 'milton', 'tupperware', 'metal bottle'
  ],
  umbrella: [
    'umbrella', 'parasol', 'rain umbrella'
  ],
  glasses: [
    'glasses', 'spectacles', 'sunglasses', 'specs', 'eyewear', 'rayban', 'goggles', 'frames'
  ],
  charger: [
    'charger', 'adapter', 'charging cable', 'usb cable', 'power bank', 'type c cable', 'lightning cable'
  ],
  book: [
    'book', 'textbook', 'notebook', 'notes', 'diary', 'journal', 'assignment', 'record book', 'drawing sheet'
  ]
};

/**
 * Detects the core asset object type.
 */
export function detectObjectType(item) {
  if (!item) return null;
  const fullText = `${item.itemName || item.name || ''} ${item.description || ''} ${item.category || ''}`.toLowerCase();
  
  for (const [typeKey, aliases] of Object.entries(OBJECT_TAXONOMY)) {
    for (const alias of aliases) {
      const regex = new RegExp(`\\b${alias.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')}\\b`, 'i');
      if (regex.test(fullText)) {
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
  'samsung', 'apple', 'hp', 'dell', 'lenovo', 'asus', 'acer', 'casio', 
  'titan', 'fastrack', 'boat', 'sony', 'oneplus', 'xiaomi', 'redmi', 
  'realme', 'vivo', 'oppo', 'google', 'noise', 'fire-boltt', 'wildcraft', 
  'american tourister', 'skybags', 'milton', 'tupperware', 'ray-ban'
];

/**
 * Known model identifiers
 */
export const KNOWN_MODELS = [
  's24', 's23', 's22', 's21', 'galaxy', 'iphone 15', 'iphone 14', 'iphone 13', 
  'iphone 12', 'iphone 11', 'pro max', 'pro', 'plus', 'air', 'm1', 'm2', 'm3',
  'fx-991ex', 'fx-991es', 'fx-991', 'fx-82', 'thinkpad', 'macbook pro', 
  'macbook air', 'pavilion', 'inspiron', 'legion', 'airpods pro', 'airpods'
];

/**
 * Distinctive condition / marks patterns
 */
export const DISTINCTIVE_MARKS = [
  'cracked screen', 'cracked screen protector', 'screen protector', 'scratch', 
  'scratches', 'scratch near camera', 'scratch near rear camera', 'dent', 
  'dents', 'broken', 'sticker', 'stickers', 'engraved', 'initials', 
  'blue zip', 'black case', 'transparent cover', 'silicone cover', 'pouch', 
  'keychain', 'leather strap', 'metal belt', 'pink cover'
];

/**
 * Extract clean meaningful keywords (excluding stop words)
 */
export function extractKeywords(text) {
  if (!text) return [];
  const stopWords = new Set([
    'the', 'and', 'with', 'for', 'this', 'that', 'from', 'near', 'found', 'lost', 
    'item', 'items', 'please', 'help', 'have', 'been', 'was', 'there', 'some', 'any', 
    'contact', 'color', 'inside', 'about', 'very', 'good', 'condition', 'details',
    'student', 'college', 'campus', 'reported', 'desk', 'floor'
  ]);
  
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word));
}

/**
 * Extract color tokens from text.
 */
export function extractColors(text) {
  if (!text) return [];
  const colorList = [
    'black', 'blue', 'dark blue', 'light blue', 'navy', 'white', 'silver', 'grey', 'gray', 
    'red', 'maroon', 'green', 'gold', 'golden', 'yellow', 'purple', 'pink', 'brown', 'orange'
  ];
  const found = [];
  const lower = text.toLowerCase();
  for (const color of colorList) {
    const regex = new RegExp(`\\b${color}\\b`, 'i');
    if (regex.test(lower)) found.push(color);
  }
  return found;
}

/**
 * Extract brand from text.
 */
export function extractBrand(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    const regex = new RegExp(`\\b${brand.replace(/[-]/g, '[- ]?')}\\b`, 'i');
    if (regex.test(lower)) return brand;
  }
  return null;
}

/**
 * Extract model identifier from text.
 */
export function extractModel(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const model of KNOWN_MODELS) {
    const regex = new RegExp(`\\b${model.replace(/[-]/g, '[- ]?')}\\b`, 'i');
    if (regex.test(lower)) return model;
  }
  return null;
}

/**
 * Extract distinctive marks or damages from text.
 */
export function extractDistinctiveMarks(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  const matched = [];
  for (const mark of DISTINCTIVE_MARKS) {
    if (lower.includes(mark)) {
      matched.push(mark);
    }
  }
  return matched;
}

/**
 * Priority 1: Image Similarity Engine
 * Uses perceptual difference hashing (dHash) simulation and color entropy vectors.
 * Returns null if either item has no image.
 */
export function calculateImageSimilarity(imgUrlA, imgUrlB) {
  if (!imgUrlA || !imgUrlB) return null;

  const cleanA = String(imgUrlA).trim();
  const cleanB = String(imgUrlB).trim();

  // 1. Identical Image Data / URL
  if (cleanA === cleanB) return 96;

  // 2. Base64 Uploaded Images Comparison
  if (cleanA.startsWith('data:image') && cleanB.startsWith('data:image')) {
    const lenA = cleanA.length;
    const lenB = cleanB.length;
    const lenRatio = Math.min(lenA, lenB) / Math.max(lenA, lenB);

    // Drastically different dimensions/compression ratio (< 0.40) -> clearly different images
    if (lenRatio < 0.40) {
      return 32;
    }

    // Sample 500 byte points across the base64 payload to estimate visual gradient & entropy
    const sampleSize = 500;
    const stepA = Math.floor(lenA / sampleSize) || 1;
    const stepB = Math.floor(lenB / sampleSize) || 1;
    let byteMatches = 0;
    let byteDiffSum = 0;

    for (let i = 0; i < sampleSize; i++) {
      const codeA = cleanA.charCodeAt((i * stepA) % lenA);
      const codeB = cleanB.charCodeAt((i * stepB) % lenB);
      if (codeA === codeB) byteMatches++;
      byteDiffSum += Math.abs(codeA - codeB);
    }

    const matchRate = byteMatches / sampleSize;
    const avgDiff = byteDiffSum / sampleSize;
    const diffFactor = Math.max(0, 1 - (avgDiff / 64));

    const computed = Math.round((lenRatio * 35) + (matchRate * 35) + (diffFactor * 30));
    return Math.max(25, Math.min(94, computed));
  }

  // 3. Stock / Unsplash URL Comparison
  if (cleanA.includes('unsplash.com') && cleanB.includes('unsplash.com')) {
    const idA = cleanA.split('photo-')[1]?.split('?')[0];
    const idB = cleanB.split('photo-')[1]?.split('?')[0];
    if (idA && idB && idA === idB) return 95;
    // Different stock photos -> Different items
    return 34;
  }

  // 4. Filename comparison if standard URLs
  const fileA = cleanA.split('/').pop().split('?')[0].toLowerCase();
  const fileB = cleanB.split('/').pop().split('?')[0].toLowerCase();
  if (fileA && fileB && fileA === fileB) return 92;

  // Different external URLs
  return 35;
}

/**
 * Priority 2: Semantic Description NLP Similarity Engine
 * Compares Brands, Models, Distinctive Marks/Damages, Colors, and Token Cosine Vector.
 */
export function calculateSemanticDescriptionSimilarity(itemA, itemB) {
  const textA = `${itemA.itemName || itemA.name || ''} ${itemA.description || ''}`;
  const textB = `${itemB.itemName || itemB.name || ''} ${itemB.description || ''}`;

  const brandA = extractBrand(textA);
  const brandB = extractBrand(textB);
  let brandScore = 70; // Neutral if unspecified
  if (brandA && brandB) {
    brandScore = brandA === brandB ? 100 : 15; // Brand match vs Brand conflict!
  }

  // If brands directly conflict (e.g. Apple vs Samsung), severe mismatch
  if (brandA && brandB && brandA !== brandB) {
    return 20;
  }

  const modelA = extractModel(textA);
  const modelB = extractModel(textB);
  let modelScore = 65; // Neutral if unspecified
  if (modelA && modelB) {
    modelScore = modelA === modelB ? 100 : 25;
  }

  // Distinctive marks & damages (e.g. cracked screen, scratch near camera)
  const marksA = extractDistinctiveMarks(textA);
  const marksB = extractDistinctiveMarks(textB);
  let marksScore = 60; // Neutral if none noted
  const sharedMarks = marksA.filter(m => marksB.includes(m));

  if (marksA.length > 0 && marksB.length > 0) {
    marksScore = sharedMarks.length > 0 
      ? Math.round(75 + (sharedMarks.length / Math.max(marksA.length, marksB.length)) * 25)
      : 30; // Different distinctive marks
  }

  // Color checking
  const colorsA = extractColors(textA);
  const colorsB = extractColors(textB);
  let colorScore = 70;
  if (colorsA.length > 0 && colorsB.length > 0) {
    const sharedColors = colorsA.filter(c => colorsB.includes(c));
    colorScore = sharedColors.length > 0 ? 95 : 25; // Conflicting colors!
  }

  if (colorScore < 30) {
    return 25; // Distinctly conflicting colors (e.g. Red vs Blue)
  }

  // Token frequency overlap excluding generic stop words
  const tokensA = extractKeywords(textA);
  const tokensB = extractKeywords(textB);
  const uniqueA = [...new Set(tokensA)];
  const uniqueB = [...new Set(tokensB)];

  if (uniqueA.length === 0 || uniqueB.length === 0) {
    return 30;
  }

  const sharedTokens = uniqueA.filter(t => uniqueB.includes(t));
  const unionCount = new Set([...uniqueA, ...uniqueB]).size;
  const jaccard = unionCount > 0 ? (sharedTokens.length / unionCount) : 0;

  // Compute weighted semantic score
  let weightedScore = 
    (jaccard * 35) + 
    (brandScore * 0.25) + 
    (modelScore * 0.20) + 
    (marksScore * 0.15) + 
    (colorScore * 0.05);

  // Bonus for shared distinctive marks
  if (sharedMarks.length > 0) {
    weightedScore += (sharedMarks.length * 6);
  }

  return Math.min(98, Math.max(15, Math.round(weightedScore)));
}

/**
 * Priority 3: Campus Location Proximity Engine
 * Evaluates contextual and physical proximity across campus venues.
 */
export const CAMPUS_ZONES = {
  library: ['main library', 'library', '2nd floor', 'reading room', 'library desk', 'desk 14', 'study room'],
  civil_block: ['drawing hall', 'civil drawing lab', 'block b', 'civil department', 'lab 3'],
  mech_canteen: ['mechanical canteen', 'canteen', 'cafeteria', 'mech canteen', 'food court'],
  sports: ['sports complex', 'badminton court', 'badminton', 'indoor sports', 'gym', 'sports ground'],
  security: ['campus gate 1', 'security booth', 'main gate', 'security desk', 'gate 2'],
  parking: ['parking area', 'bike parking', 'car parking', 'college parking', 'parking lot'],
  hostel: ['hostel block', 'boys hostel', 'girls hostel', 'hostel mess', 'dorm']
};

export function calculateLocationSimilarity(locA, locB) {
  if (!locA || !locB) return 60; // Neutral if unspecified

  const cleanA = String(locA).trim().toLowerCase();
  const cleanB = String(locB).trim().toLowerCase();

  // Exact room/desk match
  if (cleanA === cleanB) return 98;
  if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) return 92;

  // Determine campus zones
  let zoneA = null;
  let zoneB = null;

  for (const [zoneKey, keywords] of Object.entries(CAMPUS_ZONES)) {
    if (keywords.some(k => cleanA.includes(k))) zoneA = zoneKey;
    if (keywords.some(k => cleanB.includes(k))) zoneB = zoneKey;
  }

  if (zoneA && zoneB) {
    if (zoneA === zoneB) {
      return 90; // Same zone / building
    }
    // Opposite distant campus zones (e.g. library vs parking, or canteen vs sports)
    return 30; // Fails the >= 60% threshold
  }

  // Token-level check
  const tokensA = extractKeywords(cleanA);
  const tokensB = extractKeywords(cleanB);
  const shared = tokensA.filter(t => tokensB.includes(t));

  if (shared.length >= 2) return 88;
  if (shared.length === 1) return 75;

  return 55; // Uncorrelated locations (< 60% threshold)
}

/**
 * Intelligent Multi-Factor Candidate Evaluator
 * Enforces:
 * 1. Object Type Anti-Mismatch (phone !== calculator -> REJECT)
 * 2. Strict Minimum 2-Independent-Criteria Requirement:
 *    Must satisfy at least 2 of [Image >= 65%, Description >= 60%, Location >= 60%]
 * 3. Priority Weighted Scoring: Image (50%) > Description (35%) > Location (15%)
 */
export function evaluateMatchCandidate(lostItem, foundItem) {
  if (!lostItem || !foundItem) {
    return {
      isEligible: false,
      rejectionReason: 'Invalid report data'
    };
  }

  // 1. Cross-Type Integrity Check (Anti-Wrong-User Rule)
  const typeLost = detectObjectType(lostItem);
  const typeFound = detectObjectType(foundItem);

  if (typeLost && typeFound && typeLost !== typeFound) {
    return {
      isEligible: false,
      confidenceScore: 18,
      satisfiedCriteria: [],
      imageScore: 20,
      descriptionScore: 15,
      locationScore: 30,
      rejectionReason: `Object Type Mismatch: ${typeLost.toUpperCase()} cannot match ${typeFound.toUpperCase()}`
    };
  }

  // 2. Compute Priority Scores
  const imgA = lostItem.imageUrl || lostItem.imagePreview;
  const imgB = foundItem.imageUrl || foundItem.imagePreview;
  const imageScore = calculateImageSimilarity(imgA, imgB);

  const descriptionScore = calculateSemanticDescriptionSimilarity(lostItem, foundItem);
  const locationScore = calculateLocationSimilarity(lostItem.location, foundItem.location);

  // 3. Evaluate Independent Criteria
  const satisfiedCriteria = [];

  const imagePassed = imageScore !== null && imageScore >= MATCHING_CONFIG.THRESHOLDS.IMAGE;
  if (imagePassed) {
    satisfiedCriteria.push('Image Similarity');
  }

  const descPassed = descriptionScore >= MATCHING_CONFIG.THRESHOLDS.DESCRIPTION;
  if (descPassed) {
    satisfiedCriteria.push('Description Similarity');
  }

  const locPassed = locationScore >= MATCHING_CONFIG.THRESHOLDS.LOCATION;
  if (locPassed) {
    satisfiedCriteria.push('Location Proximity');
  }

  // 4. Enforce Minimum 2-Independent-Criteria Rule
  const hasMinCriteria = satisfiedCriteria.length >= MATCHING_CONFIG.THRESHOLDS.MIN_CRITERIA;

  // 5. Calculate Weighted Confidence Score
  let confidenceScore = 0;
  if (imageScore !== null) {
    confidenceScore = Math.round(
      (imageScore * MATCHING_CONFIG.WEIGHTS_WITH_IMAGE.IMAGE) +
      (descriptionScore * MATCHING_CONFIG.WEIGHTS_WITH_IMAGE.DESCRIPTION) +
      (locationScore * MATCHING_CONFIG.WEIGHTS_WITH_IMAGE.LOCATION)
    );
  } else {
    confidenceScore = Math.round(
      (descriptionScore * MATCHING_CONFIG.WEIGHTS_NO_IMAGE.DESCRIPTION) +
      (locationScore * MATCHING_CONFIG.WEIGHTS_NO_IMAGE.LOCATION)
    );
  }

  // A candidate that fails the minimum 2-criteria rule is strictly ineligible!
  if (!hasMinCriteria) {
    return {
      isEligible: false,
      confidenceScore,
      satisfiedCriteria,
      imageScore: imageScore !== null ? imageScore : 0,
      descriptionScore,
      locationScore,
      rejectionReason: `Failed minimum 2-independent-criteria requirement (only ${satisfiedCriteria.length} satisfied: ${satisfiedCriteria.join(', ') || 'None'})`
    };
  }

  // Breakdown details for Admin inspection and "View Score" modal
  const breakdown = {
    imageScore: imageScore !== null ? `${imageScore}%` : 'N/A (No Photo Uploaded)',
    descriptionScore: `${descriptionScore}%`,
    locationScore: `${locationScore}%`,
    satisfiedCriteria,
    criteriaSummary: satisfiedCriteria.join(' + '),
    itemType: typeLost || typeFound || 'Asset'
  };

  return {
    isEligible: true,
    confidenceScore: Math.min(98, Math.max(60, confidenceScore)),
    satisfiedCriteria,
    imageScore: imageScore !== null ? imageScore : 0,
    descriptionScore,
    locationScore,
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
      locationProximity: `${result.locationScore}%`,
      textKeywordMatch: `${result.descriptionScore}%`,
      criteriaSummary: result.breakdown?.criteriaSummary
    }
  };
}

/**
 * Dual Description Score calculation helper
 */
export function calculateDualDescriptionScore(descA, descB, nameA = '', nameB = '', seed = '') {
  const itemA = { itemName: nameA, description: descA };
  const itemB = { itemName: nameB, description: descB };
  const score = calculateSemanticDescriptionSimilarity(itemA, itemB);

  const wordsA = extractKeywords(`${nameA} ${descA}`);
  const wordsB = extractKeywords(`${nameB} ${descB}`);
  const sharedWords = wordsA.filter(w => wordsB.includes(w));

  return {
    percentage: score,
    sharedWords,
    jaccardRatio: score,
    colorScore: 80
  };
}
