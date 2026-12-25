import { z } from "zod";
import { suggestAlbum } from "./albums";
import { coinSchema, type StoredCoin } from "./types";

const photo = z.string().max(2_000_000).startsWith("data:image/jpeg;base64,").nullable();
const fileSchema = z.object({ coins: z.array(coinSchema.extend({ photos: z.object({ front: photo, back: photo }) })).max(2000) });

/** Liest eine Importdatei. Vorhandene Münzen (gleiche ID) bleiben unverändert, damit nichts überschrieben wird. */
export function parseImport(json: string, existingIds: Set<string>): { add: StoredCoin[]; skipped: number } | null {
  let data: unknown;
  try { data = JSON.parse(json); } catch { return null; }
  const parsed = fileSchema.safeParse(data);
  if (!parsed.success) return null;
  const add: StoredCoin[] = [];
  const seen = new Set(existingIds);
  for (const coin of parsed.data.coins) {
    if (seen.has(coin.id)) continue;
    seen.add(coin.id);
    add.push({ ...coin, album: coin.album.trim() || suggestAlbum(coin) });
  }
  return { add, skipped: parsed.data.coins.length - add.length };
}
