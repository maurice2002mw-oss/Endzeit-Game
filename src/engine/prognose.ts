import type { Eintrag, Inhalte } from '../content/schema';
import { ernteMenge, siedlungsschritt, tagesabschluss } from './arbeit';
import { bewegungen, buche, buchKopie, liesQuelle, quelle } from './buch';
import { MINUTEN_PRO_STUNDE, MINUTEN_PRO_TAG } from './kalender';
import { fuellwert, LEERER_TAG, type Bauort, type Buch, type Mengen, type Siedlung } from './siedlung';

/** `plan`: was jede Person zu jeder vollen Stunde des Tages tut (Uhrzeit 0 bis 23). */
export type Prognose = { buch: Buch; plan: Record<string, string[]> };

// Reine Funktion der Siedlung, deshalb darf das Ergebnis gemerkt werden. Der Spielzustand ändert sich dadurch nie.
const gemerkt = new WeakMap<Inhalte, WeakMap<Siedlung, Prognose>>();

/**
 * Rechnet mit den echten Regeln einen Tag voraus, wenn der Spieler nichts ändert.
 * Ernten zählen anteilig nach dem Wachstum des Tages, sonst spränge die Anzeige am Erntetag.
 */
export function prognose(s: Siedlung, inhalte: Inhalte, minute: number): Prognose {
  let merker = gemerkt.get(inhalte);
  if (!merker) gemerkt.set(inhalte, (merker = new WeakMap()));
  const alt = merker.get(s);
  if (alt) return alt;
  const neu = rechne(s, inhalte, minute);
  merker.set(s, neu);
  return neu;
}

function rechne(start: Siedlung, inhalte: Inhalte, minute: number): Prognose {
  const { schrittMinuten } = inhalte.regeln;
  let s: Siedlung = { ...start, heute: LEERER_TAG, berichte: [] };
  const plan: Prognose['plan'] = Object.fromEntries(s.personen.map((p) => [p.id, Array.from({ length: 24 }, () => 'frei')]));
  const erster = (Math.floor(minute / schrittMinuten) + 1) * schrittMinuten;
  for (let m = erster; m < erster + MINUTEN_PRO_TAG; m += schrittMinuten) {
    if (m % MINUTEN_PRO_TAG === 0) s = tagesabschluss(s, inhalte, m);
    s = siedlungsschritt(s, inhalte, m, () => {});
    if (m % MINUTEN_PRO_STUNDE === 0) for (const p of s.personen) plan[p.id]![(m % MINUTEN_PRO_TAG) / MINUTEN_PRO_STUNDE] = p.taetigkeit;
  }
  const buch = buchKopie(s.heute.buch);
  for (const b of s.berichte) for (const [id, konto] of Object.entries(b.buch)) for (const [woher, n] of Object.entries(konto)) buche(buch, id, woher, n);

  const ernten = Object.keys(buch.nahrung ?? {}).filter((q) => liesQuelle(q).art === 'ernte');
  s.bauplaetze.forEach((b, platz) => {
    const vorher = start.bauplaetze[platz]?.anbau;
    if (!b?.anbau || !vorher || b.stufe === 0) return;
    const voll = ernteMenge(b, inhalte, minute);
    const woher = quelle('ernte', b.anbau.sorte, platz);
    const geerntet = voll > 0 ? Math.round((buch.nahrung?.[woher] ?? 0) / voll) : 0;
    buche(buch, 'nahrung', `${woher}+`, Math.max(0, b.anbau.fortschritt - vorher.fortschritt + geerntet) * voll);
  });
  if (buch.nahrung) {
    for (const q of ernten) delete buch.nahrung[q];
    for (const q of Object.keys(buch.nahrung).filter((x) => x.endsWith('+'))) {
      buch.nahrung[q.slice(0, -1)] = buch.nahrung[q]!;
      delete buch.nahrung[q];
    }
  }
  return { buch, plan };
}

