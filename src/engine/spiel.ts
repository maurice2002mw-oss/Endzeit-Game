import type { Eintrag, Inhalte } from '../content/schema';
import { siedlungsschritt, tagesabschluss } from './arbeit';
import { feiere, istFeststunde } from './feste';
import { istWochenende, merke, tagesmoral, wochenabschluss } from './moral';
import { erledigte } from './pinnwand';
import { MINUTEN_PRO_STUNDE, MINUTEN_PRO_TAG } from './kalender';
import { dringlichkeit, dringlichkeitsrang, neueSiedlung, PAUSEN, type Essensregel, type Person, type Siedlung } from './siedlung';
import { einreihen, type Geplant } from './warteschlange';
import { ganzzahl, naechsterZufall } from './zufall';

export const MELDUNGSARTEN = [
  'spielstart', 'tageswechsel', 'testereignis', 'entscheidung',
  'bau_fertig', 'ernte', 'auftrag_fertig', 'mangel', 'gestorben', 'ausfall', 'rueckkehr', 'verloren', 'zettel_erledigt',
  'unfall', 'fest', 'wochenbericht', 'verlaesst', 'zier_fertig',
] as const;
const AUFGABE_FERTIG = new Set<string>(['bau_fertig', 'ernte', 'auftrag_fertig', 'zettel_erledigt', 'fest', 'zier_fertig']);
/** Hält die Zeit an, sobald jemand zusieht oder vorspult. */
const WARNUNG = new Set<string>(['mangel', 'gestorben', 'ausfall', 'unfall', 'verlaesst']);

/** Meldung der Spiellogik. Kompakt als Kennung mit Werten, der Text entsteht erst in der Anzeige. */
export type Meldung = {
  minute: number;
  art: (typeof MELDUNGSARTEN)[number];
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
  siedlung: Siedlung;
};
/** Stände aus Etappe 1 kennen noch keine Siedlung. */
export type GeladenerZustand = Omit<Zustand, 'siedlung'> & { siedlung: Siedlung | null };

export type HaltGrund = 'ziel' | 'entscheidung' | 'ereignis' | 'aufgabe' | 'warnung' | 'verloren';
export type Halt = { haltBeiEreignis?: boolean; haltBeiAufgabe?: boolean; haltBeiWarnung?: boolean };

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
function aktive(z: { gebiet: number }, inhalte: Inhalte): Eintrag<'testereignisse'>[] {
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
    siedlung: neueSiedlung(inhalte),
  };
  return gleicheAb(melde(start, inhalte, { art: 'spielstart', id: '', werte: {} }), inhalte);
}

/**
 * Passt einen geladenen Zustand an die aktuellen Inhalte an: Entferntes fällt weg,
 * neu Hinzugekommenes wird geplant. Bei unveränderten Inhalten ändert sich nichts.
 */
export function gleicheAb(alt: GeladenerZustand, inhalte: Inhalte): Zustand {
  const ereignisse = aktive(alt, inhalte);
  const bekannt = new Set(ereignisse.map((e) => e.id));
  let z: Zustand = {
    ...alt,
    geplant: alt.geplant.filter((g) => g.art !== 'testereignis' || bekannt.has(g.id)),
    entscheidung: alt.entscheidung && bekannt.has(alt.entscheidung.id) ? alt.entscheidung : null,
    siedlung: alt.siedlung ? gleicheSiedlungAb(alt.siedlung, inhalte) : neueSiedlung(inhalte),
  };
  if (!z.geplant.some((g) => g.art === 'tageswechsel')) z = planeTageswechsel(z);
  if (!z.geplant.some((g) => g.art === 'schritt')) {
    const { schrittMinuten } = inhalte.regeln;
    z = plane(z, Math.ceil(z.minute / schrittMinuten) * schrittMinuten, 'schritt', '');
  }
  for (const e of ereignisse) {
    if (!z.geplant.some((g) => g.art === 'testereignis' && g.id === e.id)) z = planeTestereignis(z, e);
  }
  return z;
}

function gleicheRegelAb(r: Essensregel, { regeln }: Inhalte): Essensregel {
  const ordne = (alt: string[], neu: string[]) => [...alt.filter((id) => neu.includes(id)), ...neu.filter((id) => !alt.includes(id))];
  return { ...r, essen: ordne(r.essen, regeln.essen), trinken: ordne(r.trinken, regeln.trinken) };
}

