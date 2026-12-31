import type { Eintrag, Inhalte } from '../content/schema';
import { MINUTEN_PRO_TAG } from './kalender';

export type Mengen = Record<string, number>;

/** Was und wie viel gegessen und getrunken werden darf. */
export type Essensregel = {
  essen: string[];
  trinken: string[];
  /** Höchstmenge je Person und Tag. Ohne Eintrag unbegrenzt, 0 = nie. */
  grenzen: Mengen;
  /** Anteil des Tagesbedarfs, 1 = bis man satt ist */
  rationNahrung: number;
  rationWasser: number;
};

export type Person = {
  id: string;
  name: string;
  alter: number;
  anfuehrer: boolean;
  /** Persönlicher Verbrauch, 1 = Durchschnitt */
  verbrauch: number;
  faehigkeiten: Mengen;
  gesundheit: number;
  nahrung: number;
  wasser: number;
  energie: number;
  /** Fest zugewiesene Tätigkeit, sonst verteilt sich die Person selbst */
  fest: string | null;
  schicht: string;
  /** Eigene Essensregel, sonst gilt die allgemeine */
  regel: Essensregel | null;
  /** Heute und gestern gegessen und getrunken */
  gegessen: Mengen;
  gestern: Mengen;
  /** Was die Person gerade tut: Kennung einer Tätigkeit oder eine der Pausen */
  taetigkeit: string;
  /** Nur Anführer: bis zu dieser Minute ausgefallen */
  ausfallBis: number | null;
  /** 0 bis 100, ändert sich nur im Wochenbericht */
  moral: number;
  /** Was seit dem letzten Wochenbericht auf die Moral wirkt, siehe moral.ts */
  woche: Mengen;
  /** Wochenberichte in Folge mit sehr schlechter Moral */
  tief: number;
  /** Tage, an denen die Person noch schneller arbeitet */
  schwung: number;
  /** Macht gerade Überstunden für einen Auftrag dieser Dringlichkeit */
  ueberstunden: string | null;
};
/** Zustände, die keine Tätigkeit aus der Liste sind. `eigenarbeit`: der Anführer an seinem Platz. */
export const PAUSEN = ['schlaf', 'frei', 'bettlaegerig', 'ausgefallen', 'eigenarbeit'] as const;

export type Bauwerk = {
  art: string;
  /** 0 = wird gerade erst errichtet */
  stufe: number;
  bau: { nr: number; erledigt: number; material: Mengen } | null;
  /** Nur Felder */
  anbau: { sorte: string; fortschritt: number } | null;
  /** Begonnenes Rezept. Die Zutaten sind schon verbraucht. */
  werk: { rezept: string; auftrag: number; rest: number } | null;
};

/** Etwas zum Verschönern. `fertig` nennt je erreichter Stufe die Kennung aus zierstufen.csv. */
export type Zier = { art: string; fertig: string[]; bau: { nr: number; erledigt: number; material: Mengen; ziel: string } | null };
export const neueZier = (art: string): Zier => ({ art, fertig: [], bau: null });
/** Baustelle: Nummer des Bauplatzes oder Kennung im Lageplan */
export type Bauort = number | string;

export type Auftrag = {
  nr: number;
  rezept: string;
  /** menge: einmalig, vorrat: immer so viel auf Lager, dauer: ohne Ende */
  art: 'menge' | 'vorrat' | 'dauer';
  menge: number;
  erledigt: number;
  dringlichkeit: string;
  ablage: Ablage;
};
/** Wohin fertige Ware kommt. An das private Abteil kommen Einwohner nicht heran. */
export type Ablage = 'lager' | 'privat';

/** Was der Anführer an seinem eigenen Platz herstellt. `rest`: Stunden am begonnenen Stück, `ruht`: schläft sich aus. */
export type Eigenarbeit = { platz: number; rezept: string; menge: number; erledigt: number; ablage: Ablage; rest: number | null; ruht: boolean };

