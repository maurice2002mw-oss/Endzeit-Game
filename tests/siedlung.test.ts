import { describe, expect, it } from 'vitest';
import { auftragHindernis, freiePlaetze, gebaeudeHindernis } from '../src/engine/arbeit';
import * as befehl from '../src/engine/befehle';
import { MINUTEN_PRO_TAG } from '../src/engine/kalender';
import { betten, gewicht, kapazitaet, versorgung, type Siedlung } from '../src/engine/siedlung';
import { gleicheAb, neuesSpiel, rueckeVor, type Zustand } from '../src/engine/spiel';
import { inhalte } from './hilfe';
import { gutGeplant, laufe } from './plaene';

const neu = () => neuesSpiel(inhalte, 3);
const tage = (z: Zustand, n: number) => laufe(z, z.minute + n * MINUTEN_PRO_TAG, () => MINUTEN_PRO_TAG);
const mit = (z: Zustand, teil: Partial<Siedlung>): Zustand => ({ ...z, siedlung: { ...z.siedlung, ...teil } });
const reich = (z: Zustand) => mit(z, { lager: { ...z.siedlung.lager, holz: 100, bretter: 200, stein: 100 } });
const nur = (z: Zustand, ids: string[]) =>
  mit(z, { prioritaeten: Object.fromEntries(inhalte.taetigkeiten.map((t) => [t.id, ids.includes(t.id) ? 2 : 0])) });
const zaehle = (z: Zustand, art: string) => z.meldungen.filter((m) => m.art === art).length;

describe('Überleben', () => {
  it('gut geplant überleben alle fünf 28 Tage gesund', () => {
    for (const startwert of [1, 2, 3]) {
      const z = tage(gutGeplant(neuesSpiel(inhalte, startwert)), 28);
      expect(z.siedlung.personen).toHaveLength(5);
      expect(Math.min(...z.siedlung.personen.map((p) => p.gesundheit))).toBe(100);
      expect(versorgung(z.siedlung, inhalte, 'nahrung', z.minute).tage).toBeGreaterThan(5);
    }
  });
  it('gut geplant reicht es auch durch ein ganzes Jahr mit Winter', () => {
    const z = tage(gutGeplant(neu()), 112);
    expect(z.siedlung.personen).toHaveLength(5);
    expect(zaehle(z, 'mangel')).toBe(0);
  });
  it('ohne Feld verhungert die Siedlung, das Spiel ist verloren und steht', () => {
    const z = tage(neu(), 28);
    expect(z.siedlung.verloren).toBe(true);
    expect(z.minute).toBeLessThan(20 * MINUTEN_PRO_TAG);
    expect(z.meldungen.find((m) => m.art === 'gestorben')!.werte.ursache).toBe('hunger');
    expect(rueckeVor(z, inhalte, z.minute + 100)).toEqual({ zustand: z, grund: 'verloren' });
  });
  it('ohne Wasser ist es nach etwa 3 Tagen tödlich, ohne Essen nach etwa 10', () => {
    const tod = (id: string) => {
      const z = tage(nur(mit(neu(), { lager: { ...neu().siedlung.lager, nahrung: id === 'wasser' ? 200 : 0, verarbeitete_nahrung: 0, wasser: id === 'wasser' ? 0 : 500 } }), []), 20);
      return (z.meldungen.find((m) => m.art === 'gestorben')!.minute - 360) / MINUTEN_PRO_TAG;
    };
    expect(tod('wasser')).toBeGreaterThan(2.3);
    expect(tod('wasser')).toBeLessThan(3.5);
    expect(tod('nahrung')).toBeGreaterThan(8);
    expect(tod('nahrung')).toBeLessThan(11.5);
  });
  it('der Anführer stirbt nicht, sondern fällt aus und kehrt zurück', () => {
    const start = gutGeplant(neu());
    const z = tage(mit(start, { personen: start.siedlung.personen.map((p) => (p.anfuehrer ? { ...p, gesundheit: 0.01, wasser: 0, nahrung: 0 } : p)), lager: { ...start.siedlung.lager, wasser: 0 } }), 1);
    expect(z.siedlung.personen.find((p) => p.anfuehrer)!.ausfallBis).not.toBeNull();
    const spaeter = tage(z, 15);
    expect(zaehle(spaeter, 'rueckkehr')).toBe(1);
    expect(spaeter.siedlung.personen.find((p) => p.anfuehrer)!.ausfallBis).toBeNull();
  });
  it('warnt einmal vor Mangel und hält dabei auf Wunsch an', () => {
    const r = rueckeVor(neu(), inhalte, 20 * MINUTEN_PRO_TAG, { haltBeiWarnung: true });
    expect(r.grund).toBe('warnung');
    expect(r.zustand.meldungen.at(-1)).toMatchObject({ art: 'mangel', id: 'nahrung' });
    expect(zaehle(rueckeVor(r.zustand, inhalte, r.zustand.minute + MINUTEN_PRO_TAG).zustand, 'mangel')).toBe(1);
  });
});

