import { describe, expect, it } from 'vitest';
import { MINUTEN_PRO_TAG } from '../src/engine/kalender';
import { stimmung } from '../src/ui/stimmung';
import { inhalte } from './hilfe';

const { zeit } = inhalte;
const JAHR = zeit.tageProJahreszeit * zeit.jahreszeiten.length * MINUTEN_PRO_TAG;
const um = (tag: number, stunde: number) => stimmung(tag * MINUTEN_PRO_TAG + stunde * 60, zeit);
const kanaele = (f: string) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));

describe('Stimmung', () => {
  it('liefert übers ganze Jahr gültige Farben ohne sichtbare Sprünge', () => {
    let vorher = stimmung(0, zeit);
    for (let m = 5; m <= JAHR; m += 5) {
      const jetzt = stimmung(m, zeit);
      for (const [name, farbe] of Object.entries(jetzt.farben)) {
        if (!/^#[0-9a-f]{6}$/.test(farbe)) throw new Error(`${name} bei Minute ${m}: ${farbe}`);
        const alt = kanaele(vorher.farben[name as keyof typeof vorher.farben]);
        const sprung = Math.max(...kanaele(farbe).map((k, i) => Math.abs(k - alt[i]!)));
        if (sprung > 16) throw new Error(`${name} springt bei Minute ${m} um ${sprung}`);
      }
      vorher = jetzt;
    }
  });

  it('ist mittags hell, nachts dunkel und zeigt Sonne oder Mond', () => {
    expect(um(0, 13)).toMatchObject({ helligkeit: 1, gestirn: { art: 'sonne', weg: 0.5 } });
    expect(um(0, 1)).toMatchObject({ helligkeit: 0, gestirn: { art: 'mond', weg: 0.5 } });
  });

  it('unterscheidet die Jahreszeiten', () => {
    const mittage = zeit.jahreszeiten.map((_, i) => um(i * zeit.tageProJahreszeit + 5, 13));
    expect(new Set(mittage.map((s) => s.farben.boden)).size).toBe(4);
    expect(mittage.map((s) => s.schnee)).toEqual([0, 0, 0, 1]);
  });
});
