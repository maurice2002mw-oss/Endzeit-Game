import type { Eintrag, Inhalte } from '../content/schema';
import { MINUTEN_PRO_STUNDE, MINUTEN_PRO_TAG } from './kalender';
import { einreihen, type Geplant } from './warteschlange';
import { ganzzahl } from './zufall';

/** Meldung der Spiellogik. Kompakt als Kennung mit Werten, der Text entsteht erst in der Anzeige. */
export type Meldung = {
  minute: number;
  art: 'spielstart' | 'tageswechsel' | 'testereignis' | 'entscheidung';
  id: string;
  werte: Record<string, string | number>;
};

/** Vollständiger Spielzustand: reine Daten, wird nie verändert, sondern ersetzt. */
export type Zustand = {
  startwert: number;
  zufall: number;
  gebiet: number;
  minute: number;
  naechsteNr: number;
  geplant: Geplant[];
  /** Solange gesetzt, steht die Uhr. */
  entscheidung: { id: string; minute: number } | null;
  meldungen: Meldung[];
};

export type HaltGrund = 'ziel' | 'entscheidung' | 'ereignis';

function melde(z: Zustand, inhalte: Inhalte, m: Omit<Meldung, 'minute'>): Zustand {
  return { ...z, meldungen: [...z.meldungen, { ...m, minute: z.minute }].slice(-inhalte.zeit.maxMeldungen) };
}

function plane(z: Zustand, minute: number, art: Geplant['art'], id: string): Zustand {
  return { ...z, naechsteNr: z.naechsteNr + 1, geplant: einreihen(z.geplant, { nr: z.naechsteNr, minute, art, id }) };
}

function planeTestereignis(z: Zustand, e: Eintrag<'testereignisse'>): Zustand {
  const abstand = ganzzahl(z.zufall, e.abstand_min_h * MINUTEN_PRO_STUNDE, e.abstand_max_h * MINUTEN_PRO_STUNDE);
  return plane({ ...z, zufall: abstand.zustand }, z.minute + abstand.wert, 'testereignis', e.id);
}

const planeTageswechsel = (z: Zustand): Zustand =>
  plane(z, (Math.floor(z.minute / MINUTEN_PRO_TAG) + 1) * MINUTEN_PRO_TAG, 'tageswechsel', '');

/** Testereignisse, die im aktuellen Gebiet vorkommen. */
function aktive(z: Zustand, inhalte: Inhalte): Eintrag<'testereignisse'>[] {
  const ordner = inhalte.gebiete.find((g) => g.nr === z.gebiet)?.ordner;
  return inhalte.testereignisse.filter((e) => e.herkunft === 'basis' || e.herkunft === ordner);
}

export function neuesSpiel(inhalte: Inhalte, startwert: number): Zustand {
  const start: Zustand = {
    startwert: startwert >>> 0,
    zufall: startwert >>> 0,
    gebiet: inhalte.gebiete[0]!.nr,
    minute: inhalte.zeit.startStunde * MINUTEN_PRO_STUNDE,
    naechsteNr: 1,
    geplant: [],
    entscheidung: null,
    meldungen: [],
  };
  return gleicheAb(melde(start, inhalte, { art: 'spielstart', id: '', werte: {} }), inhalte);
}

/**
 * Passt einen geladenen Zustand an die aktuellen Inhalte an: Entferntes fällt weg,
 * neu Hinzugekommenes wird geplant. Bei unveränderten Inhalten ändert sich nichts.
 */
export function gleicheAb(alt: Zustand, inhalte: Inhalte): Zustand {
  const ereignisse = aktive(alt, inhalte);
  const bekannt = new Set(ereignisse.map((e) => e.id));
  let z: Zustand = {
    ...alt,
    geplant: alt.geplant.filter((g) => g.art !== 'testereignis' || bekannt.has(g.id)),
    entscheidung: alt.entscheidung && bekannt.has(alt.entscheidung.id) ? alt.entscheidung : null,
  };
  if (!z.geplant.some((g) => g.art === 'tageswechsel')) z = planeTageswechsel(z);
  for (const e of ereignisse) {
    if (!z.geplant.some((g) => g.art === 'testereignis' && g.id === e.id)) z = planeTestereignis(z, e);
  }
  return z;
}

function fuehreAus(z: Zustand, g: Geplant, inhalte: Inhalte): Zustand {
  if (g.art === 'tageswechsel') {
    return planeTageswechsel(melde(z, inhalte, { art: 'tageswechsel', id: '', werte: { tag: g.minute / MINUTEN_PRO_TAG + 1 } }));
  }
  const e = inhalte.testereignisse.find((t) => t.id === g.id);
  if (!e) return z;
  const danach = planeTestereignis(melde(z, inhalte, { art: 'testereignis', id: e.id, werte: {} }), e);
  return e.unterbricht ? { ...danach, entscheidung: { id: e.id, minute: z.minute } } : danach;
}

/**
 * Rechnet bis zur Zielminute und springt dabei von Ereignis zu Ereignis.
 * Hält vorher an, wenn eine Entscheidung nötig wird. In welchen Schritten man
 * vorrückt, ändert das Ergebnis nicht.
 */
export function rueckeVor(
  start: Zustand,
  inhalte: Inhalte,
  bisMinute: number,
  optionen: { haltBeiEreignis?: boolean } = {},
): { zustand: Zustand; grund: HaltGrund } {
  const ziel = Math.floor(bisMinute);
  let z = start;
  while (z.entscheidung === null) {
    const g = z.geplant[0];
    if (!g || g.minute > ziel) {
      return { zustand: ziel > z.minute ? { ...z, minute: ziel } : z, grund: 'ziel' };
    }
    z = fuehreAus({ ...z, minute: g.minute, geplant: z.geplant.slice(1) }, g, inhalte);
    if (optionen.haltBeiEreignis && g.art !== 'tageswechsel' && z.entscheidung === null) {
      return { zustand: z, grund: 'ereignis' };
    }
  }
  return { zustand: z, grund: 'entscheidung' };
}

/** Beantwortet die offene Entscheidung. Danach darf die Uhr weiterlaufen. */
export function entscheide(z: Zustand, inhalte: Inhalte, aktion: string): Zustand {
  if (!z.entscheidung) throw new Error('Es ist keine Entscheidung offen');
  const { id } = z.entscheidung;
  const e = inhalte.testereignisse.find((t) => t.id === id);
  if (!e?.aktionen.includes(aktion)) throw new Error(`Unbekannte Aktion „${aktion}“`);
  return melde({ ...z, entscheidung: null }, inhalte, { art: 'entscheidung', id, werte: { aktion } });
}
