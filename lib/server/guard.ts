import { createHash, timingSafeEqual } from "node:crypto";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Geschlossen im Zweifel: ohne gesetzten Zugangscode läuft kein Dienst, der Geld kostet oder schreibt. */
export function denied(request: Request): Response | null {
  const expected = process.env.APP_ACCESS_CODE;
  if (!expected) return Response.json({ error: "Gesperrt: Auf dem Server ist kein Zugangscode (APP_ACCESS_CODE) gesetzt." }, { status: 503 });
  if (!timingSafeEqual(digest(request.headers.get("x-app-code") ?? ""), digest(expected))) {
    return Response.json({ error: "Zugangscode fehlt oder ist falsch. Trage ihn unter Einstellungen ein." }, { status: 401 });
  }
  return null;
}
