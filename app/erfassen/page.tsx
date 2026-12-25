"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CoinForm, fromForm, toForm, type FormState } from "@/components/CoinForm";
import { api } from "@/lib/client/api";
import { imageHash, prepareImage } from "@/lib/client/image";
import { allCoins, saveCoin } from "@/lib/client/store";
import { suggestAlbum } from "@/lib/domain/albums";
import { findDuplicates, type Duplicate } from "@/lib/domain/duplicates";
import { emptyAttributes, type AttributeKey, type Attributes, type GradeCode, type StoredCoin } from "@/lib/domain/types";
import { validate, type Issue } from "@/lib/domain/validate";

type Recognition = { isCoin: false } | { isCoin: true; attributes: Attributes; grade: GradeCode | null; conditionNotes: string; uncertain: AttributeKey[]; issues: Issue[] };
const SIDES = ["front", "back"] as const;
const LABEL = { front: "Vorderseite", back: "Rückseite" };

export default function Capture() {
  const router = useRouter();
  const [photos, setPhotos] = useState<StoredCoin["photos"]>({ front: null, back: null });
  const [form, setForm] = useState<FormState>(() => toForm({ ...emptyAttributes, grade: null, proof: false, conditionNotes: "", album: "", quantity: 1, purchaseEur: null }));
  const [issues, setIssues] = useState<Issue[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [recognized, setRecognized] = useState(false);
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [ready, setReady] = useState(false);
  const [uncertain, setUncertain] = useState<AttributeKey[]>([]);
  /** Selbst eingetragene Felder überschreibt die Erkennung nicht. */
  const typed = useRef(new Set<string>());
  useEffect(() => setReady(true), []);

  async function pick(side: (typeof SIDES)[number], file: File | undefined) {
    if (!file) return;
    try {
      const data = await prepareImage(file);
      setPhotos((p) => ({ ...p, [side]: data }));
      setMessage("");
    } catch {
      setMessage("Dieses Bildformat kann der Browser nicht lesen. Nimm ein JPG oder PNG.");
    }
  }

  async function recognizeCoin() {
    setBusy(true);
    setMessage("");
    const images = [photos.front, photos.back].filter(Boolean);
    const result = await api<Recognition>("/api/recognize", { method: "POST", body: JSON.stringify({ images }) });
    setBusy(false);
    if ("error" in result) return setMessage(result.error);
    const found = result.data;
    if (!found.isCoin) return setMessage("Auf dem Foto ist keine Münze zu erkennen. Fotografiere sie einzeln vor ruhigem Hintergrund.");
    setForm((f) => {
      const next = toForm({ ...found.attributes, grade: found.grade, conditionNotes: found.conditionNotes, proof: f.proof, album: f.album, quantity: 1, purchaseEur: null });
      for (const key of typed.current) Object.assign(next, { [key]: f[key as keyof FormState] });
      return next;
    });
    setIssues(found.issues.filter((i) => !typed.current.has(i.field)));
    setUncertain(found.uncertain.filter((k) => !typed.current.has(k)));
    setRecognized(true);
    setConfirmed(false);
  }

  function change(next: FormState) {
    const edited = (Object.keys(next) as (keyof FormState)[]).filter((k) => next[k] !== form[k]);
    edited.forEach((k) => (next[k] === "" ? typed.current.delete(k) : typed.current.add(k)));
    setUncertain((list) => list.filter((k) => !edited.includes(k)));
    setForm(next);
    setDuplicates([]);
    setConfirmed(false);
    // Eine Rückfrage ist erledigt, sobald das Feld bearbeitet wurde.
    setIssues((list) => list.filter((i) => next[i.field as keyof FormState] === form[i.field as keyof FormState]));
  }

  async function save() {
    const draft = fromForm(form);
    const open = [...issues, ...validate(draft).filter((v) => !issues.some((i) => i.field === v.field))];
    const coin: StoredCoin = {
      ...draft,
      uncertain,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      album: draft.album.trim() || suggestAlbum(draft),
      status: open.length ? "Rückfrage offen" : recognized ? "bestätigt" : "manuell",
      catalogRef: "", catalogUrl: null, values: [], mintage: null, checkedAt: null, history: [], photos,
      imageHash: photos.front ? await imageHash(photos.front) : null,
    };
    // Erst zeigen, was offen oder doppelt ist; der zweite Tipp speichert.
    if (!confirmed) {
      const found = findDuplicates(coin, await allCoins());
      if (found.length || open.length) {
        setIssues(open);
        setDuplicates(found);
        return setConfirmed(true);
      }
    }
    try {
      await saveCoin(coin);
      router.push(`/muenze?id=${coin.id}`);
    } catch {
      setMessage("Speichern fehlgeschlagen. Ist der Speicher des Geräts voll?");
    }
  }

  const hasData = Boolean(photos.front || form.denomination || form.country);

  return (
    <>
      <h1>Münze erfassen</h1>
      <p className="muted">Münzen nicht reinigen oder polieren: Das kann den Sammlerwert stark mindern.</p>
      <div className="finders">
        {SIDES.map((side) => (
          <label key={side} className="finder">
            {photos[side] ? <img src={photos[side]} alt={LABEL[side]} /> : <span>{LABEL[side]}<br />fotografieren</span>}
            <input type="file" accept="image/*" aria-label={`Foto ${LABEL[side]}`} disabled={!ready} onChange={(e) => pick(side, e.target.files?.[0])} />
          </label>
        ))}
      </div>
      <button onClick={recognizeCoin} disabled={!photos.front || busy}>{busy ? "Wird ausgelesen …" : "Foto auswerten"}</button>
      {message && <p className="notice" role="alert">{message}</p>}
      {issues.length > 0 && (
        <div className="notice" role="status">
          <strong>Bitte prüfe nach:</strong>
          <ul>{issues.map((i) => <li key={i.field}>{i.message}</li>)}</ul>
        </div>
      )}
      {recognized && <p className="muted">Die Angaben stammen aus der Bilderkennung und können falsch sein. Prüfe sie vor dem Speichern.</p>}
      <CoinForm value={form} asked={issues.map((i) => i.field)} onChange={change} />
      {duplicates.length > 0 && (
        <div className="notice" role="status">
          <strong>Mögliche Dublette:</strong>
          <ul>{duplicates.map((d) => <li key={d.coin.id}>{d.coin.denomination} {d.coin.currency} {d.coin.year} ({d.reason})</li>)}</ul>
        </div>
      )}
      <button onClick={save} disabled={!hasData}>{confirmed ? "Trotzdem speichern" : "Münze speichern"}</button>
    </>
  );
}
