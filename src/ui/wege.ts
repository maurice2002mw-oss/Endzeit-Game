import type { Gelaende } from '../content/schema';

export type Punkt = { x: number; y: number };
/** So weit liegt der Weg unter der Mitte eines Bauplatzes. */
const VOR_DER_TUER = 28;
/** Ein Bauplatz ist an jeden Hauptweg angeschlossen, der höchstens so weit entfernt ist. */
const NAH = 32;

export type Wegenetz = { punkte: Punkt[]; nachbarn: number[][]; /** Punkt vor jedem Bauplatz, danach der an der Feuerstelle */ tueren: number[] };

/** Verbindet die Bauplätze über die Hauptwege. Grundlage für gezeichnete Wege und herumlaufende Leute. */
export function wegenetz(g: Gelaende, plaetze: number): Wegenetz {
  const punkte: Punkt[] = [];
  const nachbarn: number[][] = [];
  const neu = (x: number, y: number) => { nachbarn.push([]); return punkte.push({ x, y }) - 1; };
  const verbinde = (a: number, b: number) => { nachbarn[a]!.push(b); nachbarn[b]!.push(a); };
  const anWeg = new Map<number, number[]>(g.hauptwege.map((x) => [x, []]));
  const ziele = [...g.plaetze.slice(0, plaetze), g.feuerstelle];
  const tueren = ziele.map(([x, y], i) => {
    const tuer = neu(x, y + (i < ziele.length - 1 ? VOR_DER_TUER : 12));
    for (const weg of g.hauptwege) {
      if (Math.abs(weg - x) > NAH) continue;
      const kreuzung = neu(weg, punkte[tuer]!.y);
      anWeg.get(weg)!.push(kreuzung);
      verbinde(tuer, kreuzung);
    }
    return tuer;
  });
  for (const kreuzungen of anWeg.values()) {
    kreuzungen.sort((a, b) => punkte[a]!.y - punkte[b]!.y);
    for (let i = 1; i < kreuzungen.length; i++) verbinde(kreuzungen[i - 1]!, kreuzungen[i]!);
  }
  return { punkte, nachbarn, tueren };
}

/** Kürzester Weg nach Anzahl der Abschnitte, ohne den Startpunkt. Leer, wenn es keinen gibt. */
export function route(netz: Wegenetz, von: number, nach: number): Punkt[] {
  const herkunft = new Map<number, number>([[von, von]]);
  const reihe = [von];
  for (let i = 0; i < reihe.length && !herkunft.has(nach); i++) {
    for (const n of netz.nachbarn[reihe[i]!]!) if (!herkunft.has(n)) { herkunft.set(n, reihe[i]!); reihe.push(n); }
  }
  if (!herkunft.has(nach)) return [];
  const weg: Punkt[] = [];
  for (let p = nach; p !== von; p = herkunft.get(p)!) weg.unshift(netz.punkte[p]!);
  return weg;
}
