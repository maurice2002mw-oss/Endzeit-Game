import { describe, expect, it } from 'vitest';
import { baustellen } from '../src/engine/arbeit';
import { baue, baueZuerst, passtIn } from '../src/engine/befehle';
import { festnote } from '../src/engine/feste';
import { MINUTEN_PRO_TAG } from '../src/engine/kalender';
import { moralziel } from '../src/engine/moral';
import { fertigUm } from '../src/engine/prognose';
import { kapazitaet, schoenheitsbonus, type Siedlung, type Zier } from '../src/engine/siedlung';
import { gleicheAb, neuesSpiel, rueckeVor, type Zustand } from '../src/engine/spiel';
import { brichZierAb, gelaende, verschoenere, zieroptionen, zierVon } from '../src/engine/zier';
import { inhalte } from './hilfe';
import { laufe } from './plaene';

const mit = (z: Zustand, teil: Partial<Siedlung>): Zustand => ({ ...z, siedlung: { ...z.siedlung, ...teil } });
const reich = () => mit(neuesSpiel(inhalte, 3), { lager: { nahrung: 200, gericht: 100, wasser: 200, holz: 150, bretter: 150, stein: 150, eisen: 20, stoff: 5, schrauben: 50 } });
const bis = (z: Zustand, fertig: (z: Zustand) => boolean) => { let x = z; for (let n = 0; n < 40 && !fertig(x); n++) x = laufe(x, x.minute + MINUTEN_PRO_TAG / 2, () => MINUTEN_PRO_TAG); return x; };
const fertigBauen = (z: Zustand, id: string, ziel: string) => bis(verschoenere(z, inhalte, id, ziel), (x) => !x.siedlung.zier[id]!.bau);
const zier = (z: Zustand, id: string) => z.siedlung.zier[id]!;
const lage = gelaende(inhalte, 1);
/** Alles auf höchster Stufe */
const schoen = (): Record<string, Zier> => Object.fromEntries(lage.zier.map((o) => {
  let x = zierVon(neuesSpiel(inhalte, 1).siedlung, o.id, o.art);
  for (let weiter = zieroptionen(x, inhalte); weiter[0] && weiter[0].stufe > x.fertig.length; weiter = zieroptionen(x, inhalte)) x = { ...x, fertig: [...x.fertig, weiter[0].id] };
  return [o.id, x];
}));

describe('Bereiche', () => {
  it('lassen nur passende Gebäude zu', () => {
    const z = reich();
    expect(() => baue(z, inhalte, 3, 'werkstatt')).toThrow('Bereich');
    expect(baue(z, inhalte, 6, 'werkstatt').siedlung.bauplaetze[6]).toMatchObject({ art: 'werkstatt' });
    expect(passtIn(inhalte, 'brunnen', 'brunnen')).toBe(true);
    expect(passtIn(inhalte, 'brunnen', 'feld')).toBe(false);
  });
  it('mit jeder Stufe des Hauptgebäudes gibt es für jedes baubare Gebäude einen Platz', () => {
    const { bau } = inhalte.regeln;
    for (const { bauplaetze } of bau.stufen) for (const art of bau.verfuegbar) {
      expect(lage.bereiche.slice(0, bauplaetze).some((b) => passtIn(inhalte, b, art))).toBe(true);
    }
  });
});

