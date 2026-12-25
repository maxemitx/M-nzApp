import * as Sentry from "@sentry/nextjs";
import { denied } from "@/lib/server/guard";
import { research, researchInput } from "@/lib/server/research";

export const maxDuration = 60;

export async function POST(request: Request) {
  const block = denied(request);
  if (block) return block;
  if (!process.env.GEMINI_API_KEY) {
    return Response.json({ error: "Keine Preisrecherche verbunden (GEMINI_API_KEY fehlt)." }, { status: 503 });
  }
  const parsed = researchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Für die Recherche fehlt mindestens der Nennwert." }, { status: 400 });
  try {
    return Response.json(await research(parsed.data, new Date().toISOString().slice(0, 10)));
  } catch (error) {
    Sentry.captureException(error);
    return Response.json({ error: "Die Preisrecherche ist gerade nicht verfügbar oder das freie Kontingent ist verbraucht." }, { status: 502 });
  }
}
