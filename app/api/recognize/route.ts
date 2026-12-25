import * as Sentry from "@sentry/nextjs";
import { z } from "zod";
import { denied } from "@/lib/server/guard";
import { recognize } from "@/lib/server/recognize";

export const maxDuration = 100;

const body = z.object({
  images: z.array(z.string().startsWith("data:image/jpeg;base64,").max(2_000_000)).min(1).max(2),
});

export async function POST(request: Request) {
  const block = denied(request);
  if (block) return block;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Die Fotos konnten nicht gelesen werden." }, { status: 400 });
  try {
    return Response.json(await recognize(parsed.data.images));
  } catch (error) {
    Sentry.captureException(error);
    return Response.json({ error: "Die Erkennung ist gerade nicht verfügbar. Du kannst die Angaben selbst eintragen." }, { status: 502 });
  }
}
