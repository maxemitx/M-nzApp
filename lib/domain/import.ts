import { z } from "zod";
import { suggestAlbum } from "./albums";
import { coinSchema, type StoredCoin } from "./types";

const photo = z.string().max(2_000_000).startsWith("data:image/jpeg;base64,").nullable();
const fileSchema = z.object({ coins: z.array(coinSchema.extend({ photos: z.object({ front: photo, back: photo }) })).max(2000) });

/**
 * Liest eine Importdatei. Bei vorhandenen Münzen (gleiche ID) wird nur ergänzt, was fehlt:
 * neue Preise, Erhaltung, Auflage und Prüfdatum. Eigene Eingaben bleiben unverändert.
 */
export function parseImport(json: string, existing: StoredCoin[]): { add: StoredCoin[]; update: StoredCoin[]; skipped: number } | null {
  let data: unknown;
  try { data = JSON.parse(json); } catch { return null; }
  const parsed = fileSchema.safeParse(data);
  if (!parsed.success) return null;
  const known = new Map(existing.map((c) => [c.id, c]));
  const add: StoredCoin[] = [];
  const update: StoredCoin[] = [];
  const seen = new Set<string>();
  for (const coin of parsed.data.coins) {
    if (seen.has(coin.id)) continue;
    seen.add(coin.id);
    const old = known.get(coin.id);
    if (!old) {
      add.push({ ...coin, album: coin.album.trim() || suggestAlbum(coin) });
      continue;
    }
    const fresh = coin.values.filter((v) => !old.values.some((o) => o.id === v.id));
    const grade = old.grade ?? coin.grade;
    const mintage = old.mintage ?? coin.mintage;
    if (!fresh.length && grade === old.grade && mintage === (old.mintage ?? null)) continue;
    const dates = new Set((old.history ?? []).map((h) => h.date));
    update.push({
      ...old, grade, mintage,
      conditionNotes: old.conditionNotes || coin.conditionNotes,
      values: [...old.values, ...fresh].slice(-50),
      checkedAt: [old.checkedAt, coin.checkedAt].filter((d): d is string => Boolean(d)).sort().at(-1) ?? null,
      history: [...(old.history ?? []), ...coin.history.filter((h) => !dates.has(h.date))].sort((a, b) => a.date.localeCompare(b.date)).slice(-120),
    });
  }
  return { add, update, skipped: parsed.data.coins.length - add.length - update.length };
}
