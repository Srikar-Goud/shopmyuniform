# ShopMyUniform operating notes

## Setup and rollout

Use Node 24 and a transaction-capable MongoDB replica set or sharded cluster. The checks used MongoDB 7.0.24. A standalone MongoDB instance cannot process checkout or cancellation. Back up the target database, review existing indexes, and let Mongoose initialize the new indexes before serving traffic. Deploy both apps together. Existing tokens require a fresh login.

Run `npm ci` separately in each application directory. In `shopmyuniform-backend`, configure the environment below and run `npm start`. In `shopmyuniform-frontend`, set `VITE_API_URL` to the browser-reachable API base including `/api` before `npm run build`. For development use `npm run dev` and the defaults of http://localhost:5173 and http://localhost:5000/api. **Only use npm run seed on a disposable database. It deletes existing schools and products.**

| Backend setting | Use |
| --- | --- |
| MONGO_URI | Private database connection string. Use a dedicated application account. |
| JWT_SECRET | Generate a random secret of at least 32 characters. Keep it in a secret manager and share it across replicas. Rotating this key invalidates access JWTs. Delete the corresponding session records to revoke refresh access. |
| NODE_ENV, CLIENT_URL | Set production and list exact HTTPS frontend origins separated by commas. Prefer same-site API hosting so browser cookie restrictions allow refresh. Preserve the /api/auth cookie path. |
| ADMIN_USER_IDS | Comma-separated MongoDB user IDs verified by an operator. Defaults to no admins. Revoke sessions when deprovisioning an account. |
| TRUST_PROXY_CIDRS | Only configure for a trusted proxy that overwrites forwarded headers. Otherwise IP limits behind a proxy can group customers together. |
| REDIS_URL | Optional dedicated Redis service for shared rate limits and a 60-second school list cache. Use TLS and authentication in production. Without Redis each instance limits independently. With Redis configured the rate limiters depend on it. |
| MONGO_POOL_SIZE | Defaults to 100 per API instance. Budget for all instances and monitor pool usage. |
| GEMINI_API_KEY, GEMINI_MODEL | Optional support agent credentials and model override. Without a key, chat returns an offline message. |
| AI_DAILY_TOKENS | Defaults to 100000 per user per UTC day. Reservations include retry headroom and reconcile reported usage. Errors can retain a reservation. Also set provider spending alerts. |
| METRICS_TOKEN | Separate bearer secret for /metrics. Omit it to disable scraping. Restrict network access to monitoring systems. |

## Review of revision 10d6f8a

| Area | Finding and change |
| --- | --- |
| Authentication | JWTs and profiles persisted in local storage. Access tokens now live in memory for 15 minutes. Hashed, rotating refresh credentials expire after seven days and travel in HttpOnly cookies. Protected routes verify active sessions. Logout revokes the session. New bcrypt hashes use cost 12. |
| Catalog | Product and school writes lacked authorization. Administrators now pass a server allowlist and field validation. Public reads use active products. Overlapping equivalent catalog reads share a pending query. School creation invalidates the Redis listing. Product stock and prices have no persistent cache. |
| Cart and orders | The original order reads were owner-scoped. Customers could set fulfillment status. Admin transitions now follow Placed → Processing → Shipped → Delivered. Cancellation before shipping restores stock atomically. Customers can request returns for their own delivered orders within 15 days. Only an admin can mark a requested return as returned. Physical inspection and restocking of returns are manual. |
| Checkout | The previous flow used a document count, cart prices and separate writes. The API now requires an Idempotency-Key header of 16–100 alphanumeric, underscore or dash characters. Use a fresh UUID for each checkout and reuse it on retry. Replays return the original order for that account and address. Price changes require a cart update. Conditional inventory updates, order creation and cart clearing commit together. |
| AI support | The original gateway already supplied the account ID. Strict tool schemas now reject identity overrides. Tools are read-only and scoped to the current user. The agent has four model turns, six tool calls, two attempts per model call and a six-second per-attempt timeout. Stored chat is limited to 100 messages on write, with 20 used for context. Customers can clear history via DELETE /api/chat/history. |
| Abuse and privacy | Separate limits cover login, registration, renewal, browsing, search, checkout and chat. Helmet, origin checks, JSON limits, validation and generic server errors reduce exposure. Request logs omit query strings, customer details, tokens and bodies. |
| Pagination | GET /api/products accepts page and limit or an empty cursor followed by nextCursor. GET /api/orders/my-orders returns up to 20 order summaries and nextCursor. Use the order detail route for items. |

No payment confirmation or automated refund processing exists. Placing an order does not establish payment. Keep payment-related workflows disabled until a processor, verified callbacks and a reconciliation process are in place.

## Reproduction and observations

From the backend directory, run `TEST_MONGO_URI='mongodb://127.0.0.1:27017/?replicaSet=rs0' npm test` against an isolated test replica set with REDIS_URL unset. Tests create and drop a random test database. The CI workflow starts a disposable replica set and runs tests, audits and the frontend build.

The local benchmark used two CPU cores, Node 24, ten schools and 100 seeded products. Run `node benchmarks/catalog.mjs 5000` against each seeded API. Each route had ten warmups and 100 requests across five workers. The table reports p95 in milliseconds from individual runs. These numbers include changes in dependencies and request handling. Run-to-run variability limits attribution.

| Route | Original | Updated without Redis | Updated with Redis |
| --- | ---: | ---: | ---: |
| Schools | 32.7 | 27.1 | 11.4 |
| Products | 72.3 | 21.4 | 22.9 |
| Search for shirt | 55.7 | 45.8 | 24.5 |

The Redis school counter recorded 109 hits and one miss. Only schools are cached. MongoDB execution statistics showed 20 keys and 20 documents examined for the first 20 active products and ten of each for the ten matching products in a school.

Run `k6 run benchmarks/catalog.k6.js` and `k6 run -e SEARCH=1 benchmarks/catalog.k6.js` separately on localhost. Allow IP limits to reset between repeated benchmarks. The 100-user bursts returned 100 successful responses each. Browse p95 was 545 ms and search p95 was 344 ms. Both failed the 200 ms threshold. These are single bursts of identical queries. They do not measure sustained or mixed traffic.

The integration test raced 100 authenticated customers for five units. Five orders committed, 95 requests returned expected stock conflicts and 95 carts retained their items. Zero units remained. A separate concurrent retry test produced one order. Checkout p95 across all outcomes was 987 ms in a verification run and varied from about 964 to 2184 ms across runs at the default pool size. The 800 ms target remains open. Smaller pools did not consistently help.

## Monitoring and remaining work

Use /api/health for liveness and /api/ready for MongoDB topology readiness. The latter checks transaction support and does not cover Redis or Gemini. Prometheus exposes request and database histograms, pool occupancy, cache results, AI tool outcomes, reported tokens and process metrics. Match X-Request-ID to the JSON request log. Example PromQL for p95 latency by route follows.

```promql
histogram_quantile(0.95, sum by (le, route) (rate(shop_request_seconds_bucket[5m])))
```

Before launch, profile mixed browsing and checkout traffic with production-sized data, test multi-instance failover, verify the hosted cookie and proxy configuration, and run sustained tests for login, cart, order history and AI workloads. Gemini gateway tests use a fake model. Verify live model availability, grounding, privacy terms and spend limits before enabling customer chat. Configure dashboards and alerts, replace the example contact and sample product illustrations, and review retention rules for existing customer data. The deployment workflow and live services were not exercised in this workspace.