/** `tag` zählt ab Spielbeginn, 0 = erster Tag. `erledigt` in Arbeitsstunden. */
export type Feier = { anlass: string; aufwand: string; vorbereitung: number; tag: number; erledigt: number };
export type Wochenbericht = { tag: number; personen: { id: string; name: string; alt: number; neu: number; ziel: number; gruende: Mengen; gegangen: boolean }[] };

/** `verbraucht` enthält auch Zutaten, `gegessen` nur, was Leute gegessen oder getrunken haben. */
export type Tageswerte = { erzeugt: Mengen; verbraucht: Mengen; verdorben: Mengen; gegessen: Mengen; buch: Buch };
/** Ware → Quelle → Änderung, siehe buch.ts */
export type Buch = Record<string, Mengen>;
export type Bericht = Tageswerte & { tag: number; leute: number; vorrat: { nahrung: number; wasser: number } };

/** Angenommener Zettel der Pinnwand */
export type Angenommen = { zettel: string; person: string | null; seit: number };

export type Siedlung = {
  angenommen: Angenommen[];
  lager: Mengen;
  /** Privates Abteil im Lager */
  privat: Mengen;
  eigenarbeit: Eigenarbeit | null;
  feier: Feier | null;
  /** Verdiente, noch nicht gewählte Belohnung eines Fests */
  belohnung: { faktor: number } | null;
  /** An diesem Tag arbeitet niemand */
  ruhetag: number | null;
  /** Wann eine Aktion oder ein Fest zuletzt war, in Minuten */
  zuletzt: Mengen;
  wochen: Wochenbericht[];
  laschen: number;
  personen: Person[];
  bauplaetze: (Bauwerk | null)[];
  /** Kennung im Lageplan → Zustand. Unberührtes fehlt. */
  zier: Record<string, Zier>;
  /** 0 = aus, 3 = hoch */
  prioritaeten: Mengen;
  auftraege: Auftrag[];
  naechsteNr: number;
  regel: Essensregel;
  /** Verteilen sich Leute ohne feste Aufgabe von selbst? */
  automatik: boolean;
  /** Höchstens so viele Leute je Tätigkeit, ohne Eintrag unbegrenzt */
  hoechstens: Mengen;
  /** So viel Trinkwasser wird gefiltert vorgehalten, der Rest geht an Felder und Produktion. */
  trinkwasserZiel: number;
  heute: Tageswerte;
  berichte: Bericht[];
  gewarnt: { nahrung: boolean; wasser: boolean };
  verloren: boolean;
};

export const LEERER_TAG: Tageswerte = { erzeugt: {}, verbraucht: {}, verdorben: {}, gegessen: {}, buch: {} };

const LEERE_VORHABEN = { privat: {}, eigenarbeit: null, feier: null, belohnung: null, ruhetag: null, zuletzt: {}, wochen: [] };

export function neueSiedlung(inhalte: Inhalte): Siedlung {
  const { start, regeln } = inhalte;
  const bauplaetze: Siedlung['bauplaetze'] = Array.from({ length: regeln.bau.stufen[0]!.bauplaetze }, () => null);
  start.gebaeude.forEach((art, i) => (bauplaetze[i] = neuesBauwerk(inhalte, art, 1)));
  return {
    lager: { ...start.vorrat },
    ...LEERE_VORHABEN,
    laschen: start.laschen,
    personen: inhalte.startleute.map(({ herkunft: _h, frueher: _f, geschichte: _g, aussehen: _a, ...p }) => ({
      ...p, gesundheit: 100, nahrung: 100, wasser: 100, energie: 100, fest: null, schicht: inhalte.schichten[0]!.id, regel: null, gegessen: {}, gestern: {}, taetigkeit: 'frei', ausfallBis: null,
      moral: regeln.moral.start, woche: {}, tief: 0, schwung: 0, ueberstunden: null,
    })),
    bauplaetze,
    zier: {},
    prioritaeten: Object.fromEntries(inhalte.taetigkeiten.map((t) => [t.id, t.prioritaet])),
    auftraege: [],
    angenommen: [],
    naechsteNr: 1,
    regel: { essen: [...regeln.essen], trinken: [...regeln.trinken], grenzen: {}, rationNahrung: 1, rationWasser: 1 },
    automatik: true,
    hoechstens: {},
    trinkwasserZiel: start.trinkwasserZiel,
    heute: LEERER_TAG,
    berichte: [],
    gewarnt: { nahrung: false, wasser: false },
    verloren: false,
  };
}

