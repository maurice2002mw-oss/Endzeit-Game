export type Geplant = {
  /** Fortlaufende Nummer, entscheidet bei gleicher Minute über die Reihenfolge */
  nr: number;
  minute: number;
  art: 'tageswechsel' | 'testereignis' | 'schritt';
  /** Kennung des Inhalts, leer bei Tageswechsel und Rechenschritt */
  id: string;
};

/** Liefert eine neue, nach Minute und Nummer sortierte Schlange. */
export function einreihen(schlange: readonly Geplant[], neu: Geplant): Geplant[] {
  let von = 0;
  let bis = schlange.length;
  while (von < bis) {
    const mitte = (von + bis) >> 1;
    const g = schlange[mitte]!;
    if (g.minute < neu.minute || (g.minute === neu.minute && g.nr < neu.nr)) von = mitte + 1;
    else bis = mitte;
  }
  return [...schlange.slice(0, von), neu, ...schlange.slice(von)];
}
