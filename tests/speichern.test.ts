import { describe, expect, it } from 'vitest';
import { gleicheAb, neuesSpiel, rueckeVor } from '../src/engine/spiel';
import { ausText, entpacke, packe } from '../src/save/format';
import { inhalte } from './hilfe';
import { gutGeplant, laufe } from './plaene';

const zustand = laufe(gutGeplant(neuesSpiel(inhalte, 9)), 40000, () => 40000);
const stand = packe(zustand, new Date(0));

describe('Spielstand', () => {
  it('übersteht Speichern und Laden unverändert', () => {
    expect(ausText(JSON.stringify(stand)).zustand).toEqual(zustand);
  });
  it('bleibt klein', () => expect(JSON.stringify(stand).length).toBeLessThan(5_000_000));
  it('lehnt Fremdes, Beschädigtes und Neueres ab', () => {
    expect(() => ausText('{')).toThrow('lesbar');
    expect(() => ausText('null')).toThrow('kein Spielstand');
    expect(() => entpacke({ ...stand, version: 99 })).toThrow('neueren Version');
    expect(() => entpacke({ ...stand, zustand: { ...zustand, minute: 'x' } })).toThrow('beschädigt');
  });
  it('lädt einen Stand aus Etappe 1 und gibt ihm die Startsiedlung', () => {
    const alt = {
      kennung: 'endzeit-spielstand', version: 1, gespeichertAm: '2026-12-26T01:20:00.000Z',
      zustand: {
        startwert: 7, zufall: 1234, gebiet: 1, minute: 5000, naechsteNr: 9, entscheidung: null,
        geplant: [
          { nr: 5, minute: 5200, art: 'testereignis', id: 'test_wind' }, { nr: 8, minute: 5760, art: 'tageswechsel', id: '' },
          { nr: 6, minute: 5900, art: 'testereignis', id: 'test_voegel' }, { nr: 2, minute: 9000, art: 'testereignis', id: 'test_rauch' },
        ],
        meldungen: [{ minute: 360, art: 'spielstart', id: '', werte: {} }],
      },
    };
    const z = gleicheAb(entpacke(alt).zustand, inhalte);
    expect(z.minute).toBe(5000);
    expect(z.siedlung.personen).toHaveLength(5);
    expect(z.siedlung.lager.nahrung).toBe(200);
    expect(z.geplant.find((g) => g.art === 'schritt')!.minute).toBe(5010);
    expect(rueckeVor(z, inhalte, 6000).zustand.minute).toBe(6000);
  });
  it('lädt einen Stand aus Version 2 und ergänzt Schichten und Essensregeln', () => {
    const { regel, automatik: _a, hoechstens: _h, personen, ...s } = zustand.siedlung;
    const alt = { ...stand, version: 2, zustand: { ...zustand, siedlung: { ...s, essen: ['nahrung', 'gericht'], personen: personen.map(({ schicht: _s, regel: _r, gegessen: _g, gestern: _t, ...p }) => p) } } };
    const neu = gleicheAb(entpacke(alt).zustand, inhalte).siedlung;
    expect(neu.personen.every((p) => p.schicht === 'tag' && p.regel === null)).toBe(true);
    expect(neu.regel.essen).toEqual(['nahrung', 'gericht', 'verarbeitete_nahrung', 'futter']);
    expect(neu.regel.trinken).toEqual(regel.trinken);
    expect(neu.lager).toEqual(s.lager);
  });
  it('lädt einen Stand aus Version 4 und ergänzt Moral, Aufträge und Feste', () => {
    const { privat: _p, eigenarbeit: _e, feier: _f, belohnung: _b, ruhetag: _r, zuletzt: _z, wochen: _w, personen, auftraege, ...s } = zustand.siedlung;
    const alt = { ...stand, version: 4, zustand: { ...zustand, siedlung: {
      ...s, personen: personen.map(({ moral: _m, woche: _wo, tief: _t, schwung: _s, ueberstunden: _u, ...p }) => p),
      auftraege: auftraege.map(({ dringlichkeit: _d, ablage: _a, ...a }) => a),
    } } };
    const z = gleicheAb(entpacke(alt).zustand, inhalte);
    expect(z.siedlung.personen.every((p) => p.moral === 60)).toBe(true);
    expect(z.siedlung.auftraege.every((a) => a.dringlichkeit === 'normal' && a.ablage === 'lager')).toBe(true);
    expect(z.siedlung.auftraege.length).toBeGreaterThan(0);
    expect(rueckeVor(z, inhalte, z.minute + 7 * 1440).zustand.siedlung.wochen).toHaveLength(1);
  });
  it('lädt einen Stand aus Version 3 ohne angenommene Zettel', () => {
    const { angenommen: _, ...s } = zustand.siedlung;
    const neu = entpacke({ ...stand, version: 3, zustand: { ...zustand, siedlung: s } }).zustand;
    expect(neu.siedlung!.angenommen).toEqual([]);
    expect(neu.siedlung!.lager).toEqual(s.lager);
  });
  it('lädt einen Stand aus Version 5, Gebäude bleiben auch im falschen Bereich stehen', () => {
    const { zier: _, ...s } = zustand.siedlung;
    const bauplaetze = s.bauplaetze.map((b, i) => (i === 3 ? { art: 'werkstatt', stufe: 1, bau: null, anbau: null, werk: null } : b));
    const neu = gleicheAb(entpacke({ ...stand, version: 5, zustand: { ...zustand, siedlung: { ...s, bauplaetze } } }).zustand, inhalte);
    expect(neu.siedlung.zier).toEqual({});
    expect(neu.siedlung.bauplaetze).toEqual(bauplaetze);
  });
  it('wandelt alte Versionen schrittweise um', () => {
    const { zustand: z, ...rest } = stand;
    const alt = { ...rest, version: 0, alterName: z };
    expect(() => entpacke(alt)).toThrow('zu alt');
    const schritte = { 0: ({ alterName, ...r }: Record<string, unknown>) => ({ ...r, zustand: alterName }), 1: (r: Record<string, unknown>) => r, 2: (r: Record<string, unknown>) => r, 3: (r: Record<string, unknown>) => r, 4: (r: Record<string, unknown>) => r, 5: (r: Record<string, unknown>) => r };
    expect(entpacke(alt, schritte)).toEqual(stand);
  });
});
