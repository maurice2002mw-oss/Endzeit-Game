import { describe, expect, it } from 'vitest';
import { neuesSpiel, rueckeVor } from '../src/engine/spiel';
import { ausText, entpacke, packe } from '../src/save/format';
import { inhalte } from './hilfe';

const zustand = rueckeVor(neuesSpiel(inhalte, 9), inhalte, 40000).zustand;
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
  it('wandelt alte Versionen schrittweise um', () => {
    const { zustand: z, ...rest } = stand;
    const alt = { ...rest, version: 0, alterName: z };
    expect(() => entpacke(alt)).toThrow('zu alt');
    const schritte = { 0: ({ alterName, ...r }: Record<string, unknown>) => ({ ...r, zustand: alterName }) };
    expect(entpacke(alt, schritte)).toEqual(stand);
  });
});
