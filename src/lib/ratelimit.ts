/** Best-effort in-memory rate limit per server instance (forms only; furniture-ms enforces its own limits). */
const hits = new Map<string, number[]>();

export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

export const clientKey = (req: Request) => (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
