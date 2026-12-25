export const CODE_KEY = "muenzapp.code";

/** Fehler kommen als lesbarer Satz zurück, auch ohne Netz. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<{ data: T } | { error: string }> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", "x-app-code": localStorage.getItem(CODE_KEY) ?? "" },
    });
    const body = await response.json();
    return response.ok ? { data: body as T } : { error: body.error ?? "Das hat nicht geklappt." };
  } catch {
    return { error: "Keine Verbindung zum Server." };
  }
}
