import type { Gelaende, Inhalte } from '../content/schema';
import type { Person, Siedlung } from '../engine/siedlung';
import type { Figur } from './karte';
import { steckbrief } from './Person';
import { HAAR, HAUT, KLEID } from './Pixel';
import { route, type Punkt, type Wegenetz } from './wege';
import { streu } from './zeichnen';

/** Bildpunkte je Sekunde */
const TEMPO = 11;
type Lauf = { x: number; y: number; ort: number; weg: Punkt[]; pause: number; schritt: number; zaehler: number };

/** Lässt freie Leute über die Wege laufen. Reine Zierde ohne Einfluss aufs Spiel. */
export class Spaziergang {
  private laeufe = new Map<string, Lauf>();

  /** `orte`: Bauplatz, an dem jemand sichtbar im Freien arbeitet */
  figuren(s: Siedlung, inhalte: Inhalte, g: Gelaende, netz: Wegenetz, orte: Map<string, number>, zeit: number, vergangen: number): Figur[] {
    const drinnen = new Set(['schlaf', 'bettlaegerig', 'ausgefallen']);
    const bild: Figur[] = [];
    s.personen.forEach((p, nr) => {
      const platz = orte.get(p.id);
      const sammelt = inhalte.taetigkeiten.some((t) => t.id === p.taetigkeit && t.art === 'sammeln');
      if (p.taetigkeit === 'frei') {
        const lauf = this.laufe(p, nr, netz, vergangen);
        bild.push({ ...aussehen(p, inhalte), x: lauf.x, y: lauf.y, schritt: lauf.pause > 0 ? 0 : lauf.schritt, arbeitet: false, weg: lauf.pause <= 0 && lauf.weg.length > 0 && lauf.weg[0]!.y < lauf.y - 0.5 });
      } else if (platz !== undefined && !drinnen.has(p.taetigkeit)) {
        const [x, y] = g.plaetze[platz]!;
        const hin = Math.sin(zeit * 0.25 + nr * 2);
        bild.push({ ...aussehen(p, inhalte), x: x + hin * 15, y: y - 10 + (nr % 5) * 5, schritt: 0, arbeitet: true, weg: false });
      } else if (sammelt) {
        // Am Zaun, wo Holz und Steine herkommen
        const y = g.feuerstelle[1] - 20 + nr * 13;
        bild.push({ ...aussehen(p, inhalte), x: nr % 2 ? -7 : 164, y, schritt: 0, arbeitet: true, weg: false });
      }
    });
    return bild;
  }

  private laufe(p: Person, nr: number, netz: Wegenetz, vergangen: number): Lauf {
    let l = this.laeufe.get(p.id);
    if (!l || !netz.punkte[l.ort]) {
      const ort = netz.tueren[(nr + 1) % netz.tueren.length]!;
      l = { ...netz.punkte[ort]!, ort, weg: [], pause: nr * 0.8, schritt: 0, zaehler: nr };
      this.laeufe.set(p.id, l);
    }
    if (l.pause > 0) { l.pause -= vergangen; return l; }
    if (l.weg.length === 0) {
      l.zaehler++;
      // Jeder zweite Gang führt ans Lagerfeuer.
      const ziel = l.zaehler % 2 ? netz.tueren.at(-1)! : netz.tueren[Math.floor(streu(nr, l.zaehler, 81) * netz.tueren.length)]!;
      l.weg = route(netz, l.ort, ziel);
      l.ort = ziel;
      if (l.weg.length === 0) { l.pause = 2; return l; }
    }
    let strecke = TEMPO * vergangen;
    while (strecke > 0 && l.weg.length > 0) {
      const ziel = l.weg[0]!;
      const weit = Math.abs(ziel.x - l.x) + Math.abs(ziel.y - l.y);
      if (weit <= strecke) { l.x = ziel.x; l.y = ziel.y; strecke -= weit; l.weg.shift(); }
      else { l.x += ((ziel.x - l.x) / weit) * strecke; l.y += ((ziel.y - l.y) / weit) * strecke; strecke = 0; }
    }
    l.schritt += vergangen;
    if (l.weg.length === 0) { l.pause = 2 + streu(nr, l.zaehler, 82) * 6; l.schritt = 0; }
    return l;
  }
}

function aussehen(p: Person, inhalte: Inhalte) {
  const a = steckbrief(p, inhalte)?.aussehen ?? {};
  const haar = a.frisur === 4 ? '#7a6a9a' : HAAR[a.haar ?? 0] ?? HAAR[0]!;
  return { id: p.id, haar, haut: (HAUT[a.haut ?? 0] ?? HAUT[0]!)[0]!, kleid: (KLEID[a.kleid ?? 0] ?? KLEID[0]!)[0]! };
}
