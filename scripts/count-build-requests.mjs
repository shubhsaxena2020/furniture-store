// Counts how many requests `npm run build` (catalogue snapshot + next build) sends to the back office.
//
// Starts a throwaway local mock of the furniture-ms Website API that serves the committed catalogue
// snapshot (tests/fixtures/products.json), points FMS_API_BASE at it with a dummy key, runs the
// production build and prints every request path plus the total.
// It never touches the real back office or any .env.local.
//
//   node scripts/count-build-requests.mjs            # prints the count
//   node scripts/count-build-requests.mjs --max 12   # exits 1 if the build made more than 12 requests
//   node scripts/count-build-requests.mjs --fail        # the mock answers every request with HTTP 503 (a back office that is down)
//   node scripts/count-build-requests.mjs --delay 1500   # the mock answers like a slow, cold back office (shows request stampedes)
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { join } from "node:path";

const root = process.cwd();
const maxArg = process.argv.indexOf("--max");
const max = maxArg > 0 ? Number(process.argv[maxArg + 1]) : null;
const delayArg = process.argv.indexOf("--delay");
const delay = delayArg > 0 ? Number(process.argv[delayArg + 1]) : 0;
const fail = process.argv.includes("--fail");
const products = JSON.parse(readFileSync(join(root, "tests", "fixtures", "products.json"), "utf8"));
const categories = [...new Map(products.map((p) => [p.category.slug, { slug: p.category.slug, name: p.category.name, hsn: p.hsn, gst_rate: 18, warranty_months: p.warranty_months }])).values()];

const seen = [];
const server = createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  seen.push(u.pathname.replace("/api/v1", "") + u.search);
  if (delay) await new Promise((r) => setTimeout(r, delay));
  res.setHeader("content-type", "application/json");
  if (fail) {
    res.statusCode = 503;
    res.end(JSON.stringify({ error: { code: "unavailable", message: "mock outage" } }));
  } else if (u.pathname.endsWith("/products")) {
    const start = Number(u.searchParams.get("cursor") ?? 0);
    const limit = Number(u.searchParams.get("limit") ?? 100);
    const next = start + limit < products.length ? String(start + limit) : null;
    res.end(JSON.stringify({ data: products.slice(start, start + limit), next_cursor: next }));
  } else if (u.pathname.endsWith("/categories")) res.end(JSON.stringify({ data: categories }));
  else {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: { code: "not_found", message: "mock" } }));
  }
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const code = await new Promise((resolve) => {
  const child = spawn("npm", ["run", "build"], {
    cwd: root,
    shell: true,
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, FMS_API_BASE: `http://127.0.0.1:${port}/api/v1`, FMS_API_KEY: "fms_mockmock_" + "x".repeat(32), CATALOG_FIXTURE: "", STORE_SECRET: "count-build-secret-0123456789abcdef0123", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
  });
  child.on("exit", resolve);
});
server.close();

const byPath = {};
for (const p of seen) byPath[p] = (byPath[p] ?? 0) + 1;
console.log("\nBack office requests during build:", seen.length);
console.table(byPath);
if (code !== 0 && !fail) process.exit(code ?? 1);
if (fail) console.log(`build exit code with the back office down: ${code}`);
if (max !== null && seen.length > max) {
  console.error(`FAIL: ${seen.length} requests, limit ${max}`);
  process.exit(1);
}
