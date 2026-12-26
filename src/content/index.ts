import { baueInhalte } from './laden';

const roh = import.meta.glob<string>('./*/*.{csv,json}', { query: '?raw', import: 'default', eager: true });

/** Alle Dateien der Inhaltsordner, Schlüssel wie `basis/items.csv`. */
export const inhaltsDateien: Record<string, string> = Object.fromEntries(
  Object.entries(roh).map(([pfad, text]) => [pfad.replace(/^\.\//, ''), text]),
);

export const { inhalte, bericht } = baueInhalte(inhaltsDateien);