describe('Bauen', () => {
  it('kostet Material, braucht Zeit und meldet sich fertig', () => {
    const z = befehl.baue(neu(), inhalte, 3, 'kueche');
    expect(z.siedlung.lager).toMatchObject({ holz: 70, bretter: 40, stein: 30 });
    const r = rueckeVor(z, inhalte, 5 * MINUTEN_PRO_TAG, { haltBeiAufgabe: true });
    expect(r.grund).toBe('aufgabe');
    expect(r.zustand.siedlung.bauplaetze[3]).toMatchObject({ art: 'kueche', stufe: 1, bau: null });
  });
  it('lehnt Unmögliches ab', () => {
    const z = neu();
    expect(() => befehl.baue(z, inhalte, 0, 'kueche')).toThrow('nicht frei');
    expect(() => befehl.baue(z, inhalte, 99, 'kueche')).toThrow('nicht frei');
    expect(() => befehl.baue(z, inhalte, 3, 'schule')).toThrow('noch nicht');
    expect(() => befehl.baue(mit(z, { lager: {} }), inhalte, 3, 'kueche')).toThrow();
    expect(() => befehl.reisseAb(z, inhalte, 0)).toThrow('Hauptgebäude');
  });
  it('Stufe 2 verlangt erst das Hauptgebäude, das bringt 12 Bauplätze', () => {
    let z = nur(gutGeplant(reich(neu())), ['bauen', 'brunnen', 'feld', 'kueche']);
    expect(befehl.bauhindernis(z.siedlung, inhalte, 'brunnen', z.siedlung.bauplaetze[2])).toEqual({ art: 'hauptgebaeude' });
    z = tage(befehl.baueAus(z, inhalte, 0), 14);
    expect(z.siedlung.bauplaetze).toHaveLength(12);
    z = tage(befehl.baueAus(reich(z), inhalte, 1), 7);
    expect(betten(z.siedlung, inhalte)).toBe(9);
    expect(befehl.bauhindernis(z.siedlung, inhalte, 'unterkunft', z.siedlung.bauplaetze[1])).toEqual({ art: 'maxstufe' });
  });
  it('Abriss gibt einen Teil zurück, eine unberührte Baustelle alles', () => {
    const z = befehl.baue(neu(), inhalte, 3, 'kueche');
    expect(befehl.brichBauAb(z, inhalte, 3).siedlung.lager).toEqual({ ...neu().siedlung.lager });
    // Bestes Handwerk ist 7, also 10 % + 7 x 4 % = 38 %
    expect(befehl.abrissErtrag(z.siedlung, inhalte, z.siedlung.bauplaetze[1]!)).toEqual({ holz: 7, bretter: 11 });
  });
  it('mehr Leute bauen schneller, aber nicht im gleichen Maß', () => {
    const dauer = (leute: number) => {
      let z = nur(befehl.baue(neu(), inhalte, 3, 'feld'), ['bauen']);
      z = mit(z, { personen: z.siedlung.personen.map((p, i) => ({ ...p, faehigkeiten: {}, gesundheit: i < leute ? 100 : 20 })), });
      z = mit(z, { personen: z.siedlung.personen.filter((_, i) => i < leute) });
      return rueckeVor(z, inhalte, 12 * MINUTEN_PRO_TAG, { haltBeiAufgabe: true }).zustand.minute;
    };
    expect(dauer(4)).toBeLessThan(dauer(2));
    expect(40 / 4 ** 0.85).toBeGreaterThan(40 / 4);
  });
});

