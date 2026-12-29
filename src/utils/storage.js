// Storage Helper Utility for SmartRecover
// Handles full localStorage persistence for Registered Users, Lost Items, Found Items, Claims, Rewards, and AI Matches
// All records are strictly user-driven. No dummy demo items.

export const STORAGE_KEYS = {
  USERS: 'smartrecover_registered_users',
  LOST_ITEMS: 'smartrecover_lost_items',
  FOUND_ITEMS: 'smartrecover_found_items',
  CLAIMS: 'smartrecover_claims',
  REWARDS: 'smartrecover_rewards',
  AI_MATCHES: 'smartrecover_ai_matches',
  CURRENT_USER: 'smartrecover_current_user',
  PENDING_NOTIFICATIONS: 'smartrecover_user_notifications',
  REJECTED_PAIRS: 'smartrecover_rejected_pairs'
};

// One-time automatic reset of all registered report history so the app starts fresh with 0 cases
const CLEAN_SLATE_KEY = 'smartrecover_clean_slate_fresh_v2';
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    if (!localStorage.getItem(CLEAN_SLATE_KEY)) {
      localStorage.removeItem(STORAGE_KEYS.LOST_ITEMS);
      localStorage.removeItem(STORAGE_KEYS.FOUND_ITEMS);
      localStorage.removeItem(STORAGE_KEYS.CLAIMS);
      localStorage.removeItem(STORAGE_KEYS.REWARDS);
      localStorage.removeItem(STORAGE_KEYS.AI_MATCHES);
      localStorage.removeItem(STORAGE_KEYS.PENDING_NOTIFICATIONS);
      localStorage.removeItem(STORAGE_KEYS.REJECTED_PAIRS);
      localStorage.removeItem('smartrecover_clean_slate_fresh_v1');
      localStorage.setItem(CLEAN_SLATE_KEY, 'true');
    }
  }
} catch (e) {
  // ignore storage errors
}

export function clearAllCasesFromStorage() {
  try {
    localStorage.removeItem(STORAGE_KEYS.LOST_ITEMS);
    localStorage.removeItem(STORAGE_KEYS.FOUND_ITEMS);
    localStorage.removeItem(STORAGE_KEYS.CLAIMS);
    localStorage.removeItem(STORAGE_KEYS.REWARDS);
    localStorage.removeItem(STORAGE_KEYS.AI_MATCHES);
    localStorage.removeItem(STORAGE_KEYS.PENDING_NOTIFICATIONS);
    localStorage.removeItem(STORAGE_KEYS.REJECTED_PAIRS);
  } catch (e) {
    console.error('Error clearing cases:', e);
  }
}

// Initial system admin account for administrative governance
export const initialAdminUser = {
  id: "USR-ADMIN",
  name: "Campus Security & Admin",
  usn: "ADM-101",
  email: "admin@campus.engg.edu",
  phone: "+91 99000 11223",
  department: "Campus Security & Administration",
  password: "admin123",
  role: "admin",
  dateJoined: "2026-01-01 08:00 AM"
};

export function loadFromStorage(key, fallback) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.error(`Error loading ${key} from storage:`, e);
    return fallback;
  }
}

export function saveToStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error saving ${key} to storage:`, e);
  }
}

// Remove legacy demo items if any exist in the browser's localStorage
const DUMMY_IDS = new Set([
  'LOST-101', 'LOST-102', 'LOST-103', 'LOST-104',
  'FOUND-201', 'FOUND-202', 'FOUND-203', 'FOUND-204',
  'AIM-901', 'AIM-902', 'AIM-903',
  'CLM-501', 'CLM-502', 'CLM-503',
  'RWD-501', 'RWD-502'
]);

function filterOutDemoItems(items) {
  if (!Array.isArray(items)) return [];
  return items.filter(item => {
    if (!item) return false;
    const id = item.id || item.matchId || item.claimId;
    return !DUMMY_IDS.has(id);
  });
}

export function getInitialUsers() {
  const users = loadFromStorage(STORAGE_KEYS.USERS, [initialAdminUser]);
  // Ensure the admin account exists in registered users
  if (!users.some(u => u.role === 'admin' || u.usn === 'ADM-101')) {
    return [initialAdminUser, ...users];
  }
  return users;
}

export function getInitialLostItems() {
  const loaded = loadFromStorage(STORAGE_KEYS.LOST_ITEMS, []);
  return filterOutDemoItems(loaded);
}

export function getInitialFoundItems() {
  const loaded = loadFromStorage(STORAGE_KEYS.FOUND_ITEMS, []);
  return filterOutDemoItems(loaded);
}

export function getInitialClaims() {
  const loaded = loadFromStorage(STORAGE_KEYS.CLAIMS, []);
  return filterOutDemoItems(loaded);
}

export function getInitialRewards() {
  const loaded = loadFromStorage(STORAGE_KEYS.REWARDS, []);
  return filterOutDemoItems(loaded);
}

export function getInitialAiMatches() {
  const loaded = loadFromStorage(STORAGE_KEYS.AI_MATCHES, []);
  return filterOutDemoItems(loaded);
}

export function getInitialUser() {
  return loadFromStorage(STORAGE_KEYS.CURRENT_USER, null);
}

export function getInitialNotifications() {
  return loadFromStorage(STORAGE_KEYS.PENDING_NOTIFICATIONS, []);
}

export function getInitialRejectedPairs() {
  return loadFromStorage(STORAGE_KEYS.REJECTED_PAIRS, []);
}
