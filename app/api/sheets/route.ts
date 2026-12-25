import * as Sentry from "@sentry/nextjs";
import { z } from "zod";
import { EXPORT_HEADERS, exportRow, safeCell } from "@/lib/domain/export";
import { coinSchema } from "@/lib/domain/types";
import { denied } from "@/lib/server/guard";

export async function POST(request: Request) {
  const block = denied(request);
  if (block) return block;
  const webhook = process.env.SHEETS_WEBHOOK_URL;
  if (!webhook) return Response.json({ error: "Google Sheets ist noch nicht verbunden. Nutze die CSV-Datei." }, { status: 503 });
  const body = z.object({ coins: z.array(coinSchema).min(1).max(1000) }).safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Die Sammlung konnte nicht gelesen werden." }, { status: 400 });
  try {
    const rows = body.data.coins.map((coin) => Object.fromEntries(exportRow(coin).map((v, i) => [EXPORT_HEADERS[i], safeCell(v)])));
    const response = await fetch(webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows }), signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Webhook antwortet mit ${response.status}`);
    return Response.json({ sent: rows.length });
  } catch (error) {
    Sentry.captureException(error);
    return Response.json({ error: "Der Export ist fehlgeschlagen. Nutze die CSV-Datei." }, { status: 502 });
  }
}