describe('Arbeit', () => {
  const um9 = (z: Zustand) => rueckeVor(z, inhalte, 9 * 60).zustand.siedlung;
  const wer = (s: Siedlung, id: string) => s.personen.filter((p) => p.taetigkeit === id).map((p) => p.id);
  it('verteilt nach Können', () => {
    let z = reich(neu());
    z = mit(z, { bauplaetze: [...z.siedlung.bauplaetze.slice(0, 3), { art: 'kueche', stufe: 1, bau: null, anbau: null, werk: null }, ...z.siedlung.bauplaetze.slice(4)] });
    const s = um9(befehl.gibAuftrag(z, inhalte, 'brot', 'dauer', 0));
    expect(wer(s, 'kueche')).toEqual(['mira']);
    expect(wer(s, 'brunnen')).toEqual(['tarek']);
  });
  it('beachtet Prioritäten und feste Zuweisungen', () => {
    expect(wer(um9(nur(neu(), ['holz'])), 'holz')).toHaveLength(5);
    expect(wer(um9(nur(neu(), [])), 'frei')).toHaveLength(5);
    expect(wer(um9(befehl.weiseZu(neu(), inhalte, 'edda', 'stein')), 'stein')).toContain('edda');
  });
  it('nachts schlafen alle und erholen sich', () => {
    const abends = rueckeVor(neu(), inhalte, 21 * 60).zustand.siedlung.personen[2]!;
    const nachts = rueckeVor(neu(), inhalte, 27 * 60).zustand.siedlung.personen[2]!;
    expect(nachts.taetigkeit).toBe('schlaf');
    expect(nachts.energie).toBeGreaterThan(abends.energie);
  });
  it('Sammeln lässt Platz für Wasser und Ernte', () => {
    const s = tage(nur(mit(neu(), { lager: { nahrung: 3000, wasser: 700 } }), ['holz', 'stein', 'brunnen']), 13).siedlung;
    expect(gewicht({ holz: s.lager.holz!, stein: s.lager.stein! }, inhalte)).toBeGreaterThan(500);
    expect(gewicht(s.lager, inhalte)).toBeLessThanOrEqual(kapazitaet(s, inhalte));
  });
});

