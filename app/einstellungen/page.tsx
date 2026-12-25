"use client";

import { useEffect, useState } from "react";
import { api, CODE_KEY } from "@/lib/client/api";

type Status = { accessCode: boolean; recognition: boolean; research: boolean; catalog: boolean; notion: boolean; sheets: boolean };
const ROWS: [keyof Status, string][] = [["accessCode", "Zugangscode"], ["recognition", "Bilderkennung"], ["research", "Preisrecherche (Gemini)"], ["catalog", "Katalog (Numista)"], ["notion", "Notion"], ["sheets", "Google Sheets"]];

export default function Settings() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setCode(localStorage.getItem(CODE_KEY) ?? "");
    api<Status>("/api/status").then((r) => "data" in r && setStatus(r.data));
  }, []);

  return (
    <>
      <h1>Einstellungen</h1>
      <form className="flip" onSubmit={(e) => { e.preventDefault(); localStorage.setItem(CODE_KEY, code); setSaved(true); }}>
        <label>Zugangscode<input type="password" autoComplete="current-password" value={code} onChange={(e) => { setCode(e.target.value); setSaved(false); }} /></label>
        <button>Code speichern</button>
        {saved && <p className="muted" role="status">Code auf diesem Gerät gespeichert.</p>}
      </form>
      <h2>Verbindungen auf dem Server</h2>
      <ul className="values">
        {ROWS.map(([key, label]) => <li key={key}>{label}: {status ? (status[key] ? "eingerichtet" : "nicht eingerichtet") : "unbekannt"}</li>)}
      </ul>
      <p className="muted">Deine Münzen und Fotos liegen in diesem Browser. Löschst du die Browserdaten, sind sie weg; sichere sie in Notion oder als CSV.</p>
    </>
  );
}
