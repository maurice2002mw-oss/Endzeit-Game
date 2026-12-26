/** Feste Bedingungen für die Pinnwand. Ausgewertet in engine/pinnwand.ts. */
export const BEDINGUNGEN = [
  'gebaeude_fehlt', 'ohne_auftrag', 'vorrat_unter', 'lager_voll', 'ruhezeit_naht',
  'wert_unter', 'ohne_bett', 'ohne_gericht', 'nachtschicht', 'falsche_arbeit',
] as const;
export type Bedingung = (typeof BEDINGUNGEN)[number];
