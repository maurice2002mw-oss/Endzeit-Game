import { describe, expect, it } from 'vitest';
import { eigenarbeitHindernis } from '../src/engine/arbeit';
import * as befehl from '../src/engine/befehle';
import * as feste from '../src/engine/feste';
import { MINUTEN_PRO_TAG } from '../src/engine/kalender';
import { moralziel, wirkungen, wochenabschluss } from '../src/engine/moral';
import { prognose, proTag } from '../src/engine/prognose';
import type { Bauwerk, Person, Siedlung } from '../src/engine/siedlung';
import { neuesSpiel, rueckeVor, type Zustand } from '../src/engine/spiel';
import { inhalte } from './hilfe';
import { gutGeplant, laufe } from './plaene';

const mit = (z: Zustand, teil: Partial<Siedlung>): Zustand => ({ ...z, siedlung: { ...z.siedlung, ...teil } });
const tage = (z: Zustand, n: number) => laufe(z, z.minute + n * MINUTEN_PRO_TAG, () => MINUTEN_PRO_TAG);
const haus = (art: string, stufe = 1): Bauwerk => ({ art, stufe, bau: null, anbau: null, werk: null });
const personen = (z: Zustand, f: (p: Person) => Partial<Person>) => mit(z, { personen: z.siedlung.personen.map((p) => ({ ...p, ...f(p) })) });
const zaehle = (z: Zustand, art: string) => z.meldungen.filter((m) => m.art === art).length;

/** Fertige Küche und Werkstatt, reichlich von allem */
const reich = (startwert = 3): Zustand => {
  const z = neuesSpiel(inhalte, startwert);
  return mit(z, {
    bauplaetze: z.siedlung.bauplaetze.map((b, i) => (i === 3 ? haus('kueche') : i === 5 ? haus('werkstatt') : b)),
    lager: { nahrung: 60, verarbeitete_nahrung: 60, gericht: 60, wasser: 120, schmutzwasser: 60, holz: 60, bretter: 40, eisen: 40, softdrink: 20 },
  });
};
/** Stunden mit Arbeit in einer Tätigkeit am nächsten Tag, über alle Leute */
const stunden = (z: Zustand, t: string) => Object.values(prognose(z.siedlung, inhalte, z.minute).plan).flat().filter((x) => x === t).length;
const auftrag = (z: Zustand, dringlichkeit: string, ablage: 'lager' | 'privat' = 'lager') => befehl.gibAuftrag(z, inhalte, 'bretter_hand', 'menge', 400, dringlichkeit, ablage);

