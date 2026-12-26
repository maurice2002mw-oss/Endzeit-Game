import { baue, gibAuftrag } from '../src/engine/befehle';
import { entscheide, rueckeVor, type Zustand } from '../src/engine/spiel';
import { inhalte } from './hilfe';

/** Vernünftiger Plan mit dem Startvorrat: Küche und Feld sofort, danach die Werkstatt. */
export function gutGeplant(start: Zustand): Zustand {
  let z = baue(start, inhalte, 3, 'kueche');
  z = baue(z, inhalte, 4, 'feld');
  z = baue(z, inhalte, 5, 'werkstatt');
  z = gibAuftrag(z, inhalte, 'eintopf', 'vorrat', 10);
  return gibAuftrag(z, inhalte, 'brot', 'vorrat', 20);
}

/** Läuft bis zum Ziel in Schritten beliebiger Länge und beantwortet Entscheidungen sofort. */
export function laufe(start: Zustand, ziel: number, schritt: (n: number) => number, halt = {}): Zustand {
  let z = start;
  for (let n = 0; (z.minute < ziel || z.entscheidung) && !z.siedlung.verloren; n++) {
    if (z.entscheidung) {
      const id = z.entscheidung.id;
      z = entscheide(z, inhalte, inhalte.testereignisse.find((e) => e.id === id)!.aktionen[0]!);
    } else z = rueckeVor(z, inhalte, Math.min(ziel, z.minute + schritt(n)), halt).zustand;
  }
  return z;
}
