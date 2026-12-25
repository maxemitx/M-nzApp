"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Overview } from "@/components/Overview";
import { api } from "@/lib/client/api";
import { refreshCoin, sources, type Sources } from "@/lib/client/refresh";
import { allCoins, saveCoin } from "@/lib/client/store";
import { isStale } from "@/lib/domain/appraisal";
import { toCsv } from "@/lib/domain/export";
import { parseImport } from "@/lib/domain/import";
import type { StoredCoin } from "@/lib/domain/types";

/** Von selbst höchstens so viele Münzen je Besuch, damit das freie Kontingent reicht. */
const AUTO_LIMIT = 3;
let autoDone = false;

export default function Collection() {
  const [coins, setCoins] = useState<StoredCoin[] | null>(null);
  const [message, setMessage] = useState("");
  const [use, setUse] = useState<Sources | null>(null);
  const [checking, setChecking] = useState(false);

  async function refreshAll(list: StoredCoin[], using: Sources, quiet = false) {
    setChecking(true);
    let done = 0;
    for (const coin of list) {
      if (!quiet) setMessage(`Preise werden geprüft: ${done + 1} von ${list.length} …`);
      const r = await refreshCoin(coin, using).catch(() => ({ error: "Speichern fehlgeschlagen." }));
      if ("error" in r) {
        if (!quiet) setMessage(`${done} von ${list.length} geprüft. ${r.error}`);
        break;
      }
      done++;
      setCoins(await allCoins());
    }
    if (!quiet && done === list.length) setMessage(`${done} Münzen geprüft.`);
    setChecking(false);
  }

  useEffect(() => {
    allCoins().then(async (all) => {
      setCoins(all);
      const found = await sources();
      setUse(found);
      if (autoDone || !found.recherche) return;
      autoDone = true;
      const today = new Date().toISOString().slice(0, 10);
      const due = all.filter((c) => isStale(c.checkedAt ?? null, today)).sort((a, b) => (a.checkedAt ?? "").localeCompare(b.checkedAt ?? "")).slice(0, AUTO_LIMIT);
      if (due.length) await refreshAll(due, found, true);
    }, () => setMessage("Der Speicher des Browsers ist nicht verfügbar (privater Modus?)."));
  }, []);

  const withoutPhotos = () => (coins ?? []).map(({ photos: _, ...coin }) => coin);

  function downloadCsv() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([toCsv(withoutPhotos())], { type: "text/csv;charset=utf-8" }));
    link.download = "muenzsammlung.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      const result = parseImport(await file.text(), await allCoins());
      if (!result) return setMessage("Diese Datei ist keine gültige Sammlungsdatei.");
      for (const coin of [...result.add, ...result.update]) await saveCoin(coin);
      setCoins(await allCoins());
      setMessage(`${result.add.length} Münzen importiert.${result.update.length ? ` ${result.update.length} ergänzt.` : ""}${result.skipped ? ` ${result.skipped} unverändert.` : ""}`);
    } catch {
      setMessage("Import fehlgeschlagen. Ist der Speicher des Geräts voll?");
    }
  }

  async function sendToSheets() {
    const result = await api<{ sent: number }>("/api/sheets", { method: "POST", body: JSON.stringify({ coins: withoutPhotos() }) });
    setMessage("error" in result ? result.error : `${result.data.sent} Münzen an Google Sheets gesendet.`);
  }

  const albums = [...new Set((coins ?? []).map((c) => c.album))].sort((a, b) => a.localeCompare(b, "de"));

  return (
    <>
      <h1>Deine Sammlung</h1>
      {message && <p className="notice" role="status">{message}</p>}
      {coins?.length === 0 && <p>Noch keine Münze erfasst. Tippe unten auf „Foto“, um die erste anzulegen.</p>}
      {!!coins?.length && <Overview coins={coins} />}
      {albums.map((album) => {
        const inAlbum = coins!.filter((c) => c.album === album);
        return (
          <section key={album} className="tray" aria-label={album}>
            <h2><span>{album}</span><span>{inAlbum.reduce((n, c) => n + c.quantity, 0)}</span></h2>
            <ul className="wells">
              {inAlbum.map((coin) => (
                <li key={coin.id}>
                  <Link href={`/muenze?id=${coin.id}`}>
                    <span className="well">
                      {coin.photos.front ? <img src={coin.photos.front} alt="" /> : coin.denomination || "?"}
                    </span>
                    <span>{[coin.denomination, coin.currency].filter(Boolean).join(" ") || "Unbestimmt"}<br />{coin.year ?? "ohne Jahr"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!!coins?.length && (
        <div className="actions">
          {use && (use.recherche || use.katalog) && <button className="quiet" disabled={checking} onClick={() => refreshAll(coins, use)}>Alle Werte jetzt prüfen</button>}
          <button className="quiet" onClick={downloadCsv}>Als CSV herunterladen</button>
          <button className="quiet" onClick={sendToSheets}>An Google Sheets senden</button>
        </div>
      )}
      {coins && (
        <label>Sammlungsdatei importieren
          <input type="file" accept=".json,application/json" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      )}
      <Link href="/erfassen" className="shutter" aria-label="Münze mit Foto erfassen">Foto</Link>
    </>
  );
}
