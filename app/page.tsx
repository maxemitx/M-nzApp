"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Overview } from "@/components/Overview";
import { api } from "@/lib/client/api";
import { allCoins, saveCoin } from "@/lib/client/store";
import { toCsv } from "@/lib/domain/export";
import { parseImport } from "@/lib/domain/import";
import type { StoredCoin } from "@/lib/domain/types";

export default function Collection() {
  const [coins, setCoins] = useState<StoredCoin[] | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    allCoins().then(setCoins, () => setMessage("Der Speicher des Browsers ist nicht verfügbar (privater Modus?)."));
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
      const result = parseImport(await file.text(), new Set((await allCoins()).map((c) => c.id)));
      if (!result) return setMessage("Diese Datei ist keine gültige Sammlungsdatei.");
      for (const coin of result.add) await saveCoin(coin);
      setCoins(await allCoins());
      setMessage(`${result.add.length} Münzen importiert.${result.skipped ? ` ${result.skipped} waren schon vorhanden.` : ""}`);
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