describe('Dringlichkeit', () => {
  it('höhere Stufen bringen mehr Arbeitsstunden', () => {
    const n = inhalte.dringlichkeit.map((d) => stunden(auftrag(reich(), d.id), 'werkstatt'));
    for (let i = 1; i < n.length; i++) expect(n[i]).toBeGreaterThan(n[i - 1]!);
  });
  it('ohne Material gibt es keine Überstunden', () => {
    const z = auftrag(mit(reich(), { lager: { ...reich().siedlung.lager, holz: 0 }, prioritaeten: { ...reich().siedlung.prioritaeten, holz: 0 } }), 'dringend');
    expect(tage(z, 2).siedlung.personen.every((p) => Object.keys(p.woche).every((k) => !k.startsWith('ueberstunden')))).toBe(true);
  });
  it('dringend zieht Leute von unwichtiger Arbeit ab, eilig nicht', () => {
    const z = personen(reich(), () => ({ fest: 'stein' }));
    expect(stunden(auftrag(z, 'eilig'), 'werkstatt')).toBe(0);
    expect(stunden(auftrag(z, 'dringend'), 'werkstatt')).toBeGreaterThan(10);
    const wichtig = personen(reich(), () => ({ fest: 'brunnen' }));
    expect(stunden(auftrag(wichtig, 'dringend'), 'werkstatt')).toBeLessThan(stunden(auftrag(z, 'dringend'), 'werkstatt'));
  });
  it('dringendere Aufträge kommen zuerst dran', () => {
    let z = befehl.gibAuftrag(reich(), inhalte, 'eintopf', 'vorrat', 100);
    z = befehl.gibAuftrag(z, inhalte, 'brot', 'menge', 9, 'eilig');
    const spaeter = rueckeVor(z, inhalte, z.minute + 165).zustand;
    expect(spaeter.siedlung.bauplaetze[3]!.werk!.rezept).toBe('brot');
  });
  it('Überstunden kosten Moral, priorisiert erst, wenn es sich häuft', () => {
    const ziel = (woche: Record<string, number>) => moralziel({ ...reich().siedlung.personen[1]!, woche }, inhalte);
    expect(ziel({ 'ueberstunden:priorisiert': 4 })).toBe(50);
    expect(ziel({ 'ueberstunden:priorisiert': 10 })).toBeLessThan(50);
    expect(ziel({ 'ueberstunden:dringend': 10 })).toBeLessThan(ziel({ 'ueberstunden:eilig': 10 }));
  });
  it('Unfälle gibt es nur bei Überstunden, und sie sind nie tödlich', () => {
    const unfaelle = (d: string) => [1, 2, 3, 4].reduce((n, w) => n + zaehle(tage(auftrag(mit(reich(w), { lager: { ...reich().siedlung.lager, holz: 300, bretter: 0, gericht: 150 } }), d), 6), 'unfall'), 0);
    expect(unfaelle('normal')).toBe(0);
    expect(unfaelle('dringend')).toBeGreaterThan(0);
    const schwach = personen(auftrag(reich(), 'dringend'), (p) => ({ gesundheit: 32, id: p.id }));
    expect(tage(schwach, 6).siedlung.personen).toHaveLength(5);
  });
});

describe('Privates Abteil', () => {
  it('nimmt Auftragsware auf, und niemand greift zu', () => {
    let z = befehl.gibAuftrag(mit(reich(), { lager: { ...reich().siedlung.lager, gericht: 0 } }), inhalte, 'eintopf', 'menge', 5, 'normal', 'privat');
    z = tage(z, 2);
    expect(z.siedlung.auftraege).toHaveLength(0);
    expect(z.siedlung.privat.gericht).toBeGreaterThan(4);
    expect(z.siedlung.lager.gericht ?? 0).toBe(0);
  });
  it('lässt sich in beide Richtungen umlagern, nie mehr als da ist', () => {
    let z = befehl.lagereUm(reich(), 'holz', 1000);
    expect([z.siedlung.lager.holz, z.siedlung.privat.holz]).toEqual([0, 60]);
    z = befehl.lagereUm(z, 'holz', -25);
    expect([z.siedlung.lager.holz, z.siedlung.privat.holz]).toEqual([25, 35]);
  });
});

describe('Anführerplatz', () => {
  it('gibt es in der Küche, aber nicht auf dem Feld', () => {
    expect(() => befehl.beginneEigenarbeit(reich(), inhalte, 0, 'eintopf', 1, 'privat')).toThrow();
    expect(befehl.beginneEigenarbeit(reich(), inhalte, 3, 'eintopf', 1, 'privat').siedlung.eigenarbeit).toMatchObject({ platz: 3 });
  });
  it('der Anführer arbeitet durch, bis die Energie leer ist, und macht nach dem Schlaf weiter', () => {
    const start = befehl.beginneEigenarbeit(mit(reich(), { lager: { ...reich().siedlung.lager, holz: 100 } }), inhalte, 5, 'bretter_hand', 0, 'privat');
    let z = start;
    const verlauf: string[] = [];
    let leer = 100;
    for (let i = 0; i < 60; i++) {
      z = laufe(z, z.minute + 60, () => 60);
      const p = z.siedlung.personen.find((x) => x.anfuehrer)!;
      if (verlauf.at(-1) !== p.taetigkeit) verlauf.push(p.taetigkeit);
      if (verlauf.length === 1) leer = p.energie;
    }
    expect(verlauf.slice(0, 3)).toEqual(['eigenarbeit', 'schlaf', 'eigenarbeit']);
    expect(leer).toBeLessThan(7);
    expect(z.siedlung.privat.bretter).toBeGreaterThan(40);
  });
  it('endet nach der bestellten Menge und gibt beim Abbruch Zutaten zurück', () => {
    const z = befehl.beginneEigenarbeit(reich(), inhalte, 5, 'axt', 2, 'lager');
    const angefangen = laufe(z, z.minute + 30, () => 30);
    expect(angefangen.siedlung.lager.eisen).toBe(38);
    expect(befehl.beendeEigenarbeit(angefangen, inhalte).siedlung.lager.eisen).toBe(40);
    const fertig = tage(z, 1);
    expect(fertig.siedlung.eigenarbeit).toBeNull();
    expect(fertig.siedlung.lager.axt).toBe(2);
    expect(eigenarbeitHindernis(fertig.siedlung, inhalte)).toEqual({ art: 'kein_auftrag' });
  });
});

