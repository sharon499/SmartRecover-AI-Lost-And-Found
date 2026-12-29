// Free Local Structured Database Service (IndexedDB) for SmartRecover
// Provides persistent, transactional, high-capacity storage (hundreds of MBs+)
// with separate object stores (tables) and an immutable system audit log.
// Zero external servers, zero API keys, works completely offline out of the box.

export const DB_NAME = 'SmartRecoverDB';
export const DB_VERSION = 1;

export const DB_STORES = {
  USERS: 'users',
  LOST_ITEMS: 'lost_items',
  FOUND_ITEMS: 'found_items',
  AI_MATCHES: 'ai_matches',
  CLAIMS: 'claims',
  REWARDS: 'rewards',
  NOTIFICATIONS: 'notifications',
  REJECTED_PAIRS: 'rejected_pairs',
  AUDIT_LOG: 'audit_log'
};

const STORE_KEY_PATHS = {
  [DB_STORES.USERS]: 'id',
  [DB_STORES.LOST_ITEMS]: 'id',
  [DB_STORES.FOUND_ITEMS]: 'id',
  [DB_STORES.AI_MATCHES]: 'matchId',
  [DB_STORES.CLAIMS]: 'claimId',
  [DB_STORES.REWARDS]: 'id',
  [DB_STORES.NOTIFICATIONS]: 'id',
  [DB_STORES.REJECTED_PAIRS]: 'pairKey',
  [DB_STORES.AUDIT_LOG]: 'id'
};

let dbPromise = null;

function isIndexedDBAvailable() {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

export function openDatabase() {
  if (!isIndexedDBAvailable()) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        for (const [storeName, keyPath] of Object.entries(STORE_KEY_PATHS)) {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath });
          }
        }
      };

      request.onsuccess = (event) => {
        resolve(event.target.result);
      };

      request.onerror = () => {
        console.warn('IndexedDB unavailable, falling back to localStorage.');
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function getAllRecords(storeName) {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function replaceStoreRecords(storeName, records = []) {
  const db = await openDatabase();
  if (!db) return false;
  const keyPath = STORE_KEY_PATHS[storeName];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();

      for (const raw of records) {
        if (storeName === DB_STORES.REJECTED_PAIRS) {
          const pairKey = typeof raw === 'string' ? raw : raw?.pairKey;
          if (pairKey) store.put({ pairKey });
        } else if (raw && raw[keyPath] !== undefined && raw[keyPath] !== null) {
          store.put(raw);
        }
      }

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function putRecord(storeName, record) {
  const db = await openDatabase();
  if (!db || !record) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function appendAuditEntry(entry) {
  const now = new Date();
  const record = {
    id: `AUD-${now.getTime()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: now.toISOString(),
    displayTime: now.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    action: entry.action || 'SYSTEM_EVENT',
    actor: entry.actor || 'System',
    actorRole: entry.actorRole || 'system',
    targetId: entry.targetId || '',
    details: entry.details || ''
  };

  await putRecord(DB_STORES.AUDIT_LOG, record);
  return record;
}

export async function clearCaseStores() {
  const caseStores = [
    DB_STORES.LOST_ITEMS,
    DB_STORES.FOUND_ITEMS,
    DB_STORES.AI_MATCHES,
    DB_STORES.CLAIMS,
    DB_STORES.REWARDS,
    DB_STORES.NOTIFICATIONS,
    DB_STORES.REJECTED_PAIRS
  ];
  await Promise.all(caseStores.map((s) => replaceStoreRecords(s, [])));
}

export async function getDatabaseStats() {
  const db = await openDatabase();
  if (!db) {
    return {
      engine: 'localStorage (Fallback)',
      dbName: 'Browser Web Storage',
      connected: false,
      counts: {}
    };
  }

  const entries = await Promise.all(
    Object.values(DB_STORES).map(async (storeName) => {
      const rows = await getAllRecords(storeName);
      return [storeName, rows ? rows.length : 0];
    })
  );

  return {
    engine: 'IndexedDB (Free Built-In Database)',
    dbName: `${DB_NAME} v${DB_VERSION}`,
    connected: true,
    counts: Object.fromEntries(entries)
  };
}

export async function exportDatabaseSnapshot() {
  const snapshot = {
    database: DB_NAME,
    version: DB_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {}
  };

  for (const storeName of Object.values(DB_STORES)) {
    const rows = await getAllRecords(storeName);
    snapshot.tables[storeName] = rows || [];
  }

  return snapshot;
}

export async function importDatabaseSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.tables) {
    throw new Error('Invalid database backup file format.');
  }

  for (const storeName of Object.values(DB_STORES)) {
    if (Array.isArray(snapshot.tables[storeName])) {
      await replaceStoreRecords(storeName, snapshot.tables[storeName]);
    }
  }

  return snapshot.tables;
}