export function neuesBauwerk(inhalte: Inhalte, art: string, stufe: number): Bauwerk {
  const istFeld = typeof gebaeude(inhalte, art).werte.flaeche_m2 === 'number';
  return { art, stufe, bau: null, anbau: istFeld ? { sorte: inhalte.anbau[0]!.id, fortschritt: 0 } : null, werk: null };
}

// ---------- Nachschlagen ----------

function finde<T>(liste: readonly T[], passt: (e: T) => boolean, was: string): T {
  const e = liste.find(passt);
  if (!e) throw new Error(`${was} gibt es nicht`);
  return e;
}
export const gebaeude = (i: Inhalte, id: string): Eintrag<'gebaeude'> => finde(i.gebaeude, (g) => g.id === id, `Gebäude „${id}“`);
export const rezept = (i: Inhalte, id: string): Eintrag<'rezepte'> => finde(i.rezepte, (r) => r.id === id, `Rezept „${id}“`);
export const item = (i: Inhalte, id: string): Eintrag<'items'> => finde(i.items, (e) => e.id === id, `Item „${id}“`);
export const sorte = (i: Inhalte, id: string): Eintrag<'anbau'> => finde(i.anbau, (e) => e.id === id, `Sorte „${id}“`);

export const zierstufe = (i: Inhalte, id: string): Eintrag<'zierstufen'> => finde(i.zierstufen, (e) => e.id === id, `Zierstufe „${id}“`);

const zahl = (w: number | string | undefined) => (typeof w === 'number' ? w : 0);

/** Wert eines Gebäudes auf einer Stufe. Listen wie `6/9/12` nennen jede Stufe, Zahlen wachsen mit der Leistung. */
export function gebaeudewert(inhalte: Inhalte, art: string, stufe: number, name: string): number {
  if (stufe < 1) return 0;
  const w = gebaeude(inhalte, art).werte[name];
  if (typeof w === 'string') return Number(w.split('/')[stufe - 1] ?? 0);
  return zahl(w) * inhalte.regeln.bau.stufen[stufe - 1]!.leistung;
}

const summeWert = (s: Siedlung, inhalte: Inhalte, name: string) =>
  s.bauplaetze.reduce((n, b) => n + (b ? gebaeudewert(inhalte, b.art, b.stufe, name) : 0), 0)
  + zierstufen(s, inhalte).reduce((n, e) => n + zahl(e.werte[name]), 0);
/** Alle fertigen Stufen auf dem ganzen Gelände */
const zierstufen = (s: Siedlung, inhalte: Inhalte) => Object.values(s.zier).flatMap((x) => x.fertig.map((id) => zierstufe(inhalte, id)));
export const schoenheit = (s: Siedlung, inhalte: Inhalte) => zierstufen(s, inhalte).reduce((n, e) => n + e.schoenheit, 0);
/** Was die Schönheit bringt: Punkte auf den Zielwert der Moral und auf jedes Fest */
export function schoenheitsbonus(s: Siedlung, inhalte: Inhalte): { moral: number; fest: number } {
  const { moralJePunkt, moralMax, festJePunkt, festMax } = inhalte.regeln.verschoenerung;
  const n = schoenheit(s, inhalte);
  return { moral: Math.min(moralMax, n * moralJePunkt), fest: Math.min(festMax, n * festJePunkt) };
}

export const betten = (s: Siedlung, inhalte: Inhalte) => summeWert(s, inhalte, 'betten');
export const kapazitaet = (s: Siedlung, inhalte: Inhalte) => summeWert(s, inhalte, 'lager_kg');
export const tank = (s: Siedlung, inhalte: Inhalte) => summeWert(s, inhalte, 'tank_l');

