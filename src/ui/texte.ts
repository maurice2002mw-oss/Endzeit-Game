import type { Inhalte } from '../content/schema';
import { datum } from '../engine/kalender';
import type { Hindernis } from '../engine/arbeit';
import type { Bauhindernis } from '../engine/befehle';
import { item, type Mengen, type Person } from '../engine/siedlung';
import type { Meldung } from '../engine/spiel';

const zwei = (n: number) => String(n).padStart(2, '0');

export function uhrzeit(minute: number, inhalte: Inhalte): string {
  const d = datum(minute, inhalte.zeit);
  return `${zwei(d.stunde)}:${zwei(d.minute)}`;
}

export function datumText(minute: number, inhalte: Inhalte): string {
  const d = datum(minute, inhalte.zeit);
  return `${d.tag}. Tag ${d.jahreszeit}, Jahr ${d.jahr}`;
}

export function meldungText(m: Meldung, inhalte: Inhalte): string {
  const e = inhalte.testereignisse.find((t) => t.id === m.id);
  switch (m.art) {
    case 'spielstart': return 'Siedlung gegründet.';
    case 'tageswechsel': return `Tag ${m.werte.tag}.`;
    case 'testereignis': return e?.text ?? 'Vergangenes Ereignis';
    case 'entscheidung': return `${e?.name ?? 'Entscheidung'}: ${m.werte.aktion}`;
    case 'bau_fertig': {
      const name = inhalte.gebaeude.find((g) => g.id === m.id)?.name ?? 'Gebäude';
      return m.werte.stufe === 1 ? `Bau fertig: ${name}.` : `Ausbau fertig: ${name}, Stufe ${m.werte.stufe}.`;
    }
    case 'ernte': return `Ernte: ${inhalte.anbau.find((a) => a.id === m.id)?.name ?? 'Feld'}, ${zahl(Number(m.werte.menge))} Rohnahrung.`;
    case 'auftrag_fertig': return `Auftrag fertig: ${m.werte.menge} ${rezeptName(m.id, inhalte)}.`;
    case 'mangel': return m.id === 'wasser'
      ? `Trinkwasser knapp. Vorrat ${tageText(Number(m.werte.tage))}.`
      : `Nahrung knapp. Vorrat ${tageText(Number(m.werte.tage))}.`;
    case 'zettel_erledigt': {
      const titel = inhalte.pinnwand.find((x) => x.id === m.id)?.titel ?? 'Zettel';
      return m.werte.name ? `Wunsch erfüllt, ${m.werte.name}: ${titel}` : `Aufgabe erledigt: ${titel}`;
    }
    case 'zier_fertig': return `Fertig: ${inhalte.zierstufen.find((x) => x.id === m.id)?.name ?? 'Verschönerung'} (${zierName(String(m.werte.ort), inhalte)}).`;
    case 'unfall': return `Unfall bei Überstunden: ${m.werte.name}, Gesundheit −${m.werte.schaden}.`;
    case 'fest': return `${inhalte.anlaesse.find((a) => a.id === m.id)?.name ?? 'Fest'}: Ergebnis ${m.werte.note}.${Number(m.werte.belohnung) > 0 ? ' Belohnung wählbar unter „Einwohner, Ereignisse“.' : ''}`;
    case 'wochenbericht': return `Wochenbericht: Moral im Schnitt ${m.werte.schnitt}.`;
    case 'verlaesst': return `${m.werte.name} hat die Siedlung verlassen. Grund: Moral zu niedrig.`;
    case 'gestorben': return `${m.werte.name} ${m.werte.ursache === 'durst' ? 'verdurstet' : 'verhungert'}.`;
    case 'ausfall': return `${m.werte.name} zusammengebrochen. Ausfall ${m.werte.tage} Tage.`;
    case 'rueckkehr': return `${m.werte.name} wieder einsatzfähig.`;
    case 'verloren': return 'Siedlung untergegangen.';
  }
}

