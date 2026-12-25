import * as Sentry from "@sentry/nextjs";
import { denied } from "@/lib/server/guard";
import { issuePrices, searchTypes, typeDetails } from "@/lib/server/numista";

const id = (value: string | null) => (value && /^\d{1,10}$/.test(value) ? Number(value) : null);

export async function GET(request: Request) {
  const block = denied(request);
  if (block) return block;
  if (!process.env.NUMISTA_API_KEY) {
    return Response.json({ error: "Keine Katalogquelle verbunden. Trage Preise mit Quelle selbst ein." }, { status: 503 });
  }
  const params = new URL(request.url).searchParams;
  const type = id(params.get("type"));
  const issue = id(params.get("issue"));
  const query = params.get("q")?.slice(0, 200);
  try {
    if (type && issue) return Response.json(await issuePrices(type, issue));
    if (type) return Response.json(await typeDetails(type));
    if (query) return Response.json(await searchTypes(query));
    return Response.json({ error: "Suchbegriff fehlt." }, { status: 400 });
  } catch (error) {
    Sentry.captureException(error);
    const rejected = error instanceof Error && error.message.endsWith(" 401");
    return Response.json({ error: rejected ? "Numista lehnt den Schlüssel ab. Prüfe NUMISTA_API_KEY in Vercel." : "Der Katalog ist gerade nicht erreichbar." }, { status: 502 });
  }
}
