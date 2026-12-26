import type { Bedingung } from '../content/bausteine';
import type { Eintrag, Inhalte } from '../content/schema';
import { arbeitstempo, lagerstand } from './arbeit';
import { MINUTEN_PRO_TAG } from './kalender';
import { betten, inSpanne, jahreszeitregeln, rezept, schicht, versorgung, type Person } from './siedlung';
import type { Zustand } from './spiel';

export type Zettel = { eintrag: Eintrag<'pinnwand'>; person: Person | null };

/** Ab so viel mehr Tempo woanders wünscht sich jemand eine andere Aufgabe. */
const DEUTLICH_BESSER = 0.25;
const TAGE_VOR_RUHE = 14;

/**
 * Aufgaben und Wünsche ergeben sich immer aus der aktuellen Lage und verschwinden, sobald sie erledigt sind.
 * Gespeichert wird dafür nichts.
 */
export function pinnwand(z: Zustand, inhalte: Inhalte): Zettel[] {
  return inhalte.pinnwand.flatMap((eintrag): Zettel[] => {
    const [art, ...angaben] = eintrag.bedingung.split(':') as [Bedingung, ...string[]];
    if (eintrag.art === 'aufgabe') return gilt(art, angaben, z, inhalte) ? [{ eintrag, person: null }] : [];
    return z.siedlung.personen.filter((p) => p.ausfallBis === null && wuenscht(art, angaben, p, z, inhalte)).map((person) => ({ eintrag, person }));
  });
}

function gilt(art: Bedingung, [a = '']: string[], z: Zustand, inhalte: Inhalte): boolean {
  const s = z.siedlung;
  switch (art) {
    case 'gebaeude_fehlt': return !s.bauplaetze.some((b) => b?.art === a);
    case 'ohne_auftrag':
      return s.bauplaetze.some((b) => b?.art === a) && !s.auftraege.some((x) => rezept(inhalte, x.rezept).station === a);
    case 'vorrat_unter': {
      const was = a as 'nahrung' | 'wasser';
      return versorgung(s, inhalte, was, z.minute).tage < inhalte.regeln.warnungTage[was] * 1.5;
    }
    case 'lager_voll': {
      const { kg, max } = lagerstand(s, inhalte);
      return kg > max * 0.95;
    }
    case 'ruhezeit_naht':
      return jahreszeitregeln(z.minute, inhalte).wachstum > 0
        && jahreszeitregeln(z.minute + TAGE_VOR_RUHE * MINUTEN_PRO_TAG, inhalte).wachstum === 0;
    default: return false;
  }
}

function wuenscht(art: Bedingung, [a = '', b = '0']: string[], p: Person, z: Zustand, inhalte: Inhalte): boolean {
  switch (art) {
    case 'wert_unter': return p[a as 'nahrung' | 'wasser' | 'gesundheit' | 'energie'] < Number(b);
    case 'ohne_bett': return z.siedlung.personen.indexOf(p) >= betten(z.siedlung, inhalte);
    case 'ohne_gericht':
      return z.siedlung.berichte.length > 1 && !(p.gegessen.gericht! > 0) && !(p.gestern.gericht! > 0);
    case 'nachtschicht': return inSpanne(inhalte.zeit.nachtAbStunde + 2, schicht(inhalte, p.schicht).arbeit) && inSpanne(3, schicht(inhalte, p.schicht).arbeit);
    case 'falsche_arbeit': {
      const jetzt = inhalte.taetigkeiten.find((t) => t.id === p.fest);
      return jetzt !== undefined
        && Math.max(...inhalte.taetigkeiten.map((t) => arbeitstempo(p, t, inhalte))) > arbeitstempo(p, jetzt, inhalte) + DEUTLICH_BESSER;
    }
    default: return false;
  }
}
