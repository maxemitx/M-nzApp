# Münzapp

Münzen erfassen, einordnen und bewerten. Mobile-First-Prototyp (Next.js).

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `lib/domain` | Numismatische Regeln ohne Netz: Epochen, Münzzeichen, Plausibilität, Dubletten, Schmelzwert, Export |
| `lib/server` | Bilderkennung und Preisrecherche (Gemini oder Vercel AI Gateway), Numista, Notion, Zugangsschutz |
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
- Automatische Preise: Numista-Katalogschätzung und KI-Websuche (Gemini). Die KI-Treffer sind ungeprüft: Übernommen wird nur, was eine Seite aus den Suchquellen nennt, der Preis selbst kann trotzdem falsch gelesen sein. Quelllinks der Suche laufen nach einiger Zeit ab.
- Die KI-Websuche ist ausgeschaltet (`GEMINI_RESEARCH=1` schaltet sie ein): Googles Gratisstufe lehnt sie mit 429 ab.
- Preise aktualisieren sich beim Öffnen der App (frühestens nach 30 Tagen, drei Münzen je Besuch) oder auf Knopfdruck, nicht im Hintergrund.
- Die Anbindungen an Numista, Notion, AI Gateway Gemini und Google Sheets sind noch nicht gegen die echten Dienste getestet.
- Münzzeichen- und Epochenregeln decken Deutschland ab; andere Länder werden nur grob eingeordnet.

## Kosten: 0 €

Die App ist für den Betrieb in kostenlosen Stufen gedacht (Vercel Hobby, nur privat und nicht kommerziell).
Keine AI-Gateway-Guthaben kaufen, keine automatische Aufladung und keine Tarif-Upgrades aktivieren.
Der Sheets-Export läuft über `docs/google-sheets.gs`; Webhooks bei Zapier sind kostenpflichtig.
