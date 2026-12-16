import { createClient } from "redis";
import { RedisStore } from "rate-limit-redis";
import { rateLimit } from "express-rate-limit";
import { cache } from "./metrics.js";

const redis = process.env.REDIS_URL
  ? createClient({
      url: process.env.REDIS_URL,
      disableOfflineQueue: true,
    })
  : null;
if (redis) {
  redis.on("error", () => console.error("Redis unavailable"));
  await redis.connect();
}

export function throttle(group, limit, windowMs = 60000, perUser = false, keyGenerator) {
  return rateLimit({
    limit,
    windowMs,
    ...(keyGenerator && { keyGenerator }),
    standardHeaders: true,
    legacyHeaders: false,
    ...(perUser && { keyGenerator: (req) => req.user.id }),
    ...(redis && {
      store: new RedisStore({
        prefix: "smu:" + group + ":",
        sendCommand: (...args) => redis.sendCommand(args),
      }),
    }),
    message: { message: "Too many requests. Please try again later." },
  });
}

const key = "smu:schools:v1";
export async function readSchools(load) {
  if (!redis?.isReady) return load();
  const hit = await redis.get(key).catch(() => null);
  cache.inc({ result: hit ? "hit" : "miss" });
  if (hit) return JSON.parse(hit);
  const schools = await load();
  await redis.setEx(key, 60, JSON.stringify(schools)).catch(() => {});
  return schools;
}
export async function invalidateSchools() {
  if (redis?.isReady) await redis.del(key).catch(() => {});
}
