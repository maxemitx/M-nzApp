import Link from "next/link";
import { eur } from "@/components/Values";
import { summarize } from "@/lib/domain/summary";
import type { StoredCoin } from "@/lib/domain/types";

const span = (r: { from: number; to: number }) => (r.from === r.to ? eur(r.from) : `${eur(r.from)} bis ${eur(r.to)}`);

export function Overview({ coins }: { coins: StoredCoin[] }) {
  const s = summarize(coins);
  return (
    <section className="flip" aria-label="Übersicht">
      <p className="total">{s.pieces === s.unpriced ? "Noch kein Sammlerwert belegt" : span(s.value)}</p>
      <p className="muted">
        {s.pieces} {s.pieces === 1 ? "Münze" : "Münzen"}
        {s.unpriced > 0 && `, davon ${s.unpriced} ohne belegten Preis`}
        {s.paid > 0 && `. Bezahlt: ${eur(s.paid)}`}
      </p>
      {s.gain && <p className="muted">Gewinn oder Verlust bei {s.compared} {s.compared === 1 ? "Münze" : "Münzen"} mit Kauf- und Marktpreis: {span(s.gain)}</p>}
      {s.top.length > 1 && (
        <>
          <h2>Am wertvollsten</h2>
          <ol className="values">
            {s.top.map(({ coin, range }) => (
              <li key={coin.id}>
                <Link href={`/muenze?id=${coin.id}`}>{[coin.denomination, coin.currency, coin.year].filter(Boolean).join(" ") || "Unbestimmt"}</Link>: {span(range)}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