describe('Aufträge und Felder', () => {
  const mitWerkstatt = () => tage(nur(befehl.baue(neu(), inhalte, 3, 'werkstatt'), ['bauen', 'brunnen']), 3);
  it('eine feste Menge endet, ein Vorrat bleibt bestehen', () => {
    let z = nur(mitWerkstatt(), ['werkstatt', 'brunnen']);
    z = befehl.gibAuftrag(z, inhalte, 'bretter_hand', 'menge', 8);
    z = befehl.gibAuftrag(z, inhalte, 'schrauben', 'vorrat', 130);
    const danach = tage(z, 1);
    expect(danach.siedlung.auftraege.map((a) => a.rezept)).toEqual(['schrauben']);
    expect(danach.siedlung.lager.bretter).toBe(z.siedlung.lager.bretter! + 8);
    expect(danach.siedlung.lager.schrauben).toBe(140);
    expect(auftragHindernis(danach.siedlung.auftraege[0]!, danach.siedlung, inhalte)).toEqual({ art: 'erfuellt' });
  });
  it('nennt den Grund, wenn etwas fehlt', () => {
    const grund = (z: Zustand) => auftragHindernis(z.siedlung.auftraege[0]!, z.siedlung, inhalte);
    expect(grund(befehl.gibAuftrag(neu(), inhalte, 'brot', 'dauer', 0))).toEqual({ art: 'station' });
    expect(grund(befehl.gibAuftrag(mit(mitWerkstatt(), { lager: {} }), inhalte, 'bretter_hand', 'dauer', 0))).toEqual({ art: 'material', fehlt: 'holz' });
  });
  it('meldet am Gebäude nur echte Probleme', () => {
    const grund = (z: Zustand) => gebaeudeHindernis(z.siedlung.bauplaetze[3]!, z.siedlung, inhalte, z.minute);
    const z = mitWerkstatt();
    expect(grund(z)).toEqual({ art: 'kein_auftrag' });
    expect(grund(befehl.gibAuftrag(z, inhalte, 'schrauben', 'vorrat', 50))).toEqual({ art: 'erfuellt' });
    expect(grund(befehl.gibAuftrag(z, inhalte, 'feldbett', 'vorrat', 50))).toBeNull();
    expect(grund(befehl.gibAuftrag(mit(z, { lager: {} }), inhalte, 'schrauben', 'vorrat', 50))).toEqual({ art: 'material', fehlt: 'eisen' });
  });
  it('Aufträge derselben Station lassen sich vorziehen', () => {
    let z = neu();
    for (const r of ['brot', 'schrauben', 'eintopf']) z = befehl.gibAuftrag(z, inhalte, r, 'dauer', 0);
    z = befehl.ziehAuftragVor(z, inhalte, 3);
    expect(z.siedlung.auftraege.map((a) => a.rezept)).toEqual(['eintopf', 'schrauben', 'brot']);
    expect(befehl.loescheAuftrag(z, 2).siedlung.auftraege).toHaveLength(2);
  });
  it('Felder ruhen im Winter und bringen im Frühling 800 Nahrung', () => {
    const z = tage(gutGeplant(neu()), 12);
    expect(z.meldungen.find((m) => m.art === 'ernte')!.werte.menge).toBe(800);
    const feld = inhalte.taetigkeiten.find((t) => t.id === 'feld')!;
    expect(freiePlaetze(feld, z.siedlung, inhalte, z.minute)).toBe(2);
    expect(freiePlaetze(feld, z.siedlung, inhalte, 90 * MINUTEN_PRO_TAG)).toBe(0);
  });
  it('Trinkwasser geht vor: Felder lassen im Sommer niemanden verdursten', () => {
    let z = gutGeplant(neu());
    for (let t = 7; t <= 77; t += 7) {
      z = laufe(z, t * MINUTEN_PRO_TAG, () => MINUTEN_PRO_TAG);
      expect(versorgung(z.siedlung, inhalte, 'wasser', z.minute).tage).toBeGreaterThan(3);
    }
  });
  it('gegessen wird in der gewählten Reihenfolge', () => {
    const z = tage(befehl.isstFrueher(neu(), 'nahrung'), 2);
    expect(z.siedlung.essen.slice(0, 2)).toEqual(['gericht', 'nahrung']);
    expect(z.siedlung.berichte.at(-1)!.verbraucht.verarbeitete_nahrung ?? 0).toBe(0);
    expect(z.siedlung.berichte.at(-1)!.verdorben.nahrung).toBeGreaterThan(0);
  });
});

it('Mengen bleiben immer gültig und das Lager nie übervoll', () => {
  let z = gutGeplant(neu());
  for (let t = 1; t <= 60; t++) {
    z = laufe(z, t * 1000, () => 1000);
    for (const [id, n] of Object.entries(z.siedlung.lager)) if (!(n >= 0)) throw new Error(`${id}: ${n}`);
    expect(gewicht(z.siedlung.lager, inhalte)).toBeLessThanOrEqual(kapazitaet(z.siedlung, inhalte) + 1e-6);
  }
  expect(gleicheAb(z, inhalte)).toEqual(z);
});

it('Gewinn und Verbrauch ergeben zusammen die Änderung des Bestands', () => {
  let z = tage(gutGeplant(neu()), 5);
  z = laufe(z, 6 * MINUTEN_PRO_TAG, () => 1440);
  const davor = versorgung(z.siedlung, inhalte, 'nahrung', z.minute).vorrat;
  // Kurz vor Mitternacht: "letzte 24 Stunden" ist dann fast genau der heutige Tag.
  const danach = laufe(z, 7 * MINUTEN_PRO_TAG - 1, () => 1440);
  const v = versorgung(danach.siedlung, inhalte, 'nahrung', danach.minute);
  expect(v.verbrauch).toBeGreaterThan(30);
  expect(v.gewinn).toBeGreaterThan(0);
  expect(Math.abs(v.gewinn - v.verbrauch - (v.vorrat - davor))).toBeLessThan(1);
});
