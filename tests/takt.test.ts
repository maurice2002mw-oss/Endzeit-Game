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
it('holt lange Aussetzer nicht nach', () => {
  expect(new Takt().schlag(3_600_000, 1)).toBe(1);
});
