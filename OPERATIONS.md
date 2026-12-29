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

## Storefront release

Use Node 24. Install with npm ci in the root and in each application directory. Run npm run lint from the root. Copy each application's .env.example to a local .env and fill in only the required values. Never commit credentials. Use a replica set or sharded cluster for MONGO_URI and a different disposable replica set database for TEST_MONGO_URI. The test runner creates and removes its own temporary database. The seed script replaces school and product data. Use it only in a disposable development database.

Run npm start from shopmyuniform-backend and npm run dev from shopmyuniform-frontend. The defaults are localhost ports 5000 and 5173. Use npm test in the backend and npm run build in the frontend. Run npm audit in each application. The client build makes public read requests to VITE_API_URL to generate product pages, category pages and sitemap.xml. If the API is unavailable, inspect the build warning and rebuild after recovery. Rebuild after catalog edits for crawler snapshots. The running app always fetches current product data.

### Release configuration

- Set JWT_SECRET to a fresh, cryptographically random value of at least 32 characters, CLIENT_URL to the exact allowed origins separated by commas, NODE_ENV to production and VITE_API_URL to the HTTPS API base ending in /api. Use same-site custom domains where possible. Cross-site cookies may be blocked by browser privacy settings.
- Provision ADMIN_USER_IDS with comma-separated existing account IDs. No user is an administrator by default. Test an ordinary account and a staff account separately. Do not use a shared login.
- Optional Resend delivery needs RESEND_API_KEY and MAIL_FROM on a verified domain. Request links expire after 15 minutes. Verified users receive best-effort order messages. Monitor send failures. No durable retry queue is installed.
- Configure SERVICE_PINCODES with the approved comma-separated six-digit service areas. Without an allow-list only format is checked. Enable cash on delivery only with ENABLE_COD=true. When no method is configured, the original unpaid order flow remains available and does not collect funds.
- To test online payments use Razorpay test credentials RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and a separate RAZORPAY_WEBHOOK_SECRET. Subscribe to payment.captured at /api/payments/webhook. Verify INR amount, repeated delivery, cancellation and reconciliation in test mode. The payment button is on the placed order. Pending orders hold stock until cancellation. Review unpaid reservations and orders marked Refund required manually. No automatic refunds, tax calculation, GST invoice or carrier integration is enabled.
- Uploaded JPEG, PNG and WebP images must fit within 4 MB and 16 megapixels. The API converts them to WebP and stores them in MongoDB. Monitor storage and clean up orphan uploads under an approved retention policy. Use a separate product per colour. Only enter confirmed measurements. No backfill or production seed is needed for these additive fields. Existing products keep their current sizes. Do not remove a variant that still has active orders.
- Guest sessions use a disposable identity. Customers must retain their session or print the order before leaving. Establish a retention policy for guest records before broad rollout. Returns are requests only. Staff must confirm available replacements. Approve the policy, legal, contact and size content marked TODO before promoting the storefront.

### Manual verification

1. Check /api/health, /api/ready, /api/schools and /api/products. Confirm the actual deployed commit and verify sitemap.xml and robots.txt content types.
2. At 360, 768 and 1280 px check light, dark, reduced motion, keyboard focus, mobile menu, hero, search, filter, saved items and browser back.
3. Open a size guide, change units, attempt an empty selection and check unavailable sizes. Test guest and signed-in add, cart size changes, stock caps, coupon, refresh and sign-out.
4. Use synthetic data on staging. Check invalid PIN and phone rejection, successful checkout, duplicate submission, confirmation, cancellation and one-time restocking. Confirm cross-account denial. Print an order and request a size change on a delivered fixture.
5. Check staff filtering, edit conflicts, size stock, image upload, packing slips, CSV, announcements and audit records. Verify access denial for ordinary users.
6. Run mobile Lighthouse more than once on a quiet device and use a high-refresh display to profile frame times. Review deployed cookie behavior and verify email and payment in provider sandboxes.

## Performance and scaling

Set REDIS_URL to a private Redis-compatible endpoint shared by all instances. Storefront listing responses can be reused for 20 seconds and school reads for 60 seconds. Catalog changes, checkout and cancellation rotate the catalog cache generation. Inspect X-Catalog-Cache on GET /api/products for hit, miss or bypass. A stale display is possible during outages. Product detail and checkout always read the database. Cart, account, order and payment responses are never stored in Redis. Only public school and product JSON is eligible for Brotli or gzip negotiation.

The limiter always keeps a local window. A shared Redis counter also enforces the limit across healthy replicas. A Redis outage temporarily reduces enforcement to per-process limits. The cache circuit probes after five seconds and the Gemini circuit after thirty seconds. Watch shop_cache_total and API readiness. Keep payment confirmation and all inventory decisions outside the cache. Run backend tests with TEST_MONGO_URI on a disposable replica set and optionally REDIS_URL pointing to an isolated test Redis. Tests with shared cache enabled verify invalidation after a product edit.

### Two API instances

For a separate self-hosted installation, fill in shopmyuniform-backend/.env with a replica-set URI reachable from containers, a shared signing secret and the browser origin. From the project root run `docker compose up --build`. The private API replicas share MongoDB and an ephemeral Redis instance. Only Nginx is published on 127.0.0.1:8080. Configure the frontend VITE_API_URL with the proxy URL ending in /api. Use a TLS endpoint in production. The Nginx template replaces forwarded client headers and only the proxy address is trusted. Adjust the subnet and trust settings together if needed. Budget MONGO_POOL_SIZE per replica. Nginx uses least connections and passive failure detection. Restart it if Compose replaces a container at a different IP. Do not add this proxy in front of Render's own ingress. Render replicas require a compatible paid plan.

### Interaction checks

- On a fresh browser session, verify logo travel into the header, staggered fabric reveal, thumbnail selection, swipe, pause, previous and next controls. Check scroll-linked depth and sticky collection panels. Reduced motion uses the original stills without WebGL or auto-play.
- At 360, 768 and 1280 px test keyboard navigation and focus, hover states, dark theme and missing WebGL support.
- Type several characters quickly, checking one suggestion request after 250 ms. Check saved items load in batches of up to 50.
- Change a cart quantity on a slow connection, verify the immediate change and the server quote after the response. On a rejected change the original line must be restored.
- On disposable data hold the final button for 800 ms and release inside it. Leaving the control cancels the gesture. A short tap or keyboard activation requires a second activation. Check that only one order appears.
