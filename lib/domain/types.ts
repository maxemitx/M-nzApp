import { z } from "zod";

export const GRADE_CODES = ["st", "vz", "ss", "s", "sge", "ge"] as const;
export type GradeCode = (typeof GRADE_CODES)[number];

export const VALUE_KINDS = ["Katalogschätzung", "Angebotspreis", "Auktionszuschlag", "Händlerpreis", "Schmelzwert"] as const;

export const valuationSchema = z.object({
  id: z.string(),
  kind: z.enum(VALUE_KINDS),
  fromEur: z.number().nonnegative(),
  toEur: z.number().nonnegative(),
  grade: z.enum(GRADE_CODES).nullable(),
  source: z.string().min(1).max(200),
  url: z.url({ protocol: /^https$/ }).nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type Valuation = z.infer<typeof valuationSchema>;

const text = z.string().max(500);

/** Merkmale, die auf der Münze ablesbar oder messbar sind. Unbekannt = leer bzw. null. */
export const attributesSchema = z.object({
  country: text,
  denomination: text,
  currency: text,
  year: z.number().int().nullable(),
  mintMark: text,
  mint: text,
  material: text,
  fineness: z.number().min(0).max(1).nullable(),
  weightG: z.number().positive().nullable(),
  diameterMm: z.number().positive().nullable(),
  edge: text,
  notes: text,
});
export type Attributes = z.infer<typeof attributesSchema>;
export type AttributeKey = keyof Attributes;

export const ATTRIBUTE_KEYS = Object.keys(attributesSchema.shape) as [keyof z.infer<typeof attributesSchema>, ...(keyof z.infer<typeof attributesSchema>)[]];

export const coinSchema = attributesSchema.extend({
  /** Von der Erkennung als unsicher gemeldet und noch nicht bestätigt. */
  uncertain: z.array(z.enum(ATTRIBUTE_KEYS)).max(20),
  id: z.string().min(1).max(64),
  createdAt: z.string(),
  grade: z.enum(GRADE_CODES).nullable(),
  proof: z.boolean(),
  conditionNotes: z.string().max(2000),
  catalogRef: text,
  catalogUrl: z.url({ protocol: /^https$/ }).nullable(),
  album: z.string().max(100),
  quantity: z.number().int().min(1).max(10000).default(1),
  /** Bezahlter Preis je Stück. */
  purchaseEur: z.number().nonnegative().nullable().default(null),
  status: z.enum(["bestätigt", "Rückfrage offen", "manuell"]),
  imageHash: z.string().max(64).nullable(),
  values: z.array(valuationSchema).max(50),
  /** Auflage laut Katalog oder Recherche; null = unbekannt. */
  mintage: z.number().int().positive().nullable().default(null),
  /** Tag der letzten Preisprüfung. */
  checkedAt: z.string().max(10).nullable().default(null),
  /** Eigene Schätzung je Prüftag, für den Wertverlauf. */
  history: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), eur: z.number().nonnegative() })).max(120).default([]),
});
export type Coin = z.infer<typeof coinSchema>;
export type StoredCoin = Coin & { photos: { front: string | null; back: string | null } };

export const emptyAttributes: Attributes = {
  country: "", denomination: "", currency: "", year: null, mintMark: "", mint: "",
  material: "", fineness: null, weightG: null, diameterMm: null, edge: "", notes: "",
};
