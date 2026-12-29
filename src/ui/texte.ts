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
    case 'spielstart': return 'Die Siedlung wird gegründet.';
    case 'tageswechsel': return `Tag ${m.werte.tag} beginnt.`;
    case 'testereignis': return e?.text ?? 'Vergangenes Ereignis';
    case 'entscheidung': return `${e?.name ?? 'Entscheidung'}: ${m.werte.aktion}`;
    case 'bau_fertig': {
      const name = inhalte.gebaeude.find((g) => g.id === m.id)?.name ?? 'Gebäude';
      return m.werte.stufe === 1 ? `Fertig gebaut: ${name}.` : `${name} ist jetzt auf Stufe ${m.werte.stufe}.`;
    }
    case 'ernte': return `Geerntet: ${inhalte.anbau.find((a) => a.id === m.id)?.name ?? 'Feld'}, ${zahl(Number(m.werte.menge))} Rohnahrung.`;
    case 'auftrag_fertig': return `Auftrag fertig: ${m.werte.menge} ${rezeptName(m.id, inhalte)}.`;
    case 'mangel': return m.id === 'wasser'
      ? `Das Trinkwasser reicht nur noch für ${tageText(Number(m.werte.tage))}.`
      : `Das Essen reicht nur noch für ${tageText(Number(m.werte.tage))}.`;
    case 'zettel_erledigt': {
      const titel = inhalte.pinnwand.find((x) => x.id === m.id)?.titel ?? 'Zettel';
      return m.werte.name ? `Wunsch von ${m.werte.name} erfüllt: ${titel}` : `Aufgabe erledigt: ${titel}`;
    }
    case 'unfall': return `Unfall bei Überstunden: ${m.werte.name} verliert ${m.werte.schaden} Gesundheit.`;
    case 'fest': return `${inhalte.anlaesse.find((a) => a.id === m.id)?.name ?? 'Fest'}: ${m.werte.note}!${Number(m.werte.belohnung) > 0 ? ' Du darfst unter „Einwohner, Ereignisse“ eine Belohnung wählen.' : ''}`;
    case 'wochenbericht': return `Wochenbericht: Die Moral liegt im Schnitt bei ${m.werte.schnitt}.`;
    case 'verlaesst': return `${m.werte.name} hat die Siedlung verlassen, die Moral war zu lange am Boden.`;
    case 'gestorben': return `${m.werte.name} ist ${m.werte.ursache === 'durst' ? 'verdurstet' : 'verhungert'}.`;
    case 'ausfall': return `${m.werte.name} ist zusammengebrochen und fällt ${m.werte.tage} Tage aus.`;
    case 'rueckkehr': return `${m.werte.name} ist wieder auf den Beinen.`;
    case 'verloren': return 'Die Siedlung ist untergegangen.';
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

export function taetigkeitName(id: string, inhalte: Inhalte): string {
  switch (id) {
    case 'schlaf': return 'schläft';
    case 'frei': return 'hat frei';
    case 'bettlaegerig': return 'bettlägerig';
    case 'ausgefallen': return 'fällt aus';
    case 'eigenarbeit': return 'Eigenarbeit';
    default: return inhalte.taetigkeiten.find((t) => t.id === id)?.name ?? id;
  }
}
export const besteFaehigkeiten = (p: Person, n: number) =>
  Object.entries(p.faehigkeiten).sort((a, b) => b[1] - a[1]).slice(0, n);

export function hindernisText(h: Hindernis, inhalte: Inhalte): string {
  switch (h.art) {
    case 'station': return 'Das Gebäude fehlt noch.';
    case 'groesse': return 'Das Gebäude ist noch zu klein.';
    case 'forschung': return 'Dafür ist Forschung nötig.';
    case 'lager_voll': return 'Das Lager ist voll.';
    case 'erfuellt': return 'Genug vorhanden.';
    case 'winter': return 'Im Winter ruhen die Felder.';
    case 'wasser': return 'Es fehlt Schmutzwasser aus dem Brunnen.';
    case 'kein_auftrag': return 'Kein Auftrag. Gib einen im Bereich „Betrieb“.';
    case 'material': return `Es fehlt: ${item(inhalte, h.fehlt).name}.`;
  }
}
export function bauhindernisText(h: Bauhindernis, inhalte: Inhalte): string {
  switch (h.art) {
    case 'maxstufe': return 'Weitere Stufen kommen später.';
    case 'hauptgebaeude': return 'Zuerst muss das Hauptgebäude ausgebaut werden.';
    case 'im_bau': return 'Hier wird schon gebaut.';
    case 'forschung': return 'Dafür ist Forschung nötig.';
    case 'einwohner': return `Dafür brauchst du ${h.noetig} Einwohner.`;
    case 'material': return `Es fehlen: ${mengenText(h.fehlt, inhalte)}.`;
  }
}
