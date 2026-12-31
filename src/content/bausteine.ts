/** Feste Bedingungen für die Pinnwand. Ausgewertet in engine/pinnwand.ts. */
export const BEDINGUNGEN = [
  'gebaeude_fehlt', 'ohne_auftrag', 'vorrat_unter', 'lager_voll', 'ruhezeit_naht',
  'wert_unter', 'ohne_bett', 'ohne_gericht', 'nachtschicht', 'falsche_arbeit',
] as const;
export type Bedingung = (typeof BEDINGUNGEN)[number];

/** Bereiche der Basis. `frei` gibt es nur bei Bauplätzen, dort passt alles. */
export const BEREICHE = ['wohnen', 'versorgung', 'handwerk', 'tor'] as const;

/** Gründe, die die Spiellogik selbst meldet. Sie müssen in moralgruende.csv stehen. */
export const MORALGRUENDE = [
  'warmes_essen', 'eigenes_bett', 'ohne_bett', 'hunger', 'nachtschicht', 'falsche_arbeit',
  'ueberstunden', 'unfall', 'tod', 'wunsch', 'aufgabe', 'feier', 'aktion', 'schoene_basis',
] as const;
export type Moralgrund = (typeof MORALGRUENDE)[number];
