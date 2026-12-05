// Sends requests to one URL and reports how long full responses take.
// Usage: node scripts/load.mjs <url> [requests=20] [at a time=5]
// "{n}" in the URL becomes the request number, to ask for a different player each time.
const [url, total = "20", atOnce = "5"] = process.argv.slice(2);
if (!url) throw new Error("Usage: node scripts/load.mjs <url> [requests] [at a time]");

const results = [];
let next = 0;

async function worker() {
  while (next < Number(total)) {
    const n = next++;
    const start = performance.now();
    try {
      const res = await fetch(url.replaceAll("{n}", String(n)), { signal: AbortSignal.timeout(90_000) });
      const body = await res.text();
      // The app shows Chess.com failures on a normal page, so read the text too
      const failed = !res.ok || /Something went wrong|Too many requests/.test(body);
      results.push({ ms: performance.now() - start, status: res.status, failed });
    } catch (e) {
      results.push({ ms: performance.now() - start, status: e.name, failed: true });
    }
  }
}

const began = performance.now();
await Promise.all(Array.from({ length: Number(atOnce) }, worker));
const seconds = (performance.now() - began) / 1000;

const times = results.map((r) => r.ms).sort((a, b) => a - b);
const at = (p) => Math.round(times[Math.min(times.length - 1, Math.ceil((p / 100) * times.length) - 1)]);
console.log(
  `requests ${results.length}, ${atOnce} at a time, ${seconds.toFixed(1)}s | ` +
    `median ${at(50)}ms, 95th ${at(95)}ms, slowest ${at(100)}ms | ` +
    `failed ${results.filter((r) => r.failed).length} | status ${[...new Set(results.map((r) => r.status))].join(",")}`
);