/** Entfernt Verweise auf Inhalte, die es nicht mehr gibt, und ergänzt neue Tätigkeiten und Lebensmittel. */
function gleicheSiedlungAb(s: Siedlung, inhalte: Inhalte): Siedlung {
  const kennt = (liste: { id: string }[], id: string) => liste.some((e) => e.id === id);
  const { taetigkeiten, rezepte } = inhalte;
  return {
    ...s,
    lager: Object.fromEntries(Object.entries(s.lager).filter(([id]) => kennt(inhalte.items, id))),
    personen: s.personen.map((p) => ({
      ...p,
      fest: p.fest !== null && kennt(taetigkeiten, p.fest) ? p.fest : null,
      schicht: kennt(inhalte.schichten, p.schicht) ? p.schicht : inhalte.schichten[0]!.id,
      regel: p.regel && gleicheRegelAb(p.regel, inhalte),
      taetigkeit: kennt(taetigkeiten, p.taetigkeit) || (PAUSEN as readonly string[]).includes(p.taetigkeit) ? p.taetigkeit : 'frei',
    })),
    bauplaetze: s.bauplaetze.map((b) => (b && kennt(inhalte.gebaeude, b.art)
      ? {
          ...b,
          werk: b.werk && kennt(rezepte, b.werk.rezept) ? b.werk : null,
          anbau: b.anbau && !kennt(inhalte.anbau, b.anbau.sorte) ? { sorte: inhalte.anbau[0]!.id, fortschritt: 0 } : b.anbau,
        }
      : null)),
    zier: Object.fromEntries(Object.entries(s.zier).filter(([, x]) => kennt(inhalte.zier, x.art)).map(([id, x]) => {
      const passt = (e: string, stufe: number) => inhalte.zierstufen.some((y) => y.id === e && y.zier === x.art && y.stufe === stufe);
      const bis = x.fertig.findIndex((e, i) => !passt(e, i + 1));
      const fertig = bis < 0 ? x.fertig : x.fertig.slice(0, bis);
      const { bau } = x;
      return [id, { ...x, fertig, bau: bau && (passt(bau.ziel, fertig.length + 1) || passt(bau.ziel, fertig.length)) ? bau : null }];
    })),
    prioritaeten: Object.fromEntries(taetigkeiten.map((t) => [t.id, s.prioritaeten[t.id] ?? t.prioritaet])),
    privat: Object.fromEntries(Object.entries(s.privat).filter(([id]) => kennt(inhalte.items, id))),
    eigenarbeit: s.eigenarbeit && kennt(rezepte, s.eigenarbeit.rezept) ? s.eigenarbeit : null,
    feier: s.feier && kennt(inhalte.anlaesse, s.feier.anlass) && kennt(inhalte.aufwand, s.feier.aufwand) ? s.feier : null,
    auftraege: s.auftraege.filter((a) => kennt(rezepte, a.rezept)).map((a) => ({ ...a, dringlichkeit: inhalte.dringlichkeit[dringlichkeitsrang(inhalte, a.dringlichkeit)]!.id })),
    angenommen: s.angenommen.filter((a) => kennt(inhalte.pinnwand, a.zettel)),
    regel: gleicheRegelAb(s.regel, inhalte),
  };
}

/** Überstunden können schiefgehen. Gewürfelt wird nur, wenn jemand welche macht. */
function unfaelle(s: Siedlung, inhalte: Inhalte, zufall: number, melde: (p: Person, schaden: number) => void): { siedlung: Siedlung; zufall: number } {
  const { schrittMinuten, unfall } = inhalte.regeln;
  const personen = s.personen.map((p) => {
    const risiko = p.ueberstunden ? (dringlichkeit(inhalte, p.ueberstunden).unfall_h * schrittMinuten) / MINUTEN_PRO_STUNDE : 0;
    if (risiko <= 0) return p;
    const wurf = naechsterZufall(zufall);
    zufall = wurf.zustand;
    if (wurf.wert >= risiko) return p;
    const schaden = ganzzahl(zufall, unfall.schadenMin, unfall.schadenMax);
    zufall = schaden.zustand;
    melde(p, schaden.wert);
    // Ein Unfall allein ist nie tödlich.
    return merke({ ...p, gesundheit: Math.max(Math.min(1, p.gesundheit), p.gesundheit - schaden.wert) }, 'unfall');
  });
  return { siedlung: { ...s, personen }, zufall };
}

