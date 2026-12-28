import type { Zeitregeln } from '../content/schema';
import { MINUTEN_PRO_STUNDE, MINUTEN_PRO_TAG } from '../engine/kalender';

// Reine Anzeige: leitet Farben und Licht aus der Spielzeit ab. Hat keinen Einfluss auf die Spiellogik.

const FARBEN = ['himmelOben', 'himmelUnten', 'ferne', 'mitte', 'boden', 'vorne', 'laub', 'akzent'] as const;
type Farbe = (typeof FARBEN)[number];
type Palette = Record<Farbe, string> & { schnee: number; belaubt: number };
export type Teilchen = 'pollen' | 'staub' | 'blaetter' | 'schnee';

/** Aussehen bei Tag, in der Reihenfolge der Jahreszeiten aus zeit.json */
const JAHRESZEITEN: (Palette & { teilchen: Teilchen })[] = [
  { himmelOben: '#6f8f9c', himmelUnten: '#c9cdb4', ferne: '#8b9a92', mitte: '#5d6b5e', boden: '#5f6b41', vorne: '#3c472c', laub: '#8aa055', akzent: '#a9b665', schnee: 0, belaubt: 0.75, teilchen: 'pollen' },
  { himmelOben: '#6c96a3', himmelUnten: '#e6cf98', ferne: '#a59b7c', mitte: '#746a52', boden: '#8a7845', vorne: '#544a2c', laub: '#6d7a3a', akzent: '#dba748', schnee: 0, belaubt: 1, teilchen: 'staub' },
  { himmelOben: '#7b8186', himmelUnten: '#d9b48c', ferne: '#94857a', mitte: '#64564c', boden: '#74532f', vorne: '#45311f', laub: '#b5622b', akzent: '#d98247', schnee: 0, belaubt: 0.7, teilchen: 'blaetter' },
  { himmelOben: '#8496a3', himmelUnten: '#d3d9da', ferne: '#a3afb6', mitte: '#6c7880', boden: '#a9b4b9', vorne: '#66747c', laub: '#8b969a', akzent: '#93bacb', schnee: 1, belaubt: 0, teilchen: 'schnee' },
];

const NACHT = '#0b111d';
const GLUT = '#e0703a';
/** So stark zieht die Nacht (0 bis 1) und das Dämmerlicht die jeweilige Farbe zu sich. */
const WIRKUNG: Record<Exclude<Farbe, 'akzent'>, { nacht: number; glut: number }> = {
  himmelOben: { nacht: 0.95, glut: 0.18 },
  himmelUnten: { nacht: 0.84, glut: 0.75 },
  ferne: { nacht: 0.84, glut: 0.3 },
  mitte: { nacht: 0.84, glut: 0.12 },
  boden: { nacht: 0.78, glut: 0.12 },
  vorne: { nacht: 0.8, glut: 0.05 },
  laub: { nacht: 0.8, glut: 0.15 },
};
/** Über so viele Tage geht eine Jahreszeit am Ende in die nächste über. */
const UEBERGANG_TAGE = 4;

export type Stimmung = {
  farben: Record<Farbe, string>;
  /** Dieselben Farben ohne Nacht und Dämmerung, ändern sich höchstens einmal am Tag */
  tag: Record<Farbe, string>;
  /** 0 = tiefe Nacht, 1 = heller Tag */
  helligkeit: number;
  schnee: number;
  belaubt: number;
  /** Weg über den Himmel von 0 (Aufgang) bis 1 (Untergang) */
  gestirn: { art: 'sonne' | 'mond'; weg: number };
  teilchen: Teilchen;
};

const begrenze = (n: number) => Math.min(1, Math.max(0, n));
const weich = (n: number) => { const x = begrenze(n); return x * x * (3 - 2 * x); };
const zwischen = (a: number, b: number, anteil: number) => a + (b - a) * anteil;

export function mische(a: string, b: string, anteil: number): string {
  const kanal = (i: number) =>
    Math.round(zwischen(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), anteil)).toString(16).padStart(2, '0');
  return `#${kanal(1)}${kanal(3)}${kanal(5)}`;
}

export function stimmung(minute: number, regeln: Zeitregeln): Stimmung {
  const { tagAbStunde: auf, nachtAbStunde: unter, tageProJahreszeit, jahreszeiten } = regeln;
  const stunde = (minute % MINUTEN_PRO_TAG) / MINUTEN_PRO_STUNDE;
  const tage = minute / MINUTEN_PRO_TAG;
  const nr = Math.floor(tage / tageProJahreszeit) % jahreszeiten.length;
  const palette = (n: number) => JAHRESZEITEN[(n % jahreszeiten.length) % JAHRESZEITEN.length]!;
  const jetzt = palette(nr);
  const danach = palette(nr + 1);
  const wechsel = begrenze(((tage % tageProJahreszeit) - (tageProJahreszeit - UEBERGANG_TAGE)) / UEBERGANG_TAGE);

  const helligkeit = Math.min(weich((stunde - (auf - 1)) / 3), weich((unter + 1 - stunde) / 3));
  const daemmerung = 4 * helligkeit * (1 - helligkeit);
  const tagesstufe = Math.floor(wechsel * UEBERGANG_TAGE) / UEBERGANG_TAGE;
  const tagfarben = Object.fromEntries(FARBEN.map((f) => [f, mische(jetzt[f], danach[f], tagesstufe)])) as Record<Farbe, string>;
  const farben = Object.fromEntries(FARBEN.map((f) => {
    const tag = mische(jetzt[f], danach[f], wechsel);
    if (f === 'akzent') return [f, tag];
    const { nacht, glut } = WIRKUNG[f];
    return [f, mische(mische(tag, NACHT, nacht * (1 - helligkeit)), GLUT, glut * daemmerung)];
  })) as Record<Farbe, string>;

  const istTag = stunde >= auf && stunde < unter;
  return {
    farben,
    tag: tagfarben,
    helligkeit,
    schnee: zwischen(jetzt.schnee, danach.schnee, wechsel),
    belaubt: zwischen(jetzt.belaubt, danach.belaubt, wechsel),
    gestirn: istTag
      ? { art: 'sonne', weg: (stunde - auf) / (unter - auf) }
      : { art: 'mond', weg: ((stunde - unter + 24) % 24) / (24 - unter + auf) },
    teilchen: jetzt.teilchen,
  };
}
