import { randomUUID } from "node:crypto";
import client from "@prometheus-io/client";

client.collectDefaultMetrics();
export const registry = client.register;
const histogram = (name, labelNames) =>
  new client.Histogram({
    name,
    help: name,
    labelNames,
    buckets: [0.002, 0.005, 0.01, 0.025, 0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1, 2, 5, 15, 30],
  });
const latency = histogram("shop_request_seconds", ["method", "route", "status"]);
const database = histogram("shop_db_seconds", ["command"]);
export const tools = histogram("shop_tool_seconds", ["name", "outcome"]);
export const tokens = new client.Counter({ name: "shop_ai_tokens_total", help: "Reported Gemini tokens" });
export const cache = new client.Counter({
  name: "shop_cache_total",
  help: "Redis cache lookups and errors",
  labelNames: ["result"],
});
const pool = new client.Gauge({ name: "shop_pool_in_use", help: "Checked out MongoDB connections" });

export function watchDatabase(db) {
  db.on("connectionCheckedOut", () => pool.inc());
  db.on("connectionCheckedIn", () => pool.dec());
  for (const event of ["commandSucceeded", "commandFailed"]) {
    db.on(event, (e) => database.observe({ command: e.commandName }, e.duration / 1000));
  }
}

export function observe(req, res, next) {
  const id = randomUUID();
  const start = performance.now();
  const group = req.path.match(/^\/api\/(auth|schools|cart|products|orders|chat|ready|health)(?:\/|$)/)?.[1];
  res.set("X-Request-ID", id);
  res.on("finish", () => {
    const route = group ? group + (req.route?.path || "") : "other";
    const labels = { method: req.method, route, status: String(res.statusCode) };
    const ms = Math.round(performance.now() - start);
    latency.observe(labels, ms / 1000);
    if (process.env.NODE_ENV !== "test") console.log(JSON.stringify({ id, ...labels, ms }));
  });
  next();
}