function fuehreAus(z: Zustand, g: Geplant, inhalte: Inhalte): Zustand {
  if (g.art === 'schritt') {
    const neue: Omit<Meldung, 'minute'>[] = [];
    let siedlung = siedlungsschritt(z.siedlung, inhalte, z.minute, (art, id, werte = {}) => neue.push({ art, id, werte }));
    const nachUnfall = unfaelle(siedlung, inhalte, z.zufall, (p, schaden) => neue.push({ art: 'unfall', id: p.id, werte: { name: p.name, schaden } }));
    siedlung = nachUnfall.siedlung;
    const tote = neue.filter((m) => m.art === 'gestorben').length;
    if (tote > 0) siedlung = { ...siedlung, personen: siedlung.personen.map((p) => merke(p, 'tod', tote)) };
    if (!siedlung.verloren && istFeststunde(siedlung, inhalte, z.minute)) {
      const f = feiere(siedlung, inhalte, z.minute);
      siedlung = f.siedlung;
      neue.push({ art: 'fest', id: f.anlass, werte: { note: f.note, belohnung: f.belohnung } });
    }
    const fertig = erledigte({ siedlung, minute: z.minute }, inhalte);
    if (fertig.length > 0) {
      siedlung = { ...siedlung, angenommen: siedlung.angenommen.filter((a) => !fertig.includes(a)) };
      for (const a of fertig) {
        const wer = a.person === null ? null : siedlung.personen.find((p) => p.id === a.person);
        // Stirbt jemand, verfällt sein Wunsch ohne Erfolgsmeldung.
        if (wer === undefined) continue;
        siedlung = { ...siedlung, personen: siedlung.personen.map((p) => (wer === null ? merke(p, 'aufgabe') : p.id === wer!.id ? merke(p, 'wunsch') : p)) };
        neue.push({ art: 'zettel_erledigt', id: a.zettel, werte: wer ? { name: wer.name } : {} });
      }
    }
    const danach = neue.reduce((y, m) => melde(y, inhalte, m), { ...z, siedlung, zufall: nachUnfall.zufall });
    return plane(danach, z.minute + inhalte.regeln.schrittMinuten, 'schritt', '');
  }
  if (g.art === 'tageswechsel') {
    let abends = { ...z, siedlung: z.siedlung.verloren ? z.siedlung : tagesmoral(tagesabschluss(z.siedlung, inhalte, z.minute), inhalte, z.minute) };
    if (!z.siedlung.verloren && istWochenende(z.minute, inhalte)) {
      const { siedlung, gegangen, schnitt } = wochenabschluss(abends.siedlung, inhalte, z.minute);
      abends = melde({ ...abends, siedlung }, inhalte, { art: 'wochenbericht', id: '', werte: { schnitt: Math.round(schnitt) } });
      for (const p of gegangen) abends = melde(abends, inhalte, { art: 'verlaesst', id: p.id, werte: { name: p.name } });
    }
    return planeTageswechsel(melde(abends, inhalte, { art: 'tageswechsel', id: '', werte: { tag: g.minute / MINUTEN_PRO_TAG + 1 } }));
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
  optionen: Halt = {},
): { zustand: Zustand; grund: HaltGrund } {
  const ziel = Math.floor(bisMinute);
  let z = start;
  while (z.entscheidung === null) {
    if (z.siedlung.verloren) return { zustand: z, grund: 'verloren' };
    const g = z.geplant[0];
    if (!g || g.minute > ziel) {
      return { zustand: ziel > z.minute ? { ...z, minute: ziel } : z, grund: 'ziel' };
    }
    const letzte = z.meldungen.at(-1);
    z = fuehreAus({ ...z, minute: g.minute, geplant: z.geplant.slice(1) }, g, inhalte);
    if (z.entscheidung !== null || z.siedlung.verloren) continue;
    const neu = z.meldungen.slice(letzte ? z.meldungen.lastIndexOf(letzte) + 1 : 0);
    if (optionen.haltBeiWarnung && neu.some((m) => WARNUNG.has(m.art))) return { zustand: z, grund: 'warnung' };
    if (optionen.haltBeiAufgabe && neu.some((m) => AUFGABE_FERTIG.has(m.art))) return { zustand: z, grund: 'aufgabe' };
    if (optionen.haltBeiEreignis && g.art === 'testereignis') return { zustand: z, grund: 'ereignis' };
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
