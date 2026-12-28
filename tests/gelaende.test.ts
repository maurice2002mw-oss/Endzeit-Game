import { expect, it } from 'vitest';
import { PLATZ } from '../src/ui/bauten';
import { gelaendeHoehe, GELAENDE_BREITE } from '../src/ui/karte';
import { route, wegenetz } from '../src/ui/wege';
import { inhalte } from './hilfe';

const plaene = inhalte.gebiete.flatMap((g) => (g.gelaende ? [g.gelaende] : []));
const stufen = inhalte.regeln.bau.stufen.map((x) => x.bauplaetze);

it('Bauplätze überdecken sich nicht und liegen im Zaun', () => {
  for (const { plaetze } of plaene) {
    plaetze.forEach(([x, y], i) => {
      expect(x - PLATZ / 2).toBeGreaterThan(2);
      expect(x + PLATZ / 2).toBeLessThan(GELAENDE_BREITE - 2);
      for (const [a, b] of plaetze.slice(i + 1)) expect(Math.abs(a - x) >= PLATZ || Math.abs(b - y) >= PLATZ).toBe(true);
    });
  }
});

it('auf jeder Ausbaustufe führt ein Weg von jeder Tür zum Lagerfeuer', () => {
  for (const g of plaene) for (const n of stufen) {
    const netz = wegenetz(g, n);
    const feuer = netz.tueren.at(-1)!;
    for (const tuer of netz.tueren.slice(0, -1)) {
      const weg = route(netz, tuer, feuer);
      expect(weg.at(-1)).toEqual(netz.punkte[feuer]);
      expect(weg.every((p) => p.y < gelaendeHoehe(g, n))).toBe(true);
    }
  }
});