describe('Moral', () => {
  it('ändert sich nur im Wochenbericht und hält sich mit gutem Plan', () => {
    const z = gutGeplant(neuesSpiel(inhalte, 2));
    const sechs = laufe(z, 7 * MINUTEN_PRO_TAG - 1, () => 5000);
    expect(new Set(sechs.siedlung.personen.map((p) => p.moral))).toEqual(new Set([60]));
    const jahr = tage(z, 112);
    expect(jahr.siedlung.personen).toHaveLength(5);
    expect(Math.min(...jahr.siedlung.personen.map((p) => p.moral))).toBeGreaterThan(50);
    expect(jahr.siedlung.wochen.length).toBe(8);
  });
  it('wer zweimal nacheinander sehr unglücklich ist, geht, der Anführer nie', () => {
    const elend = personen(reich(), () => ({ moral: 10, woche: { tage: 7, hunger: 7, tod: 1 } })).siedlung;
    const eins = wochenabschluss(elend, inhalte, 7 * MINUTEN_PRO_TAG);
    expect(eins.gegangen).toHaveLength(0);
    const zwei = wochenabschluss({ ...eins.siedlung, personen: eins.siedlung.personen.map((p) => ({ ...p, woche: { tage: 7, hunger: 7, tod: 1 } })) }, inhalte, 14 * MINUTEN_PRO_TAG);
    expect(zwei.gegangen).toHaveLength(4);
    expect(zwei.siedlung.personen.map((p) => p.anfuehrer)).toEqual([true]);
  });
  it('ein erfüllter Wunsch hebt die Moral der Person', () => {
    const z = personen(reich(), (p) => ({ schicht: p.anfuehrer ? 'nacht' : 'tag' }));
    const wer = z.siedlung.personen.find((p) => p.anfuehrer)!.id;
    const zettel = inhalte.pinnwand.find((x) => x.bedingung.startsWith('nachtschicht'))!.id;
    const danach = tage(befehl.setzeSchicht(befehl.nimmAn(z, inhalte, zettel, wer), inhalte, wer, 'tag'), 1);
    expect(wirkungen(danach.siedlung.personen.find((p) => p.id === wer)!, inhalte).map((w) => w.grund.id)).toContain('wunsch');
  });
});