export const menge = (s: Siedlung, id: string) => s.lager[id] ?? 0;
export function gewicht(m: Mengen, inhalte: Inhalte): number {
  let kg = 0;
  for (const i of inhalte.items) kg += (m[i.id] ?? 0) * i.gewicht_kg;
  return kg;
}
export const platzFrei = (s: Siedlung, inhalte: Inhalte) => kapazitaet(s, inhalte) - lagergewicht(s, inhalte);
export const lagergewicht = (s: Siedlung, inhalte: Inhalte) => gewicht(s.lager, inhalte) + gewicht(s.privat, inhalte);

export function hauptstufe(s: Siedlung, inhalte: Inhalte): number {
  return s.bauplaetze.find((b) => b?.art === inhalte.regeln.bau.hauptgebaeude)?.stufe ?? 0;
}

/** Füllwert eines Lebensmittels für Menschen. */
export function fuellwert(inhalte: Inhalte, id: string, art: 'nahrung' | 'wasser'): number {
  const { werte } = item(inhalte, id);
  return art === 'wasser' ? zahl(werte.fuellt_wasser) : zahl(werte.fuellt_nahrung) || zahl(werte.fuellt_mensch);
}
export const zusatzEnergie = (inhalte: Inhalte, id: string) => zahl(item(inhalte, id).werte.energie);

/** Von unten nach oben immer dringender, unbekannte gelten als normal. */
export const dringlichkeitsrang = (i: Inhalte, id: string) => Math.max(0, i.dringlichkeit.findIndex((d) => d.id === id));
export const dringlichkeit = (i: Inhalte, id: string): Eintrag<'dringlichkeit'> => i.dringlichkeit[dringlichkeitsrang(i, id)]!;
export const hatAnfuehrerplatz = (i: Inhalte, art: string) => gebaeude(i, art).werte.anfuehrerplatz === 1;
/** Ruhetag oder Festtag */
export const istFreierTag = (s: Siedlung, minute: number) => [s.ruhetag, s.feier?.tag].includes(Math.floor(minute / MINUTEN_PRO_TAG));

export const schicht = (i: Inhalte, id: string): Eintrag<'schichten'> => i.schichten.find((e) => e.id === id) ?? i.schichten[0]!;
/** Liegt die Uhrzeit in einer der Spannen? `21-1` geht über Mitternacht. */
export const inSpanne = (stunde: number, spannen: readonly (readonly [number, number])[]) =>
  spannen.some(([von, bis]) => (von < bis ? stunde >= von && stunde < bis : stunde >= von || stunde < bis));

export const jahreszeitNr = (minute: number, { zeit }: Inhalte) =>
  Math.floor(minute / MINUTEN_PRO_TAG / zeit.tageProJahreszeit) % zeit.jahreszeiten.length;
export const jahreszeitregeln = (minute: number, inhalte: Inhalte) => inhalte.regeln.jahreszeiten[jahreszeitNr(minute, inhalte)]!;

export type Versorgung = {
  posten: { id: string; menge: number; fuellt: number }[];
  /** Summe der Füllwerte im Lager */
  vorrat: number;
  bedarfProTag: number;
  tage: number;
};

/** Vorrat an Essen oder Trinken und wie lange er ohne Nachschub bei leichter Belastung reicht. */
export function versorgung(s: Siedlung, inhalte: Inhalte, art: 'nahrung' | 'wasser', minute: number): Versorgung {
  const { regeln } = inhalte;
  const posten = (art === 'nahrung' ? s.regel.essen : s.regel.trinken)
    .map((id) => ({ id, menge: menge(s, id), fuellt: menge(s, id) * fuellwert(inhalte, id, art) }));
  const vorrat = posten.reduce((n, p) => n + p.fuellt, 0);
  const jeTag = art === 'nahrung' ? regeln.bedarf.nahrungProTag : regeln.bedarf.wasserProTag * jahreszeitregeln(minute, inhalte).wasserbedarf;
  const bedarfProTag = s.personen.reduce((n, p) => n + (p.ausfallBis === null ? p.verbrauch * jeTag : 0), 0);
  return { posten, vorrat, bedarfProTag, tage: bedarfProTag > 0 ? vorrat / bedarfProTag : Infinity };
}
