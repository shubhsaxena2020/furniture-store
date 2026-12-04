// Runs before `next build` (see the "build" script). Fetches the catalogue from the back office ONCE,
// one request at a time, and writes it to .build-catalog/catalog.json. While `next build` runs,
// src/lib/fms.ts reads products and categories from that file, so the build workers never call the
// back office themselves. On Vercel those parallel calls arrived as ~45 simultaneous requests, each
// on a cold back office instance with its own database connection, and exhausted the database's
// connection limit (4 Dec 2026).
//
// With no FMS_API_KEY (CI uses CATALOG_FIXTURE=1) it does nothing. If the back office cannot be
// reached after 3 tries per request, the build stops here, after a handful of sequential requests.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), ".build-catalog");
rmSync(dir, { recursive: true, force: true });

const key = process.env.FMS_API_KEY;
if (!key) {
  console.log("snapshot-catalog: FMS_API_KEY is not set, skipping (the build uses the fixture or fails on its own).");
  process.exit(0);
}
const base = (process.env.FMS_API_BASE ?? "https://furniture-ms-one.vercel.app/api/v1").replace(/\/$/, "");

async function get(path) {
  let last = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(base + path, { headers: { authorization: `Bearer ${key}`, accept: "application/json" }, signal: AbortSignal.timeout(30000) });
      if (res.ok) return await res.json();
      last = `HTTP ${res.status}`;
      if (res.status < 500) break;
    } catch (e) {
      last = e.name;
    }
    if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 5000));
  }
  console.error(`snapshot-catalog: the back office did not answer ${path} (${last}). Stopping the build.`);
  process.exit(1);
}

const products = [];
let cursor = null;
for (let i = 0; i < 20; i++) {
  const page = await get(`/products?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
  products.push(...page.data);
  cursor = page.next_cursor;
  if (!cursor) break;
}
const categories = (await get("/categories")).data;

mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "catalog.json"), JSON.stringify({ fetchedAt: new Date().toISOString(), products, categories }));
console.log(`snapshot-catalog: ${products.length} products, ${categories.length} categories.`);
