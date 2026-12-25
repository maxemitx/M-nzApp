import { z } from "zod";

// Numista API v3. Antworten werden streng geprüft; was nicht passt, gilt als "keine Daten".
const BASE = "https://api.numista.com/v3";

async function get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    headers: { "Numista-API-Key": process.env.NUMISTA_API_KEY! },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Numista antwortet mit ${response.status}`);
  return schema.parse(await response.json());
}

export function searchTypes(query: string) {
  return get(`/types?lang=de&count=8&q=${encodeURIComponent(query)}`, z.object({
    types: z.array(z.object({
      id: z.number(), title: z.string(),
      issuer: z.object({ name: z.string() }).optional(),
      min_year: z.number().optional(), max_year: z.number().optional(),
    })),
  }));
}

export async function typeDetails(id: number) {
  const type = await get(`/types/${id}?lang=de`, z.object({
    url: z.url(),
    weight: z.number().optional(),
    size: z.number().optional(),
    composition: z.object({ text: z.string().optional() }).optional(),
    references: z.array(z.object({ catalogue: z.object({ code: z.string() }), number: z.string() })).optional(),
  }));
  const issues = await get(`/types/${id}/issues?lang=de`, z.array(z.object({
    id: z.number(), year: z.number().optional(), gregorian_year: z.number().optional(), mint_letter: z.string().optional(), mintage: z.number().optional(),
  })));
  return { type, issues };
}

export function issuePrices(typeId: number, issueId: number) {
  return get(`/types/${typeId}/issues/${issueId}/prices?currency=EUR`, z.object({
    currency: z.literal("EUR"),
    prices: z.array(z.object({ grade: z.enum(["g", "vg", "f", "vf", "xf", "au", "unc"]), price: z.number().nonnegative() })),
  }));
}
