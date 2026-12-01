import { Redis } from "@upstash/redis";

export interface KV {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  del(key: string): Promise<void>;
  hget(key: string, field: string): Promise<string | null>;
  hset(key: string, field: string, value: string): Promise<void>;
  hdel(key: string, field: string): Promise<void>;
  hgetall(key: string): Promise<Record<string, string>>;
}

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const storageMode: "redis" | "memory" = url && token ? "redis" : "memory";

function redisKV(): KV {
  const r = new Redis({ url: url!, token: token!, automaticDeserialization: false });
  return {
    get: async (k) => ((await r.get<string>(k)) ?? null),
    set: async (k, v) => {
      await r.set(k, v);
    },
    del: async (k) => {
      await r.del(k);
    },
    hget: async (k, f) => ((await r.hget<string>(k, f)) ?? null),
    hset: async (k, f, v) => {
      await r.hset(k, { [f]: v });
    },
    hdel: async (k, f) => {
      await r.hdel(k, f);
    },
    hgetall: async (k) => ((await r.hgetall<Record<string, string>>(k)) ?? {}),
  };
}

// In-memory fallback for local development only (does NOT persist on Vercel).
type Mem = { strings: Map<string, string>; hashes: Map<string, Map<string, string>> };
const g = globalThis as unknown as { __hctMem?: Mem };
function memoryKV(): KV {
  if (!g.__hctMem) g.__hctMem = { strings: new Map(), hashes: new Map() };
  const m = g.__hctMem;
  const h = (k: string) => {
    if (!m.hashes.has(k)) m.hashes.set(k, new Map());
    return m.hashes.get(k)!;
  };
  return {
    get: async (k) => m.strings.get(k) ?? null,
    set: async (k, v) => {
      m.strings.set(k, v);
    },
    del: async (k) => {
      m.strings.delete(k);
      m.hashes.delete(k);
    },
    hget: async (k, f) => h(k).get(f) ?? null,
    hset: async (k, f, v) => {
      h(k).set(f, v);
    },
    hdel: async (k, f) => {
      h(k).delete(f);
    },
    hgetall: async (k) => Object.fromEntries(h(k)),
  };
}

export const kv: KV = storageMode === "redis" ? redisKV() : memoryKV();
