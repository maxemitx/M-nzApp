import { marketRange } from "./export";
import type { Coin } from "./types";

type Range = { from: number; to: number };
const add = (a: Range, b: Range): Range => ({ from: a.from + b.from, to: a.to + b.to });
const zero: Range = { from: 0, to: 0 };

/** Nur belegte Preise zählen. Münzen ohne Preis werden ausgewiesen, nicht geschätzt. */
export function summarize<T extends Pick<Coin, "values" | "quantity" | "purchaseEur">>(coins: T[]) {
  let value = zero;
  let gain = zero;
  let paid = 0;
  let pieces = 0;
  let unpriced = 0;
  let compared = 0;
  const priced: { coin: T; range: Range }[] = [];
  for (const coin of coins) {
    pieces += coin.quantity;
    paid += (coin.purchaseEur ?? 0) * coin.quantity;
    const market = marketRange(coin);
    if (!market) { unpriced += coin.quantity; continue; }
    priced.push({ coin, range: market });
    const total = { from: market.from * coin.quantity, to: market.to * coin.quantity };
    value = add(value, total);
    if (coin.purchaseEur !== null) {
      compared += coin.quantity;
      const cost = coin.purchaseEur * coin.quantity;
      gain = add(gain, { from: total.from - cost, to: total.to - cost });
    }
  }
  const top = priced.sort((a, b) => b.range.to - a.range.to).slice(0, 3);
  return { pieces, unpriced, value, paid, gain: compared ? gain : null, compared, top };
}
