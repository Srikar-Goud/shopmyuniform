import { createHash, randomUUID } from "node:crypto";
import { createClient } from "redis";
import { rateLimit, MemoryStore } from "express-rate-limit";
import { cache } from "./metrics.js";
import { circuit } from "./breaker.js";

const redis = process.env.REDIS_URL
  ? createClient({
      url: process.env.REDIS_URL,
      disableOfflineQueue: true,
      socket: { connectTimeout: 2000 },
      commandOptions: { timeout: 500 },
    })
  : null;
const run = circuit({ cooldown: 5000 });
if (redis) {
  redis.on("error", () => cache.inc({ result: "connection_error" }));
  redis.connect().catch(() => console.error("Redis disabled, using database and local limits"));
}
export function closeCache() {
  if (redis?.isOpen) redis.destroy();
}
const hash = (s) => createHash("sha256").update(s).digest("hex");
const prefix = "smu:v3:" + (process.env.NODE_ENV || "development") + ":";

// Keep local limits enforced if the shared store cannot be contacted.
const script = `local n=redis.call('INCR',KEYS[1])
if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end
return {n,redis.call('PTTL',KEYS[1])}`;
class SharedWindow extends MemoryStore {
  constructor(group) {
    super();
    this.prefix = prefix + "limit:" + group + ":";
  }
  async increment(key) {
    const local = await super.increment(key);
    if (!redis.isReady) return local;
    try {
      const [hits, ttl] = await run(() =>
        redis.eval(script, { keys: [this.prefix + hash(key)], arguments: [String(this.windowMs)] }),
      );
      return hits > local.totalHits ? { totalHits: hits, resetTime: new Date(Date.now() + ttl) } : local;
    } catch {
      return local;
    }
  }
}
export function throttle(group, limit, windowMs = 60000, perUser = false, keyGenerator) {
  return rateLimit({
    limit,
    windowMs,
    standardHeaders: true,
    legacyHeaders: false,
    ...(keyGenerator && { keyGenerator }),
    ...(perUser && { keyGenerator: (req) => req.user.id }),
    ...(redis && { store: new SharedWindow(group) }),
    message: { message: "Too many requests. Please try again later." },
  });
}

// Versioned keys prevent in-flight reads from repopulating an invalidated page.
async function cached(group, key, ttl, load, report = () => {}) {
  if (!redis?.isReady) return load();
  let slot;
  try {
    const generation = prefix + group;
    const revision = await run(async () => {
      const current = await redis.get(generation);
      if (current) return current;
      await redis.set(generation, randomUUID(), { NX: true });
      return redis.get(generation);
    });
    if (!revision) throw new Error("Missing revision");
    slot = generation + ":" + revision + ":" + hash(key);
    const hit = await run(() => redis.get(slot));
    if (hit !== null) {
      cache.inc({ result: group + "_hit" });
      const value = JSON.parse(hit);
      report("hit");
      return value;
    }
    report("miss");
    cache.inc({ result: group + "_miss" });
  } catch {
    cache.inc({ result: group + "_bypass" });
    return load();
  }
  const value = await load();
  await run(() => redis.setEx(slot, ttl, JSON.stringify(value))).catch(() =>
    cache.inc({ result: "write_error" }),
  );
  return value;
}
async function invalidate(group) {
  if (redis?.isReady)
    await redis.set(prefix + group, randomUUID()).catch(() => cache.inc({ result: "invalidate_error" }));
}
export const readSchools = (load) => cached("schools", "all", 60, load);
export const invalidateSchools = () => invalidate("schools");
export async function readCatalog(key, load) {
  let result = "bypass";
  const json = await cached("catalog", key, 20, load, (r) => {
    result = r;
  });
  return { json, result };
}
export const invalidateCatalog = () => invalidate("catalog");
