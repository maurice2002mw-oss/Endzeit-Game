import type { Eintrag, Gelaende, Inhalte } from '../content/schema';
import { gibZurueck, mit, negativ, verbuche } from './befehle';
import { quelle } from './buch';
import { menge, neueZier, zierstufe, type Mengen, type Siedlung, type Zier } from './siedlung';
import type { Zustand } from './spiel';

// Verschönern: Ruinen, Straße, Wege und Zierde. Gebaut wird wie auf jeder anderen Baustelle.

export type Zierhindernis = { art: 'im_bau' } | { art: 'material'; fehlt: Mengen };

/** Lageplan eines Gebiets. Ohne eigenen gilt der des ersten. */
export const gelaende = (inhalte: Inhalte, gebiet: number): Gelaende =>
  (inhalte.gebiete.find((g) => g.nr === gebiet)?.gelaende ?? inhalte.gebiete[0]!.gelaende)!;

export const zierVon = (s: Siedlung, id: string, art: string): Zier => s.zier[id] ?? neueZier(art);

/** Was als Nächstes möglich ist. Auf der letzten Stufe bleiben die übrigen Möglichkeiten zum Umgestalten wählbar. */
export function zieroptionen(x: Zier, inhalte: Inhalte): Eintrag<'zierstufen'>[] {
  const alle = inhalte.zierstufen.filter((e) => e.zier === x.art);
  const weiter = alle.filter((e) => e.stufe === x.fertig.length + 1);
  return weiter.length > 0 ? weiter : alle.filter((e) => e.stufe === x.fertig.length && !x.fertig.includes(e.id));
}
/** Gibt es noch eine höhere Stufe? */
export const ausbaufaehig = (x: Zier, inhalte: Inhalte) => inhalte.zierstufen.some((e) => e.zier === x.art && e.stufe > x.fertig.length);

export function zierhindernis(s: Siedlung, inhalte: Inhalte, x: Zier, ziel: string): Zierhindernis | null {
  if (x.bau) return { art: 'im_bau' };
  const fehlt: Mengen = {};
  for (const [id, n] of Object.entries(zierstufe(inhalte, ziel).material)) if (menge(s, id) < n) fehlt[id] = n - Math.floor(menge(s, id));
  return Object.keys(fehlt).length > 0 ? { art: 'material', fehlt } : null;
}

export function verschoenere(z: Zustand, inhalte: Inhalte, id: string, ziel: string): Zustand {
  const s = z.siedlung;
  const ort = gelaende(inhalte, z.gebiet).zier.find((x) => x.id === id);
  if (!ort) throw new Error('Diesen Ort gibt es hier nicht.');
  const x = zierVon(s, id, ort.art);
  if (!zieroptionen(x, inhalte).some((e) => e.id === ziel) || zierhindernis(s, inhalte, x, ziel)) throw new Error('Arbeit derzeit nicht möglich.');
  const { material } = zierstufe(inhalte, ziel);
  return mit(z, {
    ...verbuche(s, negativ(material), quelle('zier', x.art)), naechsteNr: s.naechsteNr + 1,
    zier: { ...s.zier, [id]: { ...x, bau: { nr: s.naechsteNr, erledigt: 0, material, ziel } } },
  });
}

/** Vor dem ersten Handschlag kommt alles Material zurück, danach nichts. */
export function brichZierAb(z: Zustand, inhalte: Inhalte, id: string): Zustand {
  const s = z.siedlung;
  const x = s.zier[id];
  if (!x?.bau) throw new Error('Keine Baustelle.');
  return mit(z, { ...gibZurueck(s, inhalte, x.bau.erledigt === 0 ? x.bau.material : {}, quelle('zier', x.art)), zier: { ...s.zier, [id]: { ...x, bau: null } } });
}