const BAUVORSCHAU_TAGE = 10;
const bauende = new WeakMap<Siedlung, Map<Bauort, number | null>>();
/** Wann die Baustelle an diesem Ort fertig wird, wenn der Spieler nichts ändert. `null`: nicht in absehbarer Zeit. */
export function fertigUm(start: Siedlung, inhalte: Inhalte, minute: number, ort: Bauort): number | null {
  let merker = bauende.get(start);
  if (!merker) bauende.set(start, (merker = new Map()));
  if (merker.has(ort)) return merker.get(ort)!;
  const { schrittMinuten } = inhalte.regeln;
  let s: Siedlung = { ...start, heute: LEERER_TAG, berichte: [] };
  let ende: number | null = null;
  const erster = (Math.floor(minute / schrittMinuten) + 1) * schrittMinuten;
  for (let m = erster; m < erster + BAUVORSCHAU_TAGE * MINUTEN_PRO_TAG && ende === null; m += schrittMinuten) {
    if (m % MINUTEN_PRO_TAG === 0) s = tagesabschluss(s, inhalte, m);
    s = siedlungsschritt(s, inhalte, m, () => {});
    if (!(typeof ort === 'number' ? s.bauplaetze[ort] : s.zier[ort])?.bau) ende = m;
  }
  merker.set(ort, ende);
  return ende;
}

/** Änderung einer Ware pro Tag unter den aktuellen Umständen. */
export const proTag = (s: Siedlung, inhalte: Inhalte, minute: number, id: string): number =>
  Object.values(prognose(s, inhalte, minute).buch[id] ?? {}).reduce((a, b) => a + b, 0);

/** Gewinn und Verbrauch pro Tag als Füllwert. Beim Kochen zählt nur, was ein Gericht mehr satt macht als seine Zutaten. */
export function tagesbilanz(s: Siedlung, inhalte: Inhalte, art: 'nahrung' | 'wasser', minute: number) {
  const ids = art === 'nahrung' ? s.regel.essen : s.regel.trinken;
  const waren = Object.fromEntries(ids.map((id) => [id, fuellwert(inhalte, id, art)]));
  let gewinn = 0;
  let verbrauch = 0;
  for (const g of bewegungen(s, inhalte, minute, waren, 'jetzt')) {
    if (g.n > 0) gewinn += g.n;
    else verbrauch -= g.n;
  }
  return { waren, gewinn, verbrauch };
}

/** Die nächste Ernte bei gleichbleibender Pflege, oder null, wenn gerade nichts wächst. */
export function naechsteErnte(s: Siedlung, inhalte: Inhalte, minute: number): { tage: number; menge: number } | null {
  const { buch } = prognose(s, inhalte, minute);
  const ernten = s.bauplaetze.flatMap((b, platz) => {
    if (!b?.anbau || b.stufe === 0) return [];
    const menge = ernteMenge(b, inhalte, minute);
    const amTag = (buch.nahrung?.[quelle('ernte', b.anbau.sorte, platz)] ?? 0) / Math.max(1, menge);
    return amTag > 0 ? [{ tage: Math.max(0, 1 - b.anbau.fortschritt) / amTag, menge }] : [];
  });
  return ernten.sort((x, y) => x.tage - y.tage)[0] ?? null;
}

/** Was eine Tätigkeit pro Tag insgesamt bringt und verbraucht. */
export function arbeitsbilanz(s: Siedlung, inhalte: Inhalte, minute: number, t: Eintrag<'taetigkeiten'>): Mengen {
  const summe: Mengen = {};
  for (const [id, konto] of Object.entries(prognose(s, inhalte, minute).buch)) {
    for (const [woher, n] of Object.entries(konto)) {
      const q = liesQuelle(woher);
      const passt = t.art === 'sammeln' ? q.art === 'sammeln' && q.id === t.id
        : t.gebaeude !== null && q.platz !== null && q.art !== 'bau' && s.bauplaetze[q.platz]?.art === t.gebaeude;
      if (passt) summe[id] = (summe[id] ?? 0) + n;
    }
  }
  return summe;
}
