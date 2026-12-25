import { epochCandidates } from "@/lib/domain/epochs";
import { duplicateKey } from "@/lib/domain/duplicates";
import { gradeName } from "@/lib/domain/grades";
import type { Coin } from "@/lib/domain/types";

type Page = { id: string; url: string };
const FROM_APP = /^(Katalogschätzung|Angebotspreis|Auktionszuschlag|Händlerpreis) ([0-9a-f]{8}-[0-9a-f-]{27}|numista-\d+-\d+-\w+)$/;

async function notion<T>(path: string, method: "POST" | "PATCH", body: unknown): Promise<T> {
  const response = await fetch(`https://api.notion.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, "Notion-Version": "2025-09-03", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Notion antwortet mit ${response.status}`);
  return response.json() as Promise<T>;
}

const text = (content: string) => ({ rich_text: content ? [{ text: { content: content.slice(0, 2000) } }] : [] });
const title = (content: string) => ({ title: [{ text: { content: content.slice(0, 2000) } }] });
const num = (number: number | null) => ({ number });
const rel = (page: Page | null) => ({ relation: page ? [{ id: page.id }] : [] });

async function find(source: string, property: string, kind: "title" | "rich_text", value: string): Promise<Page | null> {
  const result = await notion<{ results: Page[] }>(`/data_sources/${source}/query`, "POST", { filter: { property, [kind]: { equals: value } }, page_size: 1 });
  return result.results[0] ?? null;
}

const create = (source: string, properties: object) =>
  notion<Page>("/pages", "POST", { parent: { type: "data_source_id", data_source_id: source }, properties });

export const notionConfigured = () =>
  ["NOTION_TOKEN", "NOTION_DS_COINS", "NOTION_DS_ALBUMS", "NOTION_DS_EPOCHS", "NOTION_DS_GRADES", "NOTION_DS_VALUES"].every((key) => process.env[key]);

/** Legt die Münze an oder aktualisiert sie (Abgleich über App-ID). Fotos bleiben auf dem Gerät. */
export async function syncCoin(coin: Coin) {
  const env = process.env;
  const epochs = epochCandidates(coin.country, coin.currency, coin.year, coin.mintMark);
  const epoch = epochs.length === 1 ? await find(env.NOTION_DS_EPOCHS!, "Schlüssel", "rich_text", epochs[0]!.key) : null;
  const grade = coin.grade ? await find(env.NOTION_DS_GRADES!, "Kürzel", "rich_text", coin.grade) : null;
  const album = (await find(env.NOTION_DS_ALBUMS!, "Name", "title", coin.album)) ?? (await create(env.NOTION_DS_ALBUMS!, { Name: title(coin.album) }));
  const name = [coin.denomination, coin.currency, coin.year ?? "Jahr unbekannt", coin.country].filter(Boolean).join(" ");

  const properties = {
    Name: title(name), "App-ID": text(coin.id), Land: text(coin.country), Nominal: text(coin.denomination),
    "Währung": text(coin.currency), "Prägejahr": num(coin.year), "Prägestätte": text(coin.mint),
    "Münzzeichen": text(coin.mintMark), Material: text(coin.material), Feingehalt: num(coin.fineness),
    "Gewicht g": num(coin.weightG), Anzahl: num(coin.quantity), "Kaufpreis EUR": num(coin.purchaseEur), "Durchmesser mm": num(coin.diameterMm), Randschrift: text(coin.edge),
    Besonderheiten: text(coin.notes),
    Zustandsbeschreibung: text([coin.proof ? "Polierte Platte." : "", coin.grade ? `${gradeName(coin.grade)}.` : "", coin.conditionNotes].filter(Boolean).join(" ")),
    Katalogreferenz: text(coin.catalogRef), "Katalog-Link": { url: coin.catalogUrl }, Erkennung: { select: { name: coin.status } },
    "Dubletten-Schlüssel": text(duplicateKey(coin) ?? ""), "Bild-Hash": text(coin.imageHash ?? ""),
    Album: rel(album), Epoche: rel(epoch), Erhaltungsgrad: rel(grade),
  };

  const existing = await find(env.NOTION_DS_COINS!, "App-ID", "rich_text", coin.id);
  const page = existing
    ? await notion<Page>(`/pages/${existing.id}`, "PATCH", { properties })
    : await create(env.NOTION_DS_COINS!, properties);

  const keys = new Set<string>();
  for (const value of coin.values) {
    const key = `${value.kind} ${value.id}`;
    keys.add(key);
    const data = {
      Name: title(key), "Münze": rel(page), Art: { select: { name: value.kind } },
      "Von EUR": num(value.fromEur), "Bis EUR": num(value.toEur), Erhaltung: text(value.grade ? gradeName(value.grade) : ""),
      Quelle: text(value.source), "Quellen-Link": { url: value.url }, Stand: { date: { start: value.date } },
    };
    const found = await find(env.NOTION_DS_VALUES!, "Name", "title", key);
    if (found) await notion(`/pages/${found.id}`, "PATCH", { properties: data });
    else await create(env.NOTION_DS_VALUES!, data);
  }

  // In der App entfernte Preise auch in Notion entfernen. Von Hand angelegte Einträge bleiben.
  const linked = await notion<{ results: (Page & { properties: { Name: { title: { plain_text: string }[] } } })[] }>(
    `/data_sources/${env.NOTION_DS_VALUES}/query`, "POST", { filter: { property: "Münze", relation: { contains: page.id } }, page_size: 100 });
  for (const entry of linked.results) {
    const name = entry.properties.Name.title.map((t) => t.plain_text).join("");
    if (FROM_APP.test(name) && !keys.has(name)) await notion(`/pages/${entry.id}`, "PATCH", { in_trash: true });
  }
  return page.url;
}
