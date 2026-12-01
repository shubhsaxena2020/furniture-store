// Lighthouse (mobile, the default emulation) on home, a listing and a product page.
// Usage: node scripts/lighthouse.mjs https://furniture-store-seven-chi.vercel.app [runs]
// Needs Chrome/Chromium: set CHROME_PATH (e.g. Playwright's chromium). Writes lighthouse/*.json and prints a table.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const base = (process.argv[2] ?? "http://localhost:3217").replace(/\/$/, "");
const runs = Number(process.argv[3] ?? 1);
const pages = [
  ["home", "/"],
  ["plp", "/c/sofas"],
  ["pdp", "/p/mughal-panel-bed"],
];
mkdirSync("lighthouse", { recursive: true });
const rows = [];
for (const [name, path] of pages) {
  const scores = [];
  for (let i = 0; i < runs; i++) {
    const out = `lighthouse/${name}-${i}.json`;
    execFileSync(
      process.platform === "win32" ? "npx.cmd" : "npx",
      ["-y", "lighthouse@13.6.0", base + path, "--quiet", "--output=json", `--output-path=${out}`, "--only-categories=performance,accessibility,best-practices,seo", "--chrome-flags=--headless=new --no-sandbox"],
      { stdio: "inherit", shell: process.platform === "win32" },
    );
    const r = JSON.parse(readFileSync(out, "utf8"));
    const a = r.audits;
    scores.push({
      perf: Math.round(r.categories.performance.score * 100),
      a11y: Math.round(r.categories.accessibility.score * 100),
      bp: Math.round(r.categories["best-practices"].score * 100),
      seo: Math.round(r.categories.seo.score * 100),
      lcp: a["largest-contentful-paint"].displayValue,
      cls: a["cumulative-layout-shift"].displayValue,
      tbt: a["total-blocking-time"].displayValue,
      fcp: a["first-contentful-paint"].displayValue,
    });
  }
  const best = scores.sort((x, y) => y.perf - x.perf)[Math.floor(scores.length / 2)];
  rows.push({ name, path, ...best });
}
console.log("| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT | FCP |");
console.log("|---|---|---|---|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.name} (${r.path}) | ${r.perf} | ${r.a11y} | ${r.bp} | ${r.seo} | ${r.lcp} | ${r.cls} | ${r.tbt} | ${r.fcp} |`);
