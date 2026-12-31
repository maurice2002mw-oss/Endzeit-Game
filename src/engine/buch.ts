import type { Inhalte } from '../content/schema';
import { prognose } from './prognose';
import { rezept, type Buch, type Mengen, type Siedlung } from './siedlung';

/**
 * Jede Zu- und Abnahme im Lager trägt eine Quelle, geschrieben als `art:id:platz`.
 * Zugänge sind positiv, Abgänge negativ.
 */
export type Quellart =
  | 'rezept' | 'ernte' | 'feld' | 'brunnen' | 'filter' | 'sammeln' | 'person' | 'verdorben' | 'weggeworfen' | 'bau' | 'abriss' | 'privat' | 'feier' | 'belohnung' | 'zier';
export type Quelle = { art: Quellart; id: string; platz: number | null };

export const quelle = (art: Quellart, id = '', platz: number | null = null) => `${art}:${id}:${platz ?? ''}`;
export function liesQuelle(text: string): Quelle {
  const [art, id = '', platz = ''] = text.split(':');
  return { art: art as Quellart, id, platz: platz === '' ? null : Number(platz) };
}

export function buche(buch: Buch, id: string, woher: string, n: number): void {
  if (n === 0) return;
  const konto = (buch[id] ??= {});
  konto[woher] = (konto[woher] ?? 0) + n;
}
export const buchKopie = (b: Buch): Buch => Object.fromEntries(Object.entries(b).map(([id, konto]) => [id, { ...konto }]));

/** jetzt: pro Tag unter den aktuellen Umständen, gestern: der letzte ganze Tag, woche: Durchschnitt je Tag */
export type Zeitraum = 'jetzt' | 'gestern' | 'woche';
const WOCHE = 7;

function anteile(s: Siedlung, inhalte: Inhalte, minute: number, zeitraum: Zeitraum): { buch: Buch; faktor: number }[] {
  const gestern = s.berichte.at(-1);
  if (zeitraum === 'gestern') return gestern ? [{ buch: gestern.buch, faktor: 1 }] : [];
  if (zeitraum === 'woche') {
    const tage = s.berichte.slice(-WOCHE);
    return tage.map((b) => ({ buch: b.buch, faktor: 1 / tage.length }));
  }
  return [{ buch: prognose(s, inhalte, minute).buch, faktor: 1 }];
}

export type Bewegung = { quelle: Quelle; n: number };
export type Gruppe = { schluessel: string; art: Quellart; station: string | null; n: number; teile: Bewegung[] };

/**
 * Woher etwas kam und wohin es ging. `waren` gibt an, wie viel ein Stück zählt: `{ gericht: 1 }` für Stückzahlen
 * oder mehrere Waren mit ihrem Füllwert. Rezepte zählen dann mit Ergebnis minus Zutaten.
 */
export function bewegungen(s: Siedlung, inhalte: Inhalte, minute: number, waren: Mengen, zeitraum: Zeitraum): Gruppe[] {
  const summen = new Map<string, number>();
  for (const { buch, faktor } of anteile(s, inhalte, minute, zeitraum)) {
    for (const [id, wert] of Object.entries(waren)) {
      for (const [woher, n] of Object.entries(buch[id] ?? {})) summen.set(woher, (summen.get(woher) ?? 0) + n * wert * faktor);
    }
  }
  const gruppen = new Map<string, Gruppe>();
  for (const [text, n] of summen) {
    if (Math.abs(n) < 1e-6) continue;
    const q = liesQuelle(text);
    const station = q.art === 'rezept' ? inhalte.rezepte.find((r) => r.id === q.id)?.station ?? null : null;
    const schluessel = `${q.art}:${station ?? ''}:${n > 0 ? '+' : '-'}`;
    const g = gruppen.get(schluessel) ?? { schluessel, art: q.art, station, n: 0, teile: [] };
    g.n += n;
    g.teile.push({ quelle: q, n });
    gruppen.set(schluessel, g);
  }
  const nachGroesse = <T extends { n: number }>(liste: T[]) => liste.sort((a, b) => Math.abs(b.n) - Math.abs(a.n));
  for (const g of gruppen.values()) nachGroesse(g.teile);
  return nachGroesse([...gruppen.values()]);
}

/** Was ein Bauplatz hergestellt und verbraucht hat. */
export function platzbilanz(s: Siedlung, inhalte: Inhalte, minute: number, platz: number, zeitraum: Zeitraum): Mengen {
  const summe: Mengen = {};
  for (const { buch, faktor } of anteile(s, inhalte, minute, zeitraum)) {
    for (const [id, konto] of Object.entries(buch)) {
      for (const [woher, n] of Object.entries(konto)) if (liesQuelle(woher).platz === platz) summe[id] = (summe[id] ?? 0) + n * faktor;
    }
  }
  return summe;
}

/** Wie viel ein Rezept geliefert hat. */
export function rezeptMenge(s: Siedlung, inhalte: Inhalte, minute: number, id: string, zeitraum: Zeitraum): number {
  return bewegungen(s, inhalte, minute, { [rezept(inhalte, id).ergebnis]: 1 }, zeitraum)
    .flatMap((g) => g.teile).reduce((n, t) => n + (t.quelle.art === 'rezept' && t.quelle.id === id ? t.n : 0), 0);
}
