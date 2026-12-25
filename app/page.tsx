"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { allCoins } from "@/lib/client/store";
import { toCsv } from "@/lib/domain/export";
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
      {albums.map((album) => {
        const inAlbum = coins!.filter((c) => c.album === album);
        return (
          <section key={album} className="tray" aria-label={album}>
            <h2><span>{album}</span><span>{inAlbum.length}</span></h2>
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
      <Link href="/erfassen" className="shutter" aria-label="Münze mit Foto erfassen">Foto</Link>
    </>
  );
}
