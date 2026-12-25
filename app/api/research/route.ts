import * as Sentry from "@sentry/nextjs";
import { denied } from "@/lib/server/guard";
import { research, researchEnabled, researchInput } from "@/lib/server/research";

export const maxDuration = 60;

export async function POST(request: Request) {
  const block = denied(request);
  if (block) return block;
  if (!researchEnabled()) {
    return Response.json({ error: "Die automatische Preisrecherche ist ausgeschaltet." }, { status: 503 });
  }
  const parsed = researchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Für die Recherche fehlt mindestens der Nennwert." }, { status: 400 });
  try {
    return Response.json(await research(parsed.data, new Date().toISOString().slice(0, 10)));
  } catch (error) {
    Sentry.captureException(error);
    const quota = (error as { statusCode?: number }).statusCode === 429;
    return Response.json({ error: quota ? "Google gibt für die Websuche gerade kein freies Kontingent. Versuche es morgen oder nutze die Suchlinks." : "Die Preisrecherche ist gerade nicht verfügbar. Nutze die Suchlinks." }, { status: 502 });
  }
}
