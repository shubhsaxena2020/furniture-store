import "server-only";

/**
 * OPTIONAL model assist for search: only when AI_BASE_URL, AI_API_KEY and AI_MODEL are all set
 * (any OpenAI-compatible endpoint). The model only rewrites the shopper's words into a short catalogue
 * query; ranking stays in the built-in engine. Any failure or a 2.5 s timeout falls back silently.
 */
export async function rewriteQuery(q: string): Promise<{ query: string; engine: string } | null> {
  const base = process.env.AI_BASE_URL;
  const key = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  if (!base || !key || !model) return null;
  try {
    const r = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify({
        model,
        stream: false,
        temperature: 0,
        max_tokens: 60,
        messages: [
          { role: "system", content: "Rewrite an Indian furniture shopper's search (English, Hindi or Hinglish) into a short English catalogue query: product type, size (queen/king/single), seats, doors, finish/colour, wood, and 'under N' for a budget in rupees. Reply with the query only." },
          { role: "user", content: q.slice(0, 100) },
        ],
      }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const out = j.choices?.[0]?.message?.content?.trim().replace(/^["']|["']$/g, "");
    if (!out || out.length > 120) return null;
    return { query: out, engine: `${model} (query rewriting) + Darukala ranking` };
  } catch {
    return null;
  }
}
