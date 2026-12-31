import type { Moralgrund } from '../content/bausteine';
import type { Eintrag, Inhalte } from '../content/schema';
import { MINUTEN_PRO_TAG } from './kalender';
import { wuenscht } from './pinnwand';
import { betten, schoenheitsbonus, type Person, type Siedlung, type Wochenbericht } from './siedlung';

const begrenze = (n: number) => Math.min(100, Math.max(0, n));

/** Merkt sich für den nächsten Wochenbericht, was jemandem passiert ist. */
export const merke = (p: Person, grund: Moralgrund, n = 1): Person => ({ ...p, woche: { ...p.woche, [grund]: (p.woche[grund] ?? 0) + n } });

/** Mitternacht: Wie war der Tag? Gegessenes steht dann schon unter `gestern`. */
export function tagesmoral(s: Siedlung, inhalte: Inhalte, minute: number): Siedlung {
  const { hungerUnter } = inhalte.regeln.moral;
  const plaetze = betten(s, inhalte);
  const schoen = schoenheitsbonus(s, inhalte).moral;
  const lage = { siedlung: s, minute };
  return {
    ...s,
    personen: s.personen.map((alt, nr) => {
      let p: Person = { ...alt, schwung: Math.max(0, alt.schwung - 1) };
      if (p.ausfallBis !== null) return p;
      const gruende: [Moralgrund, boolean][] = [
        ['warmes_essen', (p.gestern.gericht ?? 0) > 0],
        ['eigenes_bett', nr < plaetze],
        ['ohne_bett', nr >= plaetze],
        ['hunger', p.nahrung < hungerUnter || p.wasser < hungerUnter],
        ['nachtschicht', wuenscht('nachtschicht', [], p, lage, inhalte)],
        ['falsche_arbeit', wuenscht('falsche_arbeit', [], p, lage, inhalte)],
      ];
      for (const [grund, gilt] of gruende) if (gilt) p = merke(p, grund);
      if (schoen > 0) p = merke(p, 'schoene_basis', schoen);
      return { ...p, woche: { ...p.woche, tage: (p.woche.tage ?? 0) + 1 } };
    }),
  };
}

/** Was seit dem letzten Bericht auf die Moral wirkt, in Punkten auf den Zielwert. */
export function wirkungen(p: Person, inhalte: Inhalte): { grund: Eintrag<'moralgruende'>; punkte: number }[] {
  const tage = Math.max(1, p.woche.tage ?? 0);
  const ueber = -inhalte.dringlichkeit.reduce((n, d) => n + Math.max(0, (p.woche[`ueberstunden:${d.id}`] ?? 0) - d.frei_h) * d.moral_h, 0);
  return inhalte.moralgruende.flatMap((grund) => {
    const n = grund.id === 'ueberstunden' ? ueber : p.woche[grund.id] ?? 0;
    const punkte = grund.art === 'taeglich' ? (n / tage) * grund.wert : n * grund.wert;
    return punkte === 0 ? [] : [{ grund, punkte }];
  });
}
export const moralziel = (p: Person, inhalte: Inhalte) =>
  begrenze(wirkungen(p, inhalte).reduce((n, w) => n + w.punkte, inhalte.regeln.moral.grund));

export const istWochenende = (minute: number, inhalte: Inhalte) => (minute / MINUTEN_PRO_TAG) % inhalte.regeln.moral.wocheTage === 0;

/** Wochenbericht: Die Moral bewegt sich zum Ziel, wer zu lange unglücklich ist, geht. */
export function wochenabschluss(s: Siedlung, inhalte: Inhalte, minute: number): { siedlung: Siedlung; gegangen: Person[]; schnitt: number } {
  const { moral } = inhalte.regeln;
  const gegangen: Person[] = [];
  const zeilen: Wochenbericht['personen'] = [];
  const personen = s.personen.map((p) => {
    const ziel = moralziel(p, inhalte);
    const neu = begrenze(p.moral + (ziel - p.moral) * moral.anteilProWoche);
    const tief = neu < moral.gehtUnter ? p.tief + 1 : 0;
    const geht = !p.anfuehrer && tief >= moral.gehtNachWochen;
    if (geht) gegangen.push(p);
    zeilen.push({ id: p.id, name: p.name, alt: p.moral, neu, ziel, gegangen: geht, gruende: Object.fromEntries(wirkungen(p, inhalte).map((w) => [w.grund.id, w.punkte])) });
    return { ...p, moral: neu, tief, woche: {} };
  }).filter((p) => !gegangen.some((g) => g.id === p.id));
  return {
    siedlung: { ...s, personen, wochen: [...s.wochen, { tag: minute / MINUTEN_PRO_TAG, personen: zeilen }].slice(-moral.maxBerichte) },
    gegangen,
    schnitt: zeilen.reduce((n, z) => n + z.neu, 0) / Math.max(1, zeilen.length),
  };
}
