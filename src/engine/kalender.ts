import type { Zeitregeln } from '../content/schema';

export const MINUTEN_PRO_STUNDE = 60;
export const MINUTEN_PRO_TAG = 24 * MINUTEN_PRO_STUNDE;

export type Datum = {
  jahr: number;
  jahreszeit: string;
  /** Tag innerhalb der Jahreszeit, ab 1 */
  tag: number;
  /** Tag seit Spielbeginn, ab 1 */
  tagGesamt: number;
  stunde: number;
  minute: number;
  nacht: boolean;
};

/** Minute 0 ist Mitternacht des ersten Tages. */
export function datum(minute: number, regeln: Zeitregeln): Datum {
  const tage = Math.floor(minute / MINUTEN_PRO_TAG);
  const stunde = Math.floor((minute % MINUTEN_PRO_TAG) / MINUTEN_PRO_STUNDE);
  const jahreszeitNr = Math.floor(tage / regeln.tageProJahreszeit);
  return {
    jahr: Math.floor(jahreszeitNr / regeln.jahreszeiten.length) + 1,
    jahreszeit: regeln.jahreszeiten[jahreszeitNr % regeln.jahreszeiten.length]!,
    tag: (tage % regeln.tageProJahreszeit) + 1,
    tagGesamt: tage + 1,
    stunde,
    minute: minute % MINUTEN_PRO_STUNDE,
    nacht: stunde < regeln.tagAbStunde || stunde >= regeln.nachtAbStunde,
  };
}
