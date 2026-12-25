# Münzapp

Münzen erfassen, einordnen und bewerten. Mobile-First-Prototyp (Next.js).

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `lib/domain` | Numismatische Regeln ohne Netz: Epochen, Münzzeichen, Plausibilität, Dubletten, Schmelzwert, Export |
| `lib/server` | Bilderkennung (Vercel AI Gateway), Numista, Notion, Zugangsschutz |
| `lib/client` | Speicher im Browser (IndexedDB), Bildaufbereitung |
| `app` | Sammlung, Erfassen, Münzansicht, Einstellungen, API-Routen |
| `tests` | Playwright: Regeln (`unit`) und Abläufe auf dem Handyformat (`e2e`) |

## Starten

```bash
npm install
cp .env.example .env.local   # ausfüllen, siehe Kommentare
npm run dev
npm run build && npm test
```

Ohne Schlüssel läuft die App vollständig mit Handeingabe. Jeder Dienst meldet, dass er fehlt, statt Werte zu erfinden.

## Grundsätze

- Unbekanntes bleibt leer. Unsichere oder widersprüchliche Angaben führen zu Rückfragen.
- Preise stehen immer mit Quelle und Datum da.
- Dienste, die Geld kosten oder schreiben, laufen nur mit `APP_ACCESS_CODE`.

## Notion-Schema

```
Alben 1─n Münzen n─1 Epochen
Erhaltungsgrade 1─n Münzen 1─n Wertermittlungen
```

## Grenzen des Prototyps

- Die Sammlung liegt im Browser. Notion wird beschrieben, noch nicht zurückgelesen. Fotos gehen nicht an Notion.
- Preise kommen automatisch nur als Numista-Katalogschätzung. Auktions- und Händlerpreise werden mit Quelle von Hand eingetragen.
- Die Anbindungen an Numista, Notion, AI Gateway und Google Sheets sind noch nicht gegen die echten Dienste getestet.
- Münzzeichen- und Epochenregeln decken Deutschland ab; andere Länder werden nur grob eingeordnet.

## Kosten: 0 €

Die App ist für den Betrieb in kostenlosen Stufen gedacht (Vercel Hobby, nur privat und nicht kommerziell).
Keine AI-Gateway-Guthaben kaufen, keine automatische Aufladung und keine Tarif-Upgrades aktivieren.
Der Sheets-Export läuft über `docs/google-sheets.gs`; Webhooks bei Zapier sind kostenpflichtig.
