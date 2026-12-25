import { z } from "zod";

const metals = ["XAU", "XAG", "XPT", "XPD"];

/** Öffentliche Kurse ohne Schlüssel, eine Stunde zwischengespeichert. */
export async function GET(request: Request) {
  const metal = new URL(request.url).searchParams.get("metal") ?? "";
  if (!metals.includes(metal)) return Response.json({ error: "Unbekanntes Metall." }, { status: 400 });
  try {
    const load = async (url: string) => {
      const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    };
    const spot = z.object({ price: z.number().positive(), updatedAt: z.string() }).parse(await load(`https://api.gold-api.com/price/${metal}`));
    const fx = z.object({ rates: z.object({ EUR: z.number().positive() }) }).parse(await load("https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR"));
    return Response.json({ usdPerOunce: spot.price, eurPerUsd: fx.rates.EUR, updatedAt: spot.updatedAt, source: "gold-api.com, Wechselkurs EZB über frankfurter.dev" });
  } catch {
    return Response.json({ error: "Kein aktueller Metallkurs verfügbar." }, { status: 502 });
  }
}