describe('Verschönern', () => {
  it('Aufräumen bringt Material, danach geht es Stufe für Stufe weiter', () => {
    const vorher = mit(reich(), { lager: { nahrung: 200, gericht: 50, wasser: 200, holz: 20, stein: 20 } });
    const z = fertigBauen(mit(vorher, { prioritaeten: { bauen: 3 } }), 'ruine_nordwest', 'ruine_frei');
    expect(zier(z, 'ruine_nordwest')).toEqual({ art: 'zierruine', fertig: ['ruine_frei'], bau: null });
    expect(z.siedlung.lager.stein).toBe(vorher.siedlung.lager.stein! + 20);
    expect(z.meldungen.some((m) => m.art === 'zier_fertig' && m.id === 'ruine_frei')).toBe(true);
    expect(() => verschoenere(z, inhalte, 'ruine_nordwest', 'kapelle')).toThrow();
    expect(zieroptionen(zier(z, 'ruine_nordwest'), inhalte).map((e) => e.id)).toEqual(['ruine_fest']);
  });
  it('die letzte Stufe lässt die Wahl und kann umgestaltet werden', () => {
    const z = mit(reich(), { zier: { gruen_west: { art: 'gruenflaeche', fertig: ['statue'], bau: null } } });
    expect(zieroptionen(zier(z, 'gruen_west'), inhalte).map((e) => e.id)).toEqual(['blumenbeet', 'obstbaum']);
    const baut = verschoenere(z, inhalte, 'gruen_west', 'obstbaum');
    expect(zier(baut, 'gruen_west').fertig).toEqual(['statue']);
    expect(zier(bis(baut, (x) => !zier(x, 'gruen_west').bau), 'gruen_west').fertig).toEqual(['obstbaum']);
  });
  it('eine Ruine mit Bestimmung wirkt wie ein Gebäude', () => {
    const z = reich();
    const danach = mit(z, { zier: { keller_nordost: { art: 'kellerruine', fertig: ['keller_frei', 'keller_fest', 'gewoelbekeller'], bau: null } } });
    expect(kapazitaet(danach.siedlung, inhalte)).toBe(kapazitaet(z.siedlung, inhalte) + 500);
  });
  it('teilt sich die Reihenfolge mit anderen Baustellen', () => {
    let z = baue(reich(), inhalte, 3, 'kueche');
    z = verschoenere(z, inhalte, 'zaun', 'zaun_fest');
    expect(baustellen(z.siedlung).map((x) => x.ort)).toEqual([3, 'zaun']);
    z = baueZuerst(z, 'zaun');
    expect(baustellen(z.siedlung).map((x) => x.ort)).toEqual(['zaun', 3]);
    const ende = fertigUm(z.siedlung, inhalte, z.minute, 'zaun')!;
    expect(zier(rueckeVor(z, inhalte, ende - 1).zustand, 'zaun').bau).not.toBeNull();
    expect(zier(rueckeVor(z, inhalte, ende).zustand, 'zaun').bau).toBeNull();
  });
  it('unberührt abgebrochen kommt alles Material zurück', () => {
    const z = reich();
    expect(brichZierAb(verschoenere(z, inhalte, 'zaun', 'zaun_fest'), inhalte, 'zaun').siedlung.lager).toEqual(z.siedlung.lager);
    expect(() => verschoenere(mit(z, { lager: {} }), inhalte, 'zaun', 'zaun_fest')).toThrow();
    expect(() => verschoenere(z, inhalte, 'gibt_es_nicht', 'zaun_fest')).toThrow();
  });
  it('hebt Moral und Feste nur bis zur Obergrenze', () => {
    const { verschoenerung: v } = inhalte.regeln;
    const z = reich();
    const s = mit(z, { zier: schoen() });
    expect(schoenheitsbonus(z.siedlung, inhalte)).toEqual({ moral: 0, fest: 0 });
    expect(schoenheitsbonus(s.siedlung, inhalte)).toEqual({ moral: v.moralMax, fest: v.festMax });
    const ziel = (x: Zustand) => moralziel(laufe(x, 3 * MINUTEN_PRO_TAG, () => 600).siedlung.personen[2]!, inhalte);
    expect(ziel(s) - ziel(z)).toBeCloseTo(v.moralMax);
    const plan = { anlass: inhalte.anlaesse[0]!.id, aufwand: 'mittel', vorbereitung: 3 };
    expect([festnote(inhalte, plan, 0).note.name, festnote(inhalte, plan, v.festMax).note.name]).toEqual(['Nett', 'Gut']);
  });
  it('Unbekanntes aus alten Ständen fällt weg', () => {
    const z = mit(reich(), { zier: { a: { art: 'weg', fertig: [], bau: null }, zaun: { art: 'zaun', fertig: ['zaun_fest', 'alt'], bau: { nr: 1, erledigt: 0, material: {}, ziel: 'alt' } } } });
    expect(gleicheAb(z, inhalte).siedlung.zier).toEqual({ zaun: { art: 'zaun', fertig: ['zaun_fest'], bau: null } });
  });
});
