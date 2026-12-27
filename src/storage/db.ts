import type { AISettings, PlanDocument, SyncQueueItem, TenantBranding } from '../types/domain';

const DB_NAME = 'skima_kenya_curriculum_db';
const DB_VERSION = 1;

const STORES = {
  plans: 'plans',
  tenants: 'tenants',
  syncQueue: 'sync_queue',
  meta: 'meta',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.plans)) {
        db.createObjectStore(STORES.plans, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.tenants)) {
        db.createObjectStore(STORES.tenants, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.syncQueue)) {
        db.createObjectStore(STORES.syncQueue, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.meta)) {
        db.createObjectStore(STORES.meta, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`${DB_NAME}:${storeName}`);
    return raw ? (JSON.parse(raw) as T[]) : [];
  }
}

async function putInStore<T>(storeName: string, value: T): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = await getAllFromStore<Record<string, unknown>>(storeName);
    const id = (value as Record<string, unknown>).id ?? (value as Record<string, unknown>).key;
    const filtered = existing.filter((x) => (x.id ?? x.key) !== id);
    filtered.push(value as Record<string, unknown>);
    localStorage.setItem(`${DB_NAME}:${storeName}`, JSON.stringify(filtered));
  }
}

export async function loadPlans(): Promise<PlanDocument[]> {
  return getAllFromStore<PlanDocument>(STORES.plans);
}

export async function savePlan(plan: PlanDocument): Promise<void> {
  await putInStore(STORES.plans, plan);
}

export async function loadTenants(): Promise<TenantBranding[]> {
  return getAllFromStore<TenantBranding>(STORES.tenants);
}

export async function saveTenant(tenant: TenantBranding): Promise<void> {
  await putInStore(STORES.tenants, tenant);
}

export async function loadSyncQueue(): Promise<SyncQueueItem[]> {
  return getAllFromStore<SyncQueueItem>(STORES.syncQueue);
}

export async function enqueueSyncItem(item: SyncQueueItem): Promise<void> {
  await putInStore(STORES.syncQueue, item);
}

export async function markAllSynced(items: SyncQueueItem[]): Promise<SyncQueueItem[]> {
  const updated = items.map((i) => ({ ...i, status: 'SYNCED' as const }));
  for (const item of updated) {
    await putInStore(STORES.syncQueue, item);
  }
  return updated;
}

export async function loadAISettings(): Promise<AISettings | null> {
  const rows = await getAllFromStore<{ key: string; value: AISettings }>(STORES.meta);
  const found = rows.find((r) => r.key === 'ai_settings');
  return found?.value ?? null;
}

export async function saveAISettings(settings: AISettings): Promise<void> {
  await putInStore(STORES.meta, { key: 'ai_settings', value: settings });
}

export async function computeImmutableHash(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    const arr = Array.from(new Uint8Array(buf));
    return arr.map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16).toUpperCase();
  }
  // Fallback FNV-1a hex digest for non-secure contexts
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export async function getStorageDiagnostics(): Promise<{ engine: string; planCount: number; tenantCount: number; approxKb: number }> {
  const plans = await loadPlans();
  const tenants = await loadTenants();
  const serialized = JSON.stringify({ plans, tenants });
  return {
    engine: typeof indexedDB !== 'undefined' ? 'IndexedDB (Local-First)' : 'localStorage Fallback',
    planCount: plans.length,
    tenantCount: tenants.length,
    approxKb: Math.max(1, Math.round(serialized.length / 1024)),
  };
}