export function dauerText(minuten: number): string {
  const tage = Math.floor(minuten / 1440);
  const stunden = Math.floor((minuten % 1440) / 60);
  const teile = [
    tage > 0 && `${tage} ${tage === 1 ? 'Tag' : 'Tage'}`,
    stunden > 0 && `${stunden} Std.`,
    (minuten % 60 > 0 || minuten === 0) && `${minuten % 60} Min.`,
  ];
  return teile.filter(Boolean).join(' ');
}

export const zahl = (n: number, stellen = 0) =>
  n.toLocaleString('de-DE', { maximumFractionDigits: stellen });
/** Vorräte werden abgerundet, damit nie mehr angezeigt wird, als da ist. */
export const vorrat = (n: number) => zahl(Math.floor(n + 1e-6));
export function tageText(tage: number): string {
  if (!Number.isFinite(tage)) return 'unbegrenzt';
  const n = Math.floor(tage * 10) / 10;
  return `${zahl(n, n < 10 ? 1 : 0)} ${n === 1 ? 'Tag' : 'Tage'}`;
}
/** Änderung mit Vorzeichen, z. B. `+12` */
export function aenderung(n: number, stellen = 0): string {
  const r = Number(n.toFixed(stellen));
  return r > 0 ? `+${zahl(r, stellen)}` : r < 0 ? `−${zahl(-r, stellen)}` : '±0';
}
export const mengenText = (m: Mengen, inhalte: Inhalte) =>
  Object.entries(m).map(([id, n]) => `${zahl(n)} ${item(inhalte, id).name}`).join(', ');

export function rezeptName(id: string, inhalte: Inhalte): string {
  const r = inhalte.rezepte.find((x) => x.id === id);
  return r ? r.name ?? item(inhalte, r.ergebnis).name : 'Ware';
}
export const faehigkeitName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

/** Name eines Orts zum Verschönern, nach seiner Kennung im Lageplan */
export function zierName(id: string, inhalte: Inhalte): string {
  const o = inhalte.gebiete.flatMap((g) => g.gelaende?.zier ?? []).find((x) => x.id === id);
  return o?.name ?? inhalte.zier.find((x) => x.id === o?.art)?.name ?? 'Verschönerung';
}

export function taetigkeitName(id: string, inhalte: Inhalte): string {
  switch (id) {
    case 'schlaf': return 'Schlaf';
    case 'frei': return 'Freizeit';
    case 'bettlaegerig': return 'bettlägerig';
    case 'ausgefallen': return 'Ausfall';
    case 'eigenarbeit': return 'Eigenarbeit';
    default: return inhalte.taetigkeiten.find((t) => t.id === id)?.name ?? id;
  }
}
export const besteFaehigkeiten = (p: Person, n: number) =>
  Object.entries(p.faehigkeiten).sort((a, b) => b[1] - a[1]).slice(0, n);

export function hindernisText(h: Hindernis, inhalte: Inhalte): string {
  switch (h.art) {
    case 'station': return 'Gebäude fehlt.';
    case 'groesse': return 'Gebäudestufe zu niedrig.';
    case 'forschung': return 'Forschung nötig.';
    case 'lager_voll': return 'Lager voll.';
    case 'erfuellt': return 'Zielmenge erreicht.';
    case 'winter': return 'Winterruhe.';
    case 'wasser': return 'Schmutzwasser fehlt.';
    case 'kein_auftrag': return 'Kein Auftrag.';
    case 'material': return `Material fehlt: ${item(inhalte, h.fehlt).name}.`;
  }
}
export function bauhindernisText(h: Bauhindernis, inhalte: Inhalte): string {
  switch (h.art) {
    case 'maxstufe': return 'Höchste Stufe erreicht.';
    case 'hauptgebaeude': return 'Hauptgebäude: höhere Stufe nötig.';
    case 'im_bau': return 'Bau läuft bereits.';
    case 'forschung': return 'Forschung nötig.';
    case 'einwohner': return `${h.noetig} Einwohner nötig.`;
    case 'material': return `Material fehlt: ${mengenText(h.fehlt, inhalte)}.`;
  }
}
