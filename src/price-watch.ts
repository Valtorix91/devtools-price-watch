import { z } from "zod";

const BASE_URL = "https://api.infrai.cc";

export const watchRequest = z.object({
  catalogItem: z.string().min(1),
  referenceAmount: z.number().nonnegative(),
  domains: z.array(z.string()).min(1)
});

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };
type SearchResult = { url: string; title?: string };
type SearchResponse = { query: string; results: SearchResult[]; raw_vendor_payload?: unknown };

export function shouldAlert(amount: number, referenceAmount: number): boolean {
  return amount < referenceAmount;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function call<T>(key: string, path: string, body: Record<string, unknown>, requestId: string): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": requestId },
      body: JSON.stringify(body)
    });
    const envelope = await response.json() as Envelope<T>;
    if (response.status === 429 && attempt < 2) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "0");
      await delay(Math.max(retryAfter * 1000, 250 * 2 ** attempt));
      continue;
    }
    if (!envelope.ok) throw new Error(envelope.error?.message ?? envelope.error?.code ?? "Infrai request rejected");
    if (!response.ok) throw new Error(`Infrai HTTP ${response.status}`);
    return envelope.data as T;
  }
  throw new Error("Infrai request retry budget exhausted");
}

export async function runWatch(raw: unknown, key = process.env.INFRAI_API_KEY): Promise<{ matches: SearchResult[]; scheduled: boolean }> {
  if (!key) throw new Error("INFRAI_API_KEY is required");
  const input = watchRequest.parse(raw);
  const found = await call<SearchResponse>(key, "/v1/web/search", {
    query: `${input.catalogItem} price`, max_results: 10, include_domains: input.domains, exclude_domains: []
  }, `search-${input.catalogItem}`);
  const matches = found.results.filter((item) => Boolean(item.url));
  await call(key, "/v1/cron/create", {
    cron_expr: "0 */6 * * *",
    task: "https://example.invalid/devtools-price-watch/check"
  }, `cron-${input.catalogItem}`);
  return { matches, scheduled: true };
}
