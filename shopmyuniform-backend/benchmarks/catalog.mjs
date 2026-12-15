// Run against a local seeded fixture, with identical data and Node version.
const port = Number(process.argv[2] || 5000);
for (const path of ["schools", "products", "products?q=shirt"]) {
  const times = [];
  const read = async () => {
    const start = performance.now();
    const res = await fetch(`http://127.0.0.1:${port}/api/${path}`);
    if (!res.ok) throw new Error(String(res.status));
    await res.json();
    times.push(performance.now() - start);
  };
  for (let i = 0; i < 10; i++) await read();
  times.length = 0;
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      for (let i = 0; i < 20; i++) await read();
    }),
  );
  times.sort((a, b) => a - b);
  console.log(
    path,
    "p50/p95/p99 ms",
    [49, 94, 98].map((i) => times[i].toFixed(1)),
  );
}
