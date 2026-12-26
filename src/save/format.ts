import { z } from 'zod';
import type { Zustand } from '../engine/spiel';

export const VERSION = 1;
const KENNUNG = 'endzeit-spielstand';

const ganz = z.number().int().nonnegative();
const zustandSchema = z.object({
  startwert: ganz,
  zufall: ganz,
  gebiet: ganz,
  minute: ganz,
  naechsteNr: ganz,
  geplant: z.array(
    z.object({ nr: ganz, minute: ganz, art: z.enum(['tageswechsel', 'testereignis']), id: z.string() }),
  ),
  entscheidung: z.object({ id: z.string(), minute: ganz }).nullable(),
  meldungen: z.array(
    z.object({
      minute: ganz,
      art: z.enum(['spielstart', 'tageswechsel', 'testereignis', 'entscheidung']),
      id: z.string(),
      werte: z.record(z.string(), z.union([z.string(), z.number()])),
    }),
  ),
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
const umwandlungen: Record<number, (alt: Roh) => Roh> = {};

export function packe(zustand: Zustand, jetzt: Date): Spielstand {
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