describe('Feste und Aktionen', () => {
  const plan = { anlass: 'volksfest', aufwand: 'mittel', vorbereitung: 7 };
  it('kostet Material und Arbeit, der Festtag ist frei, danach gibt es eine Belohnung', () => {
    const start = feste.planeFest(reich(), inhalte, plan);
    expect(start.siedlung.lager.holz).toBe(35);
    expect(() => feste.planeFest(start, inhalte, plan)).toThrow();
    const morgens = laufe(start, 7 * MINUTEN_PRO_TAG + 10 * 60, () => 1000);
    expect(morgens.siedlung.feier!.erledigt).toBeGreaterThan(29);
    expect(morgens.siedlung.personen.every((p) => p.taetigkeit === 'frei')).toBe(true);
    const voll = mit(morgens, { lager: { ...morgens.siedlung.lager, gericht: 30, wasser: 80 } });
    const abends = laufe(voll, 7 * MINUTEN_PRO_TAG + 19 * 60, () => 1000);
    expect(abends.meldungen.find((m) => m.art === 'fest')).toMatchObject({ werte: { note: 'Gut' } });
    expect(abends.siedlung.belohnung).toEqual({ faktor: 1 });
    expect(feste.festhindernis(abends, inhalte, { ...plan, vorbereitung: 3 })).toEqual({ art: 'belohnung' });
    const kochen = (z: Zustand) => z.siedlung.personen.map((p) => p.faehigkeiten.kochen ?? 0);
    const klug = feste.waehleBelohnung(abends, inhalte, 'koennen', 'kochen');
    expect(kochen(klug)).toEqual(kochen(abends).map((n) => n + 1));
    expect(feste.waehleBelohnung(abends, inhalte, 'kasse').siedlung.laschen).toBe(abends.siedlung.laschen + 60);
    expect(feste.festhindernis(klug, inhalte, { ...plan, vorbereitung: 3 })).toMatchObject({ art: 'abstand' });
  });
  it('ohne Essen und Arbeit wird es ein bescheidenes Fest', () => {
    expect(feste.festnote(inhalte, plan, 0, 1, 1).note.name).toBe('Gut');
    expect(feste.festnote(inhalte, plan, 0, 1, 0).note.name).toBe('Bescheiden');
    expect(feste.festnote(inhalte, plan, 0, 0, 1).note.name).toBe('Bescheiden');
  });
  it('große Feste brauchen ein Gemeinschaftshaus, Jahresfeste ihre Jahreszeit', () => {
    expect(feste.festhindernis(reich(), inhalte, { ...plan, aufwand: 'gross' })).toMatchObject({ art: 'gebaeude' });
    expect(feste.festhindernis(reich(), inhalte, { ...plan, anlass: 'winterfeier' })).toEqual({ art: 'jahreszeit' });
  });
  it('Absagen gibt das Material zurück, solange niemand gearbeitet hat', () => {
    expect(feste.sageFestAb(feste.planeFest(reich(), inhalte, plan), inhalte).siedlung.lager.holz).toBe(60);
  });
  it('gemeinsames Essen, Ruhetag und Lernabend wirken und brauchen Abstand', () => {
    const essen = feste.fuehreAktionAus(reich(), inhalte, 'tafel');
    expect(essen.siedlung.lager.gericht).toBe(55);
    expect(essen.siedlung.personen.every((p) => p.woche.aktion === 6)).toBe(true);
    expect(() => feste.fuehreAktionAus(essen, inhalte, 'tafel')).toThrow();
    const ruhe = feste.fuehreAktionAus(reich(), inhalte, 'ruhetag');
    expect(laufe(ruhe, MINUTEN_PRO_TAG + 11 * 60, () => 500).siedlung.personen.every((p) => p.taetigkeit === 'frei')).toBe(true);
    const beste = Math.max(...reich().siedlung.personen.map((p) => p.faehigkeiten.kochen ?? 0));
    const gelernt = feste.fuehreAktionAus(reich(), inhalte, 'lernabend', 'kochen').siedlung.personen.map((p) => p.faehigkeiten.kochen ?? 0);
    expect(Math.max(...gelernt)).toBe(beste);
    expect(gelernt.reduce((a, b) => a + b, 0)).toBeGreaterThan(reich().siedlung.personen.reduce((n, p) => n + (p.faehigkeiten.kochen ?? 0), 0));
  });
  it('Vorspulen am Stück und in kleinen Schritten ergibt dasselbe', () => {
    const start = auftrag(feste.planeFest(reich(), inhalte, plan), 'dringend', 'privat');
    const z = befehl.beginneEigenarbeit(start, inhalte, 3, 'brot', 0, 'privat');
    expect(laufe(z, 10 * MINUTEN_PRO_TAG, () => 37)).toEqual(laufe(z, 10 * MINUTEN_PRO_TAG, () => 1e6));
  });
  it('das private Abteil taucht in der Tagesrechnung nicht als Zuwachs auf', () => {
    const z = befehl.beginneEigenarbeit(reich(), inhalte, 5, 'bretter_hand', 0, 'privat');
    expect(proTag(mit(z, { auftraege: [] }).siedlung, inhalte, z.minute, 'bretter')).toBeCloseTo(0);
  });
});
