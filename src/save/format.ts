import { z } from 'zod';
import { MELDUNGSARTEN, type GeladenerZustand } from '../engine/spiel';

export const VERSION = 6;
const KENNUNG = 'endzeit-spielstand';

const ganz = z.number().int().nonnegative();
const zahl = z.number();
const mengen = z.record(z.string(), zahl.nonnegative());
const punkte = z.record(z.string(), z.number());
const ablage = z.enum(['lager', 'privat']);
const tageswerte = { erzeugt: mengen, verbraucht: mengen, verdorben: mengen, gegessen: mengen.default({}), buch: z.record(z.string(), z.record(z.string(), z.number())).default({}) };
const essensregel = z.object({
  essen: z.array(z.string()), trinken: z.array(z.string()), grenzen: mengen, rationNahrung: zahl, rationWasser: zahl,
});
const siedlungSchema = z.object({
  lager: mengen,
  privat: mengen,
  eigenarbeit: z.object({ platz: ganz, rezept: z.string(), menge: ganz, erledigt: zahl, ablage, rest: zahl.nullable(), ruht: z.boolean() }).nullable(),
  feier: z.object({ anlass: z.string(), aufwand: z.string(), vorbereitung: ganz, tag: ganz, erledigt: zahl }).nullable(),
  belohnung: z.object({ faktor: zahl }).nullable(),
  ruhetag: ganz.nullable(),
  zuletzt: mengen,
  wochen: z.array(z.object({
    tag: ganz, personen: z.array(z.object({ id: z.string(), name: z.string(), alt: zahl, neu: zahl, ziel: zahl, gruende: punkte, gegangen: z.boolean() })),
  })),
  laschen: zahl,
  personen: z.array(z.object({
    id: z.string(), name: z.string(), alter: zahl, anfuehrer: z.boolean(), verbrauch: zahl, faehigkeiten: mengen,
    gesundheit: zahl, nahrung: zahl, wasser: zahl, energie: zahl,
    fest: z.string().nullable(), schicht: z.string(), regel: essensregel.nullable(), gegessen: mengen, gestern: mengen, taetigkeit: z.string(), ausfallBis: zahl.nullable(),
    moral: zahl, woche: punkte, tief: ganz, schwung: zahl, ueberstunden: z.string().nullable(),
  })),
  bauplaetze: z.array(z.object({
    art: z.string(), stufe: ganz,
    bau: z.object({ nr: ganz, erledigt: zahl, material: mengen }).nullable(),
    anbau: z.object({ sorte: z.string(), fortschritt: zahl }).nullable(),
    werk: z.object({ rezept: z.string(), auftrag: ganz, rest: zahl }).nullable(),
  }).nullable()),
  zier: z.record(z.string(), z.object({
    art: z.string(), fertig: z.array(z.string()), bau: z.object({ nr: ganz, erledigt: zahl, material: mengen, ziel: z.string() }).nullable(),
  })),
  prioritaeten: mengen,
  auftraege: z.array(z.object({
    nr: ganz, rezept: z.string(), art: z.enum(['menge', 'vorrat', 'dauer']), menge: zahl, erledigt: zahl, dringlichkeit: z.string(), ablage,
  })),
  angenommen: z.array(z.object({ zettel: z.string(), person: z.string().nullable(), seit: ganz })),
  naechsteNr: ganz,
  regel: essensregel,
  automatik: z.boolean(),
  hoechstens: mengen,
  trinkwasserZiel: zahl,
  heute: z.object(tageswerte),
  berichte: z.array(z.object({ ...tageswerte, tag: ganz, leute: ganz, vorrat: z.object({ nahrung: zahl, wasser: zahl }) })),
  gewarnt: z.object({ nahrung: z.boolean(), wasser: z.boolean() }),
  verloren: z.boolean(),
});
const zustandSchema = z.object({
  startwert: ganz,
  zufall: ganz,
  gebiet: ganz,
  minute: ganz,
  naechsteNr: ganz,
  geplant: z.array(
    z.object({ nr: ganz, minute: ganz, art: z.enum(['tageswechsel', 'testereignis', 'schritt']), id: z.string() }),
  ),
  entscheidung: z.object({ id: z.string(), minute: ganz }).nullable(),
  meldungen: z.array(
    z.object({
      minute: ganz,
      art: z.enum(MELDUNGSARTEN),
      id: z.string(),
      werte: z.record(z.string(), z.union([z.string(), z.number()])),
    }),
  ),
  /** Fehlt bei umgewandelten Ständen aus Version 1, `gleicheAb` ergänzt dann den Startzustand. */
  siedlung: siedlungSchema.nullable(),
});
const spielstandSchema = z.object({
  kennung: z.literal(KENNUNG),
  version: z.literal(VERSION),
  gespeichertAm: z.string(),
  zustand: zustandSchema,
});
export type Spielstand = z.output<typeof spielstandSchema>;

