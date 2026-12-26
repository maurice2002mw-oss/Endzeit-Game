/** Liest eine Liste mit `;` als Spaltentrenner. Leere Zeilen werden übergangen. */
export function leseCsv(text: string): { zeile: number; werte: Record<string, string> }[] {
  const zeilen = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const kopf = (zeilen[0] ?? '').split(';').map((s) => s.trim());
  const ergebnis: { zeile: number; werte: Record<string, string> }[] = [];
  zeilen.forEach((roh, i) => {
    if (i === 0 || roh.trim() === '') return;
    const zellen = roh.split(';');
    if (zellen.length !== kopf.length) {
      throw new Error(`Zeile ${i + 1}: ${zellen.length} Spalten statt ${kopf.length}`);
    }
    ergebnis.push({
      zeile: i + 1,
      werte: Object.fromEntries(kopf.map((k, s) => [k, zellen[s]!.trim()])),
    });
  });
  return ergebnis;
}
