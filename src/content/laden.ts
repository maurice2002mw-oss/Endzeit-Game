import { leseCsv } from './csv';
import { gebietSchema, regelnSchema, startSchema, tabellen, zeitSchema, type Inhalte, type Tabelle } from './schema';
import { pruefeInhalte } from './pruefung';

export type Pruefbericht = { fehler: string[]; hinweise: string[] };

function grund(e: unknown): string {
  if (e && typeof e === 'object' && 'issues' in e) {
    return (e.issues as { path: PropertyKey[]; message: string }[])
      .map((i) => `${i.path.map(String).join('.')}: ${i.message}`)
      .join(', ');
  }
  return e instanceof Error ? e.message : String(e);
}

/**
 * Baut aus den Dateien aller Inhaltsordner einen gemeinsamen Bestand.
 * Schlüssel sind Pfade wie `basis/items.csv`. Ein neues Gebiet braucht nur einen neuen Ordner.
 */
export function baueInhalte(dateien: Record<string, string>): { inhalte: Inhalte | null; bericht: Pruefbericht } {
  const fehler: string[] = [];
  const listen = Object.fromEntries(Object.keys(tabellen).map((t) => [t, []])) as unknown as Record<Tabelle, unknown[]>;
  const gebiete: Inhalte['gebiete'] = [];
  const ordnerNamen = new Set<string>();
  let zeit: Inhalte['zeit'] | null = null;
  let regeln: Inhalte['regeln'] | null = null;
  let start: Inhalte['start'] | null = null;

  for (const pfad of Object.keys(dateien).sort()) {
    const [ordner = '', datei = ''] = pfad.split('/');
    const inhalt = dateien[pfad]!;
    ordnerNamen.add(ordner);
    try {
      if (datei === 'zeit.json') zeit = zeitSchema.parse(JSON.parse(inhalt));
      else if (datei === 'regeln.json') regeln = regelnSchema.parse(JSON.parse(inhalt));
      else if (datei === 'start.json') start = startSchema.parse(JSON.parse(inhalt));
      else if (datei === 'gebiet.json') gebiete.push({ ...gebietSchema.parse(JSON.parse(inhalt)), ordner });
      else {
        const name = datei.replace(/\.csv$/, '');
        if (!datei.endsWith('.csv') || !Object.hasOwn(tabellen, name)) throw new Error('unbekannte Datei');
        for (const { zeile, werte } of leseCsv(inhalt)) {
          const r = tabellen[name as Tabelle].safeParse(werte);
          if (r.success) listen[name as Tabelle].push({ ...r.data, herkunft: ordner });
          else fehler.push(`${pfad}, Zeile ${zeile}: ${grund(r.error)}`);
        }
      }
    } catch (e) {
      fehler.push(`${pfad}: ${grund(e)}`);
    }
  }
  for (const o of ordnerNamen) {
    if (o !== 'basis' && !gebiete.some((g) => g.ordner === o)) fehler.push(`${o}: gebiet.json fehlt oder ist ungültig`);
  }
  if (!zeit) fehler.push('basis/zeit.json fehlt oder ist ungültig');
  if (!regeln) fehler.push('basis/regeln.json fehlt oder ist ungültig');
  if (!start) fehler.push('basis/start.json fehlt oder ist ungültig');
  if (!zeit || !regeln || !start || fehler.length > 0) return { inhalte: null, bericht: { fehler, hinweise: [] } };

  gebiete.sort((a, b) => a.nr - b.nr);
  const inhalte = { ...listen, zeit, regeln, start, gebiete } as unknown as Inhalte;
  const bericht = pruefeInhalte(inhalte);
  return { inhalte: bericht.fehler.length > 0 ? null : inhalte, bericht };
}