type Roh = Record<string, unknown>;
/** Schritt n wandelt Version n in Version n+1 um. Alte Schritte bleiben für immer erhalten. */
const umwandlungen: Record<number, (alt: Roh) => Roh> = {
  1: (alt) => ({ ...alt, zustand: { ...(alt.zustand as Roh), siedlung: null } }),
  // Fehlende Kennungen (Schicht, Getränke) ergänzt `gleicheAb`.
  2: (alt) => {
    const zustand = alt.zustand as Roh;
    const s = zustand.siedlung as Roh | null;
    if (!s) return alt;
    const { essen, ...rest } = s;
    const personen = (s.personen as Roh[]).map((p) => ({ ...p, schicht: '', regel: null, gegessen: {}, gestern: {} }));
    const regel = { essen, trinken: [], grenzen: {}, rationNahrung: 1, rationWasser: 1 };
    return { ...alt, zustand: { ...zustand, siedlung: { ...rest, personen, regel, automatik: true, hoechstens: {} } } };
  },
  3: (alt) => {
    const zustand = alt.zustand as Roh;
    return zustand.siedlung ? { ...alt, zustand: { ...zustand, siedlung: { ...(zustand.siedlung as Roh), angenommen: [] } } } : alt;
  },
  // Moral, Eigenarbeit, privates Abteil und Feste. Unbekannte Dringlichkeiten ersetzt `gleicheAb`.
  4: (alt) => {
    const zustand = alt.zustand as Roh;
    const s = zustand.siedlung as Roh | null;
    if (!s) return alt;
    const personen = (s.personen as Roh[]).map((p) => ({ ...p, moral: 60, woche: {}, tief: 0, schwung: 0, ueberstunden: null }));
    const auftraege = (s.auftraege as Roh[]).map((a) => ({ ...a, dringlichkeit: 'normal', ablage: 'lager' }));
    return { ...alt, zustand: { ...zustand, siedlung: { ...s, personen, auftraege, privat: {}, eigenarbeit: null, feier: null, belohnung: null, ruhetag: null, zuletzt: {}, wochen: [] } } };
  },
  5: (alt) => {
    const zustand = alt.zustand as Roh;
    return zustand.siedlung ? { ...alt, zustand: { ...zustand, siedlung: { ...(zustand.siedlung as Roh), zier: {} } } } : alt;
  },
};

export function packe(zustand: GeladenerZustand, jetzt: Date): Spielstand {
  return { kennung: KENNUNG, version: VERSION, gespeichertAm: jetzt.toISOString(), zustand };
}

/** Prüft einen gespeicherten Stand und wandelt ihn bei Bedarf um. Wirft verständliche Fehler. */
export function entpacke(roh: unknown, schritte = umwandlungen): Spielstand {
  if (!roh || typeof roh !== 'object' || (roh as Roh).kennung !== KENNUNG) {
    throw new Error('Das ist kein Spielstand dieses Spiels.');
  }
  let stand = roh as Roh;
  if (typeof stand.version !== 'number') throw new Error('Der Spielstand ist beschädigt.');
  if (stand.version > VERSION) throw new Error('Der Spielstand stammt aus einer neueren Version des Spiels.');
  while ((stand.version as number) < VERSION) {
    const von = stand.version as number;
    const schritt = schritte[von];
    if (!schritt) throw new Error('Der Spielstand ist zu alt oder beschädigt.');
    stand = { ...schritt(stand), version: von + 1 };
  }
  const ergebnis = spielstandSchema.safeParse(stand);
  if (!ergebnis.success) throw new Error('Der Spielstand ist beschädigt.');
  return ergebnis.data;
}

export function ausText(text: string): Spielstand {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    throw new Error('Die Datei ist kein lesbarer Spielstand.');
  }
  return entpacke(roh);
}
