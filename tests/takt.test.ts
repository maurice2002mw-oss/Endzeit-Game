import { expect, it } from 'vitest';
import { Takt } from '../src/ui/takt';

const summe = (tempo: number, ms: number, anzahl: number) => {
  const t = new Takt();
  let s = 0;
  for (let i = 0; i < anzahl; i++) s += t.schlag(ms, tempo);
  return s;
};

it('eine Sekunde ist eine Spielminute, bei jeder Geschwindigkeit genau', () => {
  for (const tempo of [0.5, 1, 3, 5, 15, 30, 60]) expect(summe(tempo, 250, 240)).toBe(60 * tempo);
});
it('zählt bis x30 jede Minute einzeln', () => {
  for (const tempo of [1, 3, 5, 15, 30]) {
    const t = new Takt();
    for (let i = 0; i < 300; i++) expect(t.schlag(33, tempo)).toBeLessThanOrEqual(1);
  }
});
it('holt lange Aussetzer nicht nach', () => {
  expect(new Takt().schlag(3_600_000, 1)).toBe(1);
});
