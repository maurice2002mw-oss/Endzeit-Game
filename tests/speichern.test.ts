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
  it('wandelt alte Versionen schrittweise um', () => {
    const { zustand: z, ...rest } = stand;
    const alt = { ...rest, version: 0, alterName: z };
    expect(() => entpacke(alt)).toThrow('zu alt');
    const schritte = { 0: ({ alterName, ...r }: Record<string, unknown>) => ({ ...r, zustand: alterName }), 1: (r: Record<string, unknown>) => r };
    expect(entpacke(alt, schritte)).toEqual(stand);
  });
});
