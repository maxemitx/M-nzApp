import { notionConfigured } from "@/lib/server/notion";
import { researchEnabled } from "@/lib/server/research";

export const dynamic = "force-dynamic";

/** Nur ja/nein, keine Werte. */
export function GET() {
  return Response.json({
    accessCode: Boolean(process.env.APP_ACCESS_CODE),
    recognition: Boolean(process.env.GEMINI_API_KEY || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL),
    research: researchEnabled(),
    catalog: Boolean(process.env.NUMISTA_API_KEY),
    notion: notionConfigured(),
    sheets: Boolean(process.env.SHEETS_WEBHOOK_URL),
  });
}
