import { openDB, IDBPDatabase } from 'idb';

export interface CacheRecord {
  key: string; // `${userId}:${url}`
  userId: string;
  url: string;
  payload: unknown;
  savedAt: number;
}

export interface OutboxRecord {
  id: string;
  userId: string;
  method: string;
  url: string;
  body: unknown;
  idempotencyKey: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

const DB_NAME = 'cognexa-offline';
const DB_VERSION = 1;
const MAX_CACHE_PER_USER = 200;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('cache')) {
          const store = db.createObjectStore('cache', { keyPath: 'key' });
          store.createIndex('byUser', 'userId');
        }
        if (!db.objectStoreNames.contains('outbox')) {
          const out = db.createObjectStore('outbox', { keyPath: 'id' });
          out.createIndex('byUser', 'userId');
        }
      },
    });
  }
  return dbPromise;
}

export async function putUserCache(userId: string, url: string, payload: unknown) {
  const db = await getDb();
  const key = `${userId}:${url}`;
  await db.put('cache', { key, userId, url, payload, savedAt: Date.now() } satisfies CacheRecord);

  // Enforce 200-item LRU guard per user
  const all = (await db.getAllFromIndex('cache', 'byUser', userId)) as CacheRecord[];
  if (all.length > MAX_CACHE_PER_USER) {
    all.sort((a, b) => a.savedAt - b.savedAt);
    const excess = all.slice(0, all.length - MAX_CACHE_PER_USER);
    for (const item of excess) {
      await db.delete('cache', item.key);
    }
  }
}

export async function getUserCache<T = unknown>(userId: string, url: string): Promise<T | null> {
  const db = await getDb();
  const rec = (await db.get('cache', `${userId}:${url}`)) as CacheRecord | undefined;
  return rec ? (rec.payload as T) : null;
}

export async function enqueueOutbox(userId: string, method: string, url: string, body: unknown) {
  const db = await getDb();
  const rec: OutboxRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    method,
    url,
    body,
    idempotencyKey: crypto.randomUUID(),
    createdAt: Date.now(),
    attempts: 0,
  };
  await db.put('outbox', rec);
  return rec;
}

export async function listOutbox(userId: string): Promise<OutboxRecord[]> {
  const db = await getDb();
  const items = (await db.getAllFromIndex('outbox', 'byUser', userId)) as OutboxRecord[];
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function clearUserOfflineData(userId: string) {
  const db = await getDb();
  const cacheItems = (await db.getAllFromIndex('cache', 'byUser', userId)) as CacheRecord[];
  for (const c of cacheItems) await db.delete('cache', c.key);
  const outItems = (await db.getAllFromIndex('outbox', 'byUser', userId)) as OutboxRecord[];
  for (const o of outItems) await db.delete('outbox', o.id);
}

export async function syncOutbox(userId: string, token: string): Promise<{ synced: number; failed: OutboxRecord[] }> {
  const db = await getDb();
  const items = await listOutbox(userId);
  let synced = 0;
  const failed: OutboxRecord[] = [];

  for (const item of items) {
    try {
      const res = await fetch(item.url, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'Idempotency-Key': item.idempotencyKey,
        },
        body: item.body ? JSON.stringify(item.body) : undefined,
      });
      if (res.ok) {
        await db.delete('outbox', item.id);
        synced += 1;
      } else if (res.status >= 400 && res.status < 500) {
        await db.delete('outbox', item.id);
        failed.push({ ...item, lastError: `HTTP ${res.status}` });
      } else {
        item.attempts += 1;
        await db.put('outbox', item);
        failed.push(item);
      }
    } catch {
      item.attempts += 1;
      await db.put('outbox', item);
      failed.push(item);
    }
  }
  return { synced, failed };
}
