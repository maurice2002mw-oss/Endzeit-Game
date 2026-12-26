import { describe, expect, it } from 'vitest';
import { datum, MINUTEN_PRO_TAG } from '../src/engine/kalender';
import { entscheide, gleicheAb, neuesSpiel, rueckeVor, type Zustand } from '../src/engine/spiel';
import { einreihen, type Geplant } from '../src/engine/warteschlange';
import { ganzzahl } from '../src/engine/zufall';
import { inhalte } from './hilfe';

const VIER_WOCHEN = 28 * MINUTEN_PRO_TAG;

/** Läuft bis zum Ziel in Schritten beliebiger Länge und beantwortet Entscheidungen sofort. */
function laufe(start: Zustand, ziel: number, schritt: (n: number) => number, haltBeiEreignis = false): Zustand {
  let z = start;
  for (let n = 0; z.minute < ziel || z.entscheidung; n++) {
    if (z.entscheidung) {
      const id = z.entscheidung.id;
      z = entscheide(z, inhalte, inhalte.testereignisse.find((e) => e.id === id)!.aktionen[0]!);
    } else z = rueckeVor(z, inhalte, Math.min(ziel, z.minute + schritt(n)), { haltBeiEreignis }).zustand;
  }
  return z;
}

describe('Kalender', () => {
  const d = (tag: number, stunde = 0) => datum((tag - 1) * MINUTEN_PRO_TAG + stunde * 60, inhalte.zeit);
  it('beginnt am 1. Tag Frühling um 6 Uhr', () => {
    expect(datum(neuesSpiel(inhalte, 1).minute, inhalte.zeit)).toEqual({
      jahr: 1, jahreszeit: 'Frühling', tag: 1, tagGesamt: 1, stunde: 6, minute: 0, nacht: false,
    });
  });
  it('wechselt Jahreszeit nach 28 und Jahr nach 112 Tagen', () => {
    expect(d(28)).toMatchObject({ jahreszeit: 'Frühling', tag: 28 });
    expect(d(29)).toMatchObject({ jahreszeit: 'Sommer', tag: 1 });
    expect(d(112)).toMatchObject({ jahreszeit: 'Winter', tag: 28, jahr: 1 });
    expect(d(113)).toMatchObject({ jahreszeit: 'Frühling', tag: 1, jahr: 2 });
  });
  it('kennt Tag und Nacht', () => {
    expect([5, 6, 19, 20].map((h) => d(1, h).nacht)).toEqual([true, false, false, true]);
  });
});

describe('Bausteine', () => {
  it('Warteschlange sortiert nach Minute, dann Nummer', () => {
    const g = (nr: number, minute: number): Geplant => ({ nr, minute, art: 'testereignis', id: '' });
    const s = [g(4, 5), g(2, 9), g(3, 5), g(1, 9), g(5, 1)].reduce<Geplant[]>(einreihen, []);
    expect(s.map((e) => e.nr)).toEqual([5, 3, 4, 1, 2]);
  });
  it('Zufall bleibt in den Grenzen, trifft sie und ist wiederholbar', () => {
    const reihe = (z: number) => Array.from({ length: 500 }, () => { const r = ganzzahl(z, 2, 5); z = r.zustand; return r.wert; });
    expect([...new Set(reihe(7))].sort()).toEqual([2, 3, 4, 5]);
    expect(reihe(7)).toEqual(reihe(7));
    expect(reihe(7)).not.toEqual(reihe(8));
  });
});

describe('Vorspulen', () => {
  it('liefert denselben Zustand wie normales Laufen', () => {
    for (const startwert of [1, 42, 4294967295]) {
      const start = neuesSpiel(inhalte, startwert);
      const ziel = start.minute + VIER_WOCHEN;
      const amStueck = laufe(start, ziel, () => VIER_WOCHEN);
      expect(amStueck.minute).toBe(ziel);
      expect(amStueck.meldungen.some((m) => m.art === 'entscheidung')).toBe(true);
      expect(laufe(start, ziel, () => 1)).toEqual(amStueck);
      expect(laufe(start, ziel, (n) => (n * 37) % 501)).toEqual(amStueck);
      expect(laufe(start, ziel, () => VIER_WOCHEN, true)).toEqual(amStueck);
    }
  });
  it('schafft 28 Tage in unter 1 Sekunde', () => {
    const start = neuesSpiel(inhalte, 5);
    const t = performance.now();
    laufe(start, start.minute + VIER_WOCHEN, () => VIER_WOCHEN);
    const ms = performance.now() - t;
    console.info(`28 Tage: ${ms.toFixed(1)} ms`);
    expect(ms).toBeLessThan(1000);
  });
  it('steht bei offener Entscheidung', () => {
    const r = rueckeVor(neuesSpiel(inhalte, 3), inhalte, VIER_WOCHEN);
    expect(r.grund).toBe('entscheidung');
    expect(rueckeVor(r.zustand, inhalte, VIER_WOCHEN * 2).zustand).toEqual(r.zustand);
    expect(() => entscheide(r.zustand, inhalte, 'Quatsch')).toThrow();
    expect(entscheide(r.zustand, inhalte, 'Beobachten').entscheidung).toBeNull();
  });
  it('hält auf Wunsch genau beim nächsten Ereignis', () => {
    const start = neuesSpiel(inhalte, 3);
    const naechstes = start.geplant.find((g) => g.art === 'testereignis')!;
    const r = rueckeVor(start, inhalte, VIER_WOCHEN, { haltBeiEreignis: true });
    expect(r.zustand.minute).toBe(naechstes.minute);
  });
  it('läuft nie rückwärts und verändert den alten Zustand nicht', () => {
    const start = neuesSpiel(inhalte, 3);
    const kopie = structuredClone(start);
    expect(rueckeVor(start, inhalte, 0).zustand).toBe(start);
    rueckeVor(start, inhalte, VIER_WOCHEN);
    expect(start).toEqual(kopie);
  });
});

describe('Abgleich mit geänderten Inhalten', () => {
  it('ändert nichts, wenn die Inhalte gleich sind', () => {
    const z = rueckeVor(neuesSpiel(inhalte, 3), inhalte, VIER_WOCHEN).zustand;
    expect(gleicheAb(z, inhalte)).toEqual(z);
  });
  it('entfernt Verschwundenes und das Spiel läuft weiter', () => {
    const z = rueckeVor(neuesSpiel(inhalte, 3), inhalte, VIER_WOCHEN).zustand;
    const ohne = { ...inhalte, testereignisse: [] };
    const neu = gleicheAb(z, ohne);
    expect(neu.entscheidung).toBeNull();
    expect(neu.geplant.map((g) => g.art)).toEqual(['tageswechsel']);
    expect(rueckeVor(neu, ohne, z.minute + VIER_WOCHEN).grund).toBe('ziel');
  });
});
