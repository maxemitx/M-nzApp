import * as Sentry from "@sentry/nextjs";
import { coinSchema } from "@/lib/domain/types";
import { denied } from "@/lib/server/guard";
import { notionConfigured, syncCoin } from "@/lib/server/notion";

export const maxDuration = 60;

export async function POST(request: Request) {
  const block = denied(request);
  if (block) return block;
  if (!notionConfigured()) return Response.json({ error: "Notion ist noch nicht verbunden. Die Münze bleibt auf diesem Gerät." }, { status: 503 });
  const coin = coinSchema.safeParse(await request.json().catch(() => null));
  if (!coin.success) return Response.json({ error: "Die Münzdaten sind unvollständig." }, { status: 400 });
  try {
    return Response.json({ url: await syncCoin(coin.data) });
  } catch (error) {
    Sentry.captureException(error);
    return Response.json({ error: "Speichern in Notion ist fehlgeschlagen. Die Münze bleibt auf diesem Gerät." }, { status: 502 });
  }
}
