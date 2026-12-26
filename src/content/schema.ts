import { z } from 'zod';

// Bausteine für Zellen
const text = z.string().min(1);
const zahl = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, 'keine Zahl')
  .transform(Number);
const nichtNegativ = zahl.refine((n) => n >= 0, 'darf nicht negativ sein');
const ganz = nichtNegativ.refine((n) => Number.isInteger(n), 'muss eine ganze Zahl sein');
const liste = z.string().transform((s) => (s === '' ? [] : s.split('|').map((t) => t.trim())));
const optional = z.string().transform((s) => (s === '' ? null : s));

/** `holz=30|bretter=40` */
const mengen = liste.transform((teile, ctx) => {
  const ergebnis: Record<string, number> = {};
  for (const teil of teile) {
    const [id, menge, ...rest] = teil.split('=');
    const n = Number(menge);
    if (!id || !menge || rest.length > 0 || !(n > 0)) {
      ctx.addIssue({ code: 'custom', message: `ungültige Mengenangabe „${teil}“` });
    } else if (id in ergebnis) {
      ctx.addIssue({ code: 'custom', message: `„${id}“ doppelt angegeben` });
    } else ergebnis[id] = n;
  }
  return ergebnis;
});

/** `schaden=12|munition=pfeil`: Zahlen werden Zahlen, alles andere bleibt Text. */
const werte = liste.transform((teile, ctx) => {
  const ergebnis: Record<string, number | string> = {};
  for (const teil of teile) {
    const [name, wert, ...rest] = teil.split('=');
    if (!name || !wert || rest.length > 0) {
      ctx.addIssue({ code: 'custom', message: `ungültige Wertangabe „${teil}“` });
    } else ergebnis[name] = /^-?\d+(\.\d+)?$/.test(wert) ? Number(wert) : wert;
  }
  return ergebnis;
});

const spanne = z
  .string()
  .regex(/^\d+(-\d+)?$/, 'keine Spanne wie „2-5“')
  .transform((s) => {
    const [min, max] = s.split('-').map(Number);
    return { min: min!, max: max ?? min! };
  })
  .refine((s) => s.min <= s.max, 'Spanne verkehrt herum');

/**
 * Eine Tabelle je Dateiname. Spalten mit Beschreibungen in Satzform (funktion, wirkung,
 * besonderheit, bedingung ...) sind bewusst Text. Sie werden in der jeweils zuständigen
 * Etappe durch feste Wirkungsbausteine ergänzt.
 */
export const tabellen = {
  items: z.strictObject({
    id: text, name: text, kategorie: text, gewicht_kg: nichtNegativ, gebiet: ganz, preis: nichtNegativ, werte,
  }),
  rezepte: z.strictObject({
    ergebnis: text, menge: ganz, zutaten: mengen, station: text, groesse: ganz,
    arbeitsstunden: nichtNegativ, strom_kwh: nichtNegativ, wasser_l: nichtNegativ, forschung: optional,
  }),
  gebaeude: z.strictObject({
    id: text, name: text, gruppe: text, kosten_stufe1: mengen, kw: nichtNegativ, arbeitsplaetze: ganz,
    haupt: optional, neben: liste, funktion: text, forschung: optional,
  }),
  forschung: z.strictObject({
    id: text, name: text, zweig: text, gebiet: ganz, punkte: ganz, voraussetzungen: liste, wirkung: text,
  }),
  gegner: z.strictObject({
    id: text, name: text, gruppe: text, gebiet: ganz, gesundheit: ganz, schaden: nichtNegativ,
    praezision: nichtNegativ, angriff_s: nichtNegativ, reichweite_m: z.union([z.literal('fern'), nichtNegativ]),
    schutz: nichtNegativ, gruppengroesse: spanne, besonderheit: z.string(),
  }),
  orte: z.strictObject({
    id: text, name: text, grundrisse: ganz, felder_max: ganz, lage: text, raeume_spezifisch: liste,
  }),
  ereignisse: z.strictObject({
    id: text, name: text, typ: z.enum(['A', 'B', 'C']), bedingung: z.string(), aktionen: liste,
    moegliche_folgen: z.string(),
  }),
  skills_anfuehrer: z.strictObject({
    faehigkeit: text, stufe: ganz, name: text,
    raenge: z.union([z.literal('endlos'), ganz]), wirkung: text,
  }),
  testereignisse: z.strictObject({
    id: text, name: text, text, abstand_min_h: ganz, abstand_max_h: ganz,
    unterbricht: z.enum(['ja', 'nein']).transform((s) => s === 'ja'), aktionen: liste,
  }),
} as const;

export type Tabelle = keyof typeof tabellen;
/** `herkunft` ist der Inhaltsordner, aus dem ein Eintrag stammt. */
export type Eintrag<T extends Tabelle> = z.output<(typeof tabellen)[T]> & { herkunft: string };

const positiv = z.number().positive();
const stunde = z.number().int().min(0).max(23);
export const zeitSchema = z
  .strictObject({
    minutenProSekunde: positiv,
    geschwindigkeiten: z.array(positiv).min(1),
    startGeschwindigkeit: positiv,
    startStunde: stunde,
    tagAbStunde: stunde,
    nachtAbStunde: stunde,
    tageProJahreszeit: positiv.int(),
    jahreszeiten: z.array(z.string().min(1)).min(1),
    vorspulTage: z.array(positiv.int()).min(1),
    maxMeldungen: positiv.int(),
  })
  .refine((z) => z.geschwindigkeiten.includes(z.startGeschwindigkeit), 'startGeschwindigkeit fehlt in geschwindigkeiten')
  .refine((z) => z.tagAbStunde < z.nachtAbStunde, 'Tag muss vor der Nacht beginnen');
export type Zeitregeln = z.output<typeof zeitSchema>;

export const gebietSchema = z.strictObject({ nr: z.number().int().positive(), name: z.string().min(1) });
export type Gebiet = z.output<typeof gebietSchema> & { ordner: string };

export type Inhalte = { [T in Tabelle]: Eintrag<T>[] } & { zeit: Zeitregeln; gebiete: Gebiet[] };
