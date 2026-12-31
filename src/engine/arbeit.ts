import type { Eintrag, Inhalte } from '../content/schema';
import { buche, buchKopie, quelle } from './buch';
import { datum, MINUTEN_PRO_STUNDE, MINUTEN_PRO_TAG } from './kalender';
import type { Meldung } from './spiel';
import {
  betten, dringlichkeitsrang, fuellwert, istFreierTag, lagergewicht, inSpanne, schicht, gebaeude, gebaeudewert, gewicht, jahreszeitregeln, kapazitaet, LEERER_TAG, menge, platzFrei, rezept, sorte,
  tank, versorgung, zierstufe, zusatzEnergie, type Ablage, type Auftrag, type Bauort, type Bauwerk, type Eigenarbeit, type Feier, type Mengen, type Person, type Siedlung, type Tageswerte,
} from './siedlung';

type Taetigkeit = Eintrag<'taetigkeiten'>;
type Melde = (art: Meldung['art'], id: string, werte?: Meldung['werte']) => void;
const WINZIG = 1e-9;

// ---------- Auskunft, auch für die Oberfläche ----------

/** Haupt- und Nebenfähigkeiten kommen bei Stationen vom Gebäude. */
export function anforderung(t: Taetigkeit, inhalte: Inhalte): { haupt: string | null; neben: string[] } {
  return t.haupt === null && t.gebaeude !== null ? gebaeude(inhalte, t.gebaeude) : t;
}

/** Woraus sich das Arbeitstempo zusammensetzt. Zuschläge werden addiert, Abzüge danach malgenommen. */
export function tempoTeile(p: Person, t: Taetigkeit, inhalte: Inhalte) {
  const { bonus, energie, gesundheit, moral } = inhalte.regeln;
  const { haupt, neben } = anforderung(t, inhalte);
  return {
    zuschlaege: [...(haupt ? [{ id: haupt, je: bonus.haupt }] : []), ...neben.map((id) => ({ id, je: bonus.neben }))]
      .map(({ id, je }) => ({ id, stufe: p.faehigkeiten[id] ?? 0, plus: (p.faehigkeiten[id] ?? 0) * je })),
    muede: p.energie < energie.muedeUnter ? energie.tempoMuede : 1,
    /** Von unten nach oben die letzte passende Stufe */
    moral: moral.tempo.filter((x) => p.moral < x.unter).sort((x, y) => x.unter - y.unter)[0]?.faktor ?? 1,
    schwung: p.schwung > 0 ? moral.schwungTempo : 1,
    schwach: p.gesundheit < gesundheit.schwachUnter ? gesundheit.tempoSchwach : 1,
  };
}

export function arbeitstempo(p: Person, t: Taetigkeit, inhalte: Inhalte): number {
  const { zuschlaege, muede, schwach, moral, schwung } = tempoTeile(p, t, inhalte);
  return zuschlaege.reduce((n, z) => n + z.plus, 1) * muede * schwach * moral * schwung;
}

export type Hindernis =
  | { art: 'station' | 'groesse' | 'forschung' | 'lager_voll' | 'erfuellt' | 'winter' | 'wasser' | 'kein_auftrag' }
  | { art: 'material'; fehlt: string };

/** Schmutzwasser für Felder und Produktion. Was zum Auffüllen des Trinkwassers fehlt, bleibt zurückgehalten. */
export const nutzwasser = (s: Siedlung) =>
  Math.max(0, menge(s, 'schmutzwasser') - Math.max(0, s.trinkwasserZiel - menge(s, 'wasser')));

/** Warum ein Auftrag gerade nicht laufen kann, sonst null. */
export function auftragHindernis(a: Auftrag, s: Siedlung, inhalte: Inhalte): Hindernis | null {
  const r = rezept(inhalte, a.rezept);
  const stufe = Math.max(0, ...s.bauplaetze.map((b) => (b?.art === r.station ? b.stufe : 0)));
  if (stufe === 0) return { art: 'station' };
  if (r.groesse > stufe) return { art: 'groesse' };
  if (r.forschung) return { art: 'forschung' };
  if (s.bauplaetze.some((b) => b?.werk?.auftrag === a.nr)) return null;
  if (a.art === 'vorrat' && (a.ablage === 'privat' ? s.privat[r.ergebnis] ?? 0 : menge(s, r.ergebnis)) >= a.menge) return { art: 'erfuellt' };
  return zutatenHindernis(r, s, inhalte);
}

/** Fehlt etwas, um das nächste Stück zu beginnen? */
function zutatenHindernis(r: Eintrag<'rezepte'>, s: Siedlung, inhalte: Inhalte): Hindernis | null {
  for (const [id, n] of Object.entries(r.zutaten)) if (menge(s, id) < n) return { art: 'material', fehlt: id };
  if (nutzwasser(s) < r.wasser_l) return { art: 'wasser' };
  if (gewicht({ [r.ergebnis]: r.menge }, inhalte) - gewicht(r.zutaten, inhalte) > platzFrei(s, inhalte)) return { art: 'lager_voll' };
  return null;
}

/** Warum der Anführer an seinem Platz gerade nicht weiterkommt, sonst null. */
export function eigenarbeitHindernis(s: Siedlung, inhalte: Inhalte): Hindernis | null {
  const e = s.eigenarbeit;
  if (!e) return { art: 'kein_auftrag' };
  if (!s.bauplaetze[e.platz]?.stufe) return { art: 'station' };
  return e.rest !== null ? null : zutatenHindernis(rezept(inhalte, e.rezept), s, inhalte);
}

/** Dringendere Aufträge zuerst, sonst in der Reihenfolge der Liste. */
function naechsterAuftrag(b: Bauwerk, s: Siedlung, inhalte: Inhalte): Auftrag | undefined {
  let bester: Auftrag | undefined;
  for (const a of s.auftraege) {
    if (bester && dringlichkeitsrang(inhalte, a.dringlichkeit) <= dringlichkeitsrang(inhalte, bester.dringlichkeit)) continue;
    const r = rezept(inhalte, a.rezept);
    if (r.station === b.art && r.groesse <= b.stufe && auftragHindernis(a, s, inhalte) === null) bester = a;
  }
  return bester;
}

/** Der dringendste Auftrag, der an dieser Tätigkeit gerade laufen kann, bestimmt Überstunden und Helfer. */
export function dringend(t: Taetigkeit, s: Siedlung, inhalte: Inhalte): Eintrag<'dringlichkeit'> {
  let rang = 0;
  if (t.art === 'station') for (const a of s.auftraege) {
    const neu = dringlichkeitsrang(inhalte, a.dringlichkeit);
    if (neu > rang && rezept(inhalte, a.rezept).station === t.gebaeude && auftragHindernis(a, s, inhalte) === null) rang = neu;
  }
  return inhalte.dringlichkeit[rang]!;
}
const plaetzeJeHaus = (t: Taetigkeit, s: Siedlung, inhalte: Inhalte) => gebaeude(inhalte, t.gebaeude!).arbeitsplaetze + dringend(t, s, inhalte).helfer;

const istFertig = (b: Bauwerk) => b.stufe > 0;
/** Alles, was gerade gebaut oder verschönert wird, in der Reihenfolge der Arbeit. */
export const baustellen = (s: Siedlung): { ort: Bauort; nr: number }[] => [
  ...s.bauplaetze.flatMap((b, ort) => (b?.bau ? [{ ort, nr: b.bau.nr }] : [])),
  ...Object.entries(s.zier).flatMap(([ort, x]) => (x.bau ? [{ ort, nr: x.bau.nr }] : [])),
].sort((a, b) => a.nr - b.nr);
/** Hier wird gerade gearbeitet. */
export const baustelle = (s: Siedlung): Bauort | null => baustellen(s)[0]?.ort ?? null;

/** Nahrung, die ein Feld bei der Ernte bringt. */
export const ernteMenge = (b: Bauwerk, inhalte: Inhalte, minute: number) => b.anbau === null ? 0 : Math.round(
  gebaeudewert(inhalte, b.art, b.stufe, 'flaeche_m2') * sorte(inhalte, b.anbau.sorte).nahrung_m2 * jahreszeitregeln(minute, inhalte).ernte);

/** Warum ein Gebäude gerade keine Arbeit hat, sonst null. */
export function gebaeudeHindernis(b: Bauwerk, s: Siedlung, inhalte: Inhalte, minute: number): Hindernis | null {
  const voll = platzFrei(s, inhalte) <= WINZIG;
  if (b.anbau) {
    if (b.anbau.fortschritt >= 1) {
      return gewicht({ nahrung: ernteMenge(b, inhalte, minute) }, inhalte) > platzFrei(s, inhalte) ? { art: 'lager_voll' } : null;
    }
    const j = jahreszeitregeln(minute, inhalte);
    if (j.wachstum === 0) return { art: 'winter' };
    return j.regenanteil < 1 && nutzwasser(s) <= WINZIG ? { art: 'wasser' } : null;
  }
  if (gebaeudewert(inhalte, b.art, b.stufe, 'wasser_tag') > 0) {
    if (menge(s, 'schmutzwasser') >= tank(s, inhalte) - WINZIG) return { art: 'erfuellt' };
    return voll ? { art: 'lager_voll' } : null;
  }
  if (b.werk || naechsterAuftrag(b, s, inhalte)) return null;
  const gruende = s.auftraege
    .filter((a) => rezept(inhalte, a.rezept).station === b.art)
    .map((a) => auftragHindernis(a, s, inhalte));
  return gruende.find((h) => h !== null && h.art !== 'erfuellt') ?? gruende[0] ?? { art: 'kein_auftrag' };
}

/** Beim Sammeln bleibt ein Teil des Lagers frei, damit Wasser und Ernte immer Platz finden. */
const sammelplatz = (s: Siedlung, inhalte: Inhalte) =>
  platzFrei(s, inhalte) - kapazitaet(s, inhalte) * inhalte.regeln.lagerFreiBeimSammeln;

/** Wie viele Leute hier gleichzeitig Platz haben, auch wenn gerade nichts zu tun ist. */
export function arbeitsplaetze(t: Taetigkeit, s: Siedlung, inhalte: Inhalte): number {
  const n = t.art === 'bauen' ? inhalte.regeln.bau.maxLeute : t.art === 'feier' ? inhalte.regeln.feier.maxHelfer : t.art === 'sammeln' ? s.personen.length
    : s.bauplaetze.filter((b) => b?.art === t.gebaeude).length * plaetzeJeHaus(t, s, inhalte);
  return Math.min(n, s.hoechstens[t.id] ?? Infinity);
}

/** Arbeitsstunden, die ein Fest zur Vorbereitung braucht. */
export const feierstunden = (f: Pick<Feier, 'aufwand' | 'vorbereitung'>, { aufwand, regeln }: Inhalte) =>
  (aufwand.find((a) => a.id === f.aufwand)?.stunden ?? 0) * (regeln.feier.vorbereitung.find((v) => v.tage === f.vorbereitung)?.arbeit ?? 1);

/** Tätigkeit, nach der sich Belastung und Tempo richten. Der Anführer arbeitet an seinem Platz wie an der Station. */
export const ausgeuebt = (p: Person, s: Siedlung, inhalte: Inhalte): Taetigkeit | undefined => p.taetigkeit === 'eigenarbeit'
  ? inhalte.taetigkeiten.find((t) => t.gebaeude !== null && t.gebaeude === s.bauplaetze[s.eigenarbeit?.platz ?? -1]?.art)
  : inhalte.taetigkeiten.find((t) => t.id === p.taetigkeit);

/** Wie viele Leute eine Tätigkeit gerade brauchen kann. */
export function freiePlaetze(t: Taetigkeit, s: Siedlung, inhalte: Inhalte, minute: number): number {
  if (t.art === 'bauen') return baustelle(s) !== null ? inhalte.regeln.bau.maxLeute : 0;
  if (t.art === 'feier') return s.feier && s.feier.erledigt < feierstunden(s.feier, inhalte) && minute < s.feier.tag * MINUTEN_PRO_TAG ? inhalte.regeln.feier.maxHelfer : 0;
  if (t.art === 'sammeln') return sammelplatz(s, inhalte) > WINZIG ? s.personen.length : 0;
  const plaetze = plaetzeJeHaus(t, s, inhalte);
  return s.bauplaetze.reduce(
    (n, b) => n + (b && b.art === t.gebaeude && istFertig(b) && !gebaeudeHindernis(b, s, inhalte, minute) ? plaetze : 0), 0);
}

// ---------- Ein Rechenschritt ----------

const zaehle = (m: Mengen, id: string, n: number) => (m[id] = (m[id] ?? 0) + n);
function lagere(s: Siedlung, id: string, n: number, woher: string): void {
  buche(s.heute.buch, id, woher, n);
  zaehle(s.lager, id, n);
  zaehle(s.heute.erzeugt, id, n);
}
function entnimm(s: Siedlung, id: string, n: number, wohin: string): void {
  buche(s.heute.buch, id, wohin, -n);
  s.lager[id] = Math.max(0, menge(s, id) - n);
  zaehle(s.heute.verbraucht, id, n);
}

const tagKopie = (t: Tageswerte): Tageswerte => ({ erzeugt: { ...t.erzeugt }, verbraucht: { ...t.verbraucht }, verdorben: { ...t.verdorben }, gegessen: { ...t.gegessen }, buch: buchKopie(t.buch) });

/** Eigene Kopie von allem, was ein Schritt ändert. Der alte Zustand bleibt unberührt. */
const kopie = (s: Siedlung): Siedlung => ({
  ...s,
  lager: { ...s.lager },
  privat: { ...s.privat },
  eigenarbeit: s.eigenarbeit && { ...s.eigenarbeit },
  feier: s.feier && { ...s.feier },
  personen: s.personen.map((p) => ({ ...p, gegessen: { ...p.gegessen }, woche: { ...p.woche } })),
  bauplaetze: s.bauplaetze.map((b) => b && {
    ...b, bau: b.bau && { ...b.bau }, anbau: b.anbau && { ...b.anbau }, werk: b.werk && { ...b.werk },
  }),
  zier: Object.fromEntries(Object.entries(s.zier).map(([id, x]) => [id, { ...x, bau: x.bau && { ...x.bau } }])),
  auftraege: s.auftraege.map((a) => ({ ...a })),
  heute: tagKopie(s.heute),
  gewarnt: { ...s.gewarnt },
});

/** Rechnet die Siedlung ab `minute` um einen Schritt weiter. */
export function siedlungsschritt(alt: Siedlung, inhalte: Inhalte, minute: number, melde: Melde): Siedlung {
  if (alt.verloren) return alt;
  const s = kopie(alt);
  const stunden = inhalte.regeln.schrittMinuten / MINUTEN_PRO_STUNDE;
  verteile(s, inhalte, minute);
  arbeite(s, inhalte, minute, stunden, melde);
  filtere(s, inhalte, stunden);
  versorge(s, inhalte, minute, stunden, melde);
  warne(s, inhalte, minute, melde);
  return s;
}

/** Die Leute verteilen sich: erst feste Zuweisungen, dann nach Priorität und Können. */
function verteile(s: Siedlung, inhalte: Inhalte, minute: number): void {
  const { gesundheit } = inhalte.regeln;
  const stunde = (minute % MINUTEN_PRO_TAG) / MINUTEN_PRO_STUNDE;

  for (const p of s.personen) {
    p.ueberstunden = null;
    p.taetigkeit = p.ausfallBis !== null ? 'ausgefallen'
      : p.gesundheit < gesundheit.bettlaegerigUnter ? 'bettlaegerig' : inSpanne(stunde, schicht(inhalte, p.schicht).schlaf) ? 'schlaf' : 'frei';
  }

  if (istFreierTag(s, minute)) return;
  if (s.eigenarbeit) {
    const p = s.personen.find((x) => x.anfuehrer);
    if (p && (p.taetigkeit === 'frei' || p.taetigkeit === 'schlaf')) setzeAnEigenenPlatz(p, s.eigenarbeit, s, inhalte);
  }

  const imDienst = (p: Person) => inSpanne(stunde, schicht(inhalte, p.schicht).arbeit);
  let frei = s.personen.filter((p) => p.taetigkeit === 'frei' && imDienst(p));
  const eilige = s.auftraege.some((a) => dringlichkeitsrang(inhalte, a.dringlichkeit) > 0);
  if (frei.length === 0 && !eilige) return;
  const stellen = inhalte.taetigkeiten.map((t) => ({ t, frei: Math.min(s.hoechstens[t.id] ?? Infinity, freiePlaetze(t, s, inhalte, minute)) }));
  const setze = (p: Person, stelle: (typeof stellen)[number]) => {
    p.taetigkeit = stelle.t.id;
    stelle.frei--;
    frei = frei.filter((f) => f !== p);
  };
  if (eilige) {
    const unwichtig = (id: string | null) => id === null || !inhalte.taetigkeiten.some((t) => t.id === id && t.wichtig);
    const reihe = stellen.map((x) => ({ x, d: dringend(x.t, s, inhalte) })).filter(({ d }) => dringlichkeitsrang(inhalte, d.id) > 0)
      .sort((a, b) => dringlichkeitsrang(inhalte, b.d.id) - dringlichkeitsrang(inhalte, a.d.id));
    for (const { x, d } of reihe) {
      const darf = (p: Person) => p.fest === x.t.id || (d.zieht_ab ? unwichtig(p.fest) : p.fest === null && s.automatik);
      const bester = (leute: Person[]) => leute.filter(darf)
        .sort((a, b) => Number(b.fest === x.t.id) - Number(a.fest === x.t.id) || arbeitstempo(b, x.t, inhalte) - arbeitstempo(a, x.t, inhalte))[0];
      // Erst wer im Dienst ist, dann Leute, deren Schicht vor Kurzem endete.
      for (let p = bester(frei); p && x.frei > 0; p = bester(frei)) setze(p, x);
      const laenger = s.personen.filter((p) => (p.taetigkeit === 'frei' || p.taetigkeit === 'schlaf') && !imDienst(p)
        && !(p.anfuehrer && s.eigenarbeit?.ruht) && p.energie > inhalte.regeln.ueberstundenAbEnergie
        && nachDienst(stunde, schicht(inhalte, p.schicht).arbeit) < d.ueberstunden);
      for (let p = bester(laenger); p && x.frei > 0; p = bester(laenger.filter((q) => q.ueberstunden === null))) {
        setze(p, x);
        p.ueberstunden = d.id;
      }
    }
  }
  for (const p of frei) {
    const stelle = p.fest && stellen.find((x) => x.t.id === p.fest && x.frei > 0);
    if (stelle) setze(p, stelle);
  }
  if (!s.automatik) return;
  for (let prio = 3; prio > 0; prio--) {
    const gleich = stellen.filter((x) => (s.prioritaeten[x.t.id] ?? 0) === prio);
    // Reihum bekommt jede Tätigkeit eine Person, jeweils die bestmögliche Paarung zuerst.
    for (let runde = gleich.filter((x) => x.frei > 0); runde.length > 0 && frei.length > 0; runde = gleich.filter((x) => x.frei > 0)) {
      while (runde.length > 0 && frei.length > 0) {
        let beste = { p: frei[0]!, x: runde[0]!, tempo: -1 };
        for (const x of runde) for (const p of frei) {
          const tempo = arbeitstempo(p, x.t, inhalte);
          if (tempo > beste.tempo) beste = { p, x, tempo };
        }
        setze(beste.p, beste.x);
        runde = runde.filter((x) => x !== beste.x);
      }
    }
  }
}

/** Stunden seit dem Ende der Schicht */
const nachDienst = (stunde: number, arbeit: readonly (readonly [number, number])[]) => (stunde - arbeit.at(-1)![1] + 24) % 24;

/** Der Anführer arbeitet ohne Schicht, bis die Energie leer ist, und schläft sich dann aus. */
function setzeAnEigenenPlatz(p: Person, e: Eigenarbeit, s: Siedlung, inhalte: Inhalte): void {
  if (p.energie <= 0) e.ruht = true;
  else if (p.energie >= inhalte.regeln.anfuehrerWeiterAbEnergie) e.ruht = false;
  if (e.ruht) p.taetigkeit = 'schlaf';
  else if (!eigenarbeitHindernis(s, inhalte)) p.taetigkeit = 'eigenarbeit';
}

/** Verteilt die Leute einer Station auf ihre Gebäude. Prüft jedes erst, wenn das vorige gearbeitet hat. */
function* teams(t: Taetigkeit, leute: Person[], s: Siedlung, inhalte: Inhalte, minute: number) {
  const plaetze = plaetzeJeHaus(t, s, inhalte);
  let ab = 0;
  for (const [platz, b] of s.bauplaetze.entries()) {
    if (!b || b.art !== t.gebaeude || !istFertig(b) || gebaeudeHindernis(b, s, inhalte, minute)) continue;
    yield { b, platz, team: leute.slice(ab, ab + plaetze) };
    ab += plaetze;
  }
}

/** Wer gerade in welchem Gebäude arbeitet: Bauplatz → Leute. */
export function belegung(t: Taetigkeit, s: Siedlung, inhalte: Inhalte, minute: number): Map<number, Person[]> {
  const leute = s.personen.filter((p) => p.taetigkeit === t.id);
  const orte = new Map<number, Person[]>();
  if (!t.gebaeude || leute.length === 0) return orte;
  for (const { platz, team } of teams(t, leute, s, inhalte, minute)) if (team.length > 0) orte.set(platz, team);
  // Wer sein Stück gerade beendet hat, steht bis zum nächsten Schritt noch an der ersten Station.
  const versorgt = new Set([...orte.values()].flat());
  const uebrig = leute.filter((p) => !versorgt.has(p));
  const erste = s.bauplaetze.findIndex((b) => b?.art === t.gebaeude && istFertig(b));
  if (uebrig.length > 0 && erste >= 0) orte.set(erste, [...(orte.get(erste) ?? []), ...uebrig]);
  return orte;
}

function arbeite(s: Siedlung, inhalte: Inhalte, minute: number, stunden: number, melde: Melde): void {
  const dunkel = datum(minute, inhalte.zeit).nacht ? inhalte.regeln.tempoNachtsDraussen : 1;
  const tempo = (p: Person, t: Taetigkeit) => arbeitstempo(p, t, inhalte) * (t.draussen ? dunkel : 1);
  for (const p of s.personen) if (p.ueberstunden) zaehle(p.woche, `ueberstunden:${p.ueberstunden}`, stunden);
  for (const t of inhalte.taetigkeiten) {
    const leute = s.personen.filter((p) => p.taetigkeit === t.id);
    if (leute.length === 0) continue;
    if (t.art === 'feier') {
      if (s.feier) s.feier.erledigt += leute.reduce((n, p) => n + tempo(p, t), 0) * stunden;
      continue;
    }
    if (t.art === 'bauen') bauen(s, inhalte, leute.map((p) => tempo(p, t)), stunden, melde);
    else if (t.art === 'sammeln') {
      const [id, proStunde] = Object.entries(t.ertrag_h)[0]!;
      const n = leute.reduce((summe, p) => summe + tempo(p, t), 0) * proStunde * stunden;
      lagereSoWeitPlatz(s, inhalte, id, n, quelle('sammeln', t.id), sammelplatz(s, inhalte));
    } else {
      const plaetze = gebaeude(inhalte, t.gebaeude!).arbeitsplaetze;
      for (const { b, team } of teams(t, leute, s, inhalte, minute)) {
        const kraft = team.reduce((n, p) => n + tempo(p, t), 0) * stunden * (b.bau ? inhalte.regeln.bau.tempoImAusbau : 1);
        if (kraft > 0) stationsarbeit(b, s, inhalte, minute, kraft, plaetze, melde);
      }
    }
  }
  const chef = s.personen.find((p) => p.taetigkeit === 'eigenarbeit');
  const t = chef && ausgeuebt(chef, s, inhalte);
  const b = s.bauplaetze[s.eigenarbeit?.platz ?? -1];
  if (chef && t && b) {
    eigenarbeit(s.eigenarbeit!, s, inhalte, tempo(chef, t) * stunden * (b.bau ? inhalte.regeln.bau.tempoImAusbau : 1) * inhalte.regeln.bau.stufen[b.stufe - 1]!.leistung, melde);
  }
}

function lagereSoWeitPlatz(s: Siedlung, inhalte: Inhalte, id: string, n: number, woher: string, platz = platzFrei(s, inhalte)): void {
  const kg = gewicht({ [id]: 1 }, inhalte);
  lagere(s, id, kg > 0 ? Math.min(n, Math.max(0, platz) / kg) : n, woher);
}

function bauen(s: Siedlung, inhalte: Inhalte, tempo: number[], stunden: number, melde: Melde): void {
  const ort = baustelle(s);
  if (ort === null) return;
  const { bau } = inhalte.regeln;
  const getan = tempo.reduce((n, t) => n + t, 0) * tempo.length ** (bau.teamExponent - 1) * stunden;
  if (typeof ort === 'string') return verschoenern(s, inhalte, ort, getan, melde);
  const b = s.bauplaetze[ort]!;
  if (!b.bau) return;
  b.bau.erledigt += getan;
  if (b.bau.erledigt < bau.stufen[b.stufe]!.arbeitsstunden) return;
  b.stufe++;
  b.bau = null;
  if (b.art === bau.hauptgebaeude) {
    while (s.bauplaetze.length < bau.stufen[b.stufe - 1]!.bauplaetze) s.bauplaetze.push(null);
  }
  melde('bau_fertig', b.art, { stufe: b.stufe });
}

function verschoenern(s: Siedlung, inhalte: Inhalte, ort: string, getan: number, melde: Melde): void {
  const x = s.zier[ort]!;
  x.bau!.erledigt += getan;
  const ziel = zierstufe(inhalte, x.bau!.ziel);
  if (x.bau!.erledigt < ziel.stunden) return;
  // Beim Umgestalten ersetzt das Neue die bisherige Wahl.
  x.fertig = [...x.fertig.slice(0, ziel.stufe - 1), ziel.id];
  x.bau = null;
  for (const [id, n] of Object.entries(ziel.ertrag)) lagereSoWeitPlatz(s, inhalte, id, n, quelle('zier', x.art));
  melde('zier_fertig', ziel.id, { ort });
}

/** Verdient ein ganzer Arbeitstag an allen Plätzen eines Gebäudes. */
const tagesstunden = (inhalte: Inhalte, plaetze: number) =>
  plaetze * inhalte.regeln.schichtStunden;

function stationsarbeit(b: Bauwerk, s: Siedlung, inhalte: Inhalte, minute: number, kraft: number, plaetze: number, melde: Melde): void {
  const wasserProTag = gebaeudewert(inhalte, b.art, b.stufe, 'wasser_tag');
  if (b.anbau) feldarbeit(b, s, inhalte, minute, kraft / tagesstunden(inhalte, plaetze), melde);
  else if (wasserProTag > 0) {
    const n = (kraft / tagesstunden(inhalte, plaetze)) * wasserProTag;
    lagereSoWeitPlatz(s, inhalte, 'schmutzwasser', Math.min(n, Math.max(0, tank(s, inhalte) - menge(s, 'schmutzwasser'))), quelle('brunnen', '', s.bauplaetze.indexOf(b)));
  } else stelleHer(b, s, inhalte, kraft * inhalte.regeln.bau.stufen[b.stufe - 1]!.leistung, melde);
}

function feldarbeit(b: Bauwerk, s: Siedlung, inhalte: Inhalte, minute: number, tage: number, melde: Melde): void {
  const a = b.anbau!;
  const art = sorte(inhalte, a.sorte);
  const j = jahreszeitregeln(minute, inhalte);
  const flaeche = gebaeudewert(inhalte, b.art, b.stufe, 'flaeche_m2');
  const wasserGesamt = flaeche * art.wasser_m2 * j.wasserbedarf * (1 - j.regenanteil);
  let plus = Math.min(1 - a.fortschritt, (tage * j.wachstum) / art.tage);
  if (wasserGesamt > 0) {
    plus = Math.min(plus, nutzwasser(s) / wasserGesamt);
    entnimm(s, 'schmutzwasser', plus * wasserGesamt, quelle('feld', a.sorte, s.bauplaetze.indexOf(b)));
  }
  a.fortschritt += plus;
  ernte(b, s, inhalte, minute, melde);
}

function ernte(b: Bauwerk, s: Siedlung, inhalte: Inhalte, minute: number, melde: Melde): void {
  const a = b.anbau!;
  if (a.fortschritt < 1 - WINZIG) return;
  a.fortschritt = 1;
  const n = ernteMenge(b, inhalte, minute);
  // Ohne Platz im Lager bleibt die reife Ernte auf dem Feld stehen.
  if (gewicht({ nahrung: n }, inhalte) > platzFrei(s, inhalte)) return;
  lagere(s, 'nahrung', n, quelle('ernte', a.sorte, s.bauplaetze.indexOf(b)));
  a.fortschritt = 0;
  melde('ernte', a.sorte, { menge: n });
}

function stelleHer(b: Bauwerk, s: Siedlung, inhalte: Inhalte, kraft: number, melde: Melde): void {
  const platz = s.bauplaetze.indexOf(b);
  for (let rest = kraft; rest > WINZIG; ) {
    if (!b.werk) {
      const a = naechsterAuftrag(b, s, inhalte);
      if (!a) return;
      const r = rezept(inhalte, a.rezept);
      nimmZutaten(r, s, platz);
      b.werk = { rezept: r.id, auftrag: a.nr, rest: r.arbeitsstunden };
    }
    const getan = Math.min(rest, b.werk.rest);
    rest -= getan;
    b.werk.rest -= getan;
    if (b.werk.rest > WINZIG) return;
    const r = rezept(inhalte, b.werk.rezept);
    const a = s.auftraege.find((x) => x.nr === b.werk!.auftrag);
    b.werk = null;
    legeAb(r, s, platz, a?.ablage ?? 'lager');
    if (!a) continue;
    a.erledigt += r.menge;
    if (a.art === 'menge' && a.erledigt >= a.menge) {
      s.auftraege = s.auftraege.filter((x) => x !== a);
      melde('auftrag_fertig', r.id, { menge: a.erledigt });
    }
  }
}

function nimmZutaten(r: Eintrag<'rezepte'>, s: Siedlung, platz: number): void {
  for (const [id, n] of Object.entries(r.zutaten)) entnimm(s, id, n, quelle('rezept', r.id, platz));
  if (r.wasser_l > 0) entnimm(s, 'schmutzwasser', r.wasser_l, quelle('rezept', r.id, platz));
}

/** Fertige Ware kommt ins Lager und bei Bedarf gleich weiter ins private Abteil. */
function legeAb(r: Eintrag<'rezepte'>, s: Siedlung, platz: number, ablage: Ablage): void {
  lagere(s, r.ergebnis, r.menge, quelle('rezept', r.id, platz));
  if (ablage === 'lager') return;
  s.lager[r.ergebnis] = menge(s, r.ergebnis) - r.menge;
  zaehle(s.privat, r.ergebnis, r.menge);
  buche(s.heute.buch, r.ergebnis, quelle('privat'), -r.menge);
}

function eigenarbeit(e: Eigenarbeit, s: Siedlung, inhalte: Inhalte, kraft: number, melde: Melde): void {
  const r = rezept(inhalte, e.rezept);
  for (let rest = kraft; rest > WINZIG; ) {
    if (e.rest === null) {
      if (eigenarbeitHindernis(s, inhalte)) return;
      nimmZutaten(r, s, e.platz);
      e.rest = r.arbeitsstunden;
    }
    const getan = Math.min(rest, e.rest);
    rest -= getan;
    e.rest -= getan;
    if (e.rest > WINZIG) return;
    e.rest = null;
    e.erledigt += r.menge;
    legeAb(r, s, e.platz, e.ablage);
    if (e.menge > 0 && e.erledigt >= e.menge) {
      s.eigenarbeit = null;
      melde('auftrag_fertig', r.id, { menge: e.erledigt });
      return;
    }
  }
}

/** Filtert Schmutzwasser, bis der gewünschte Vorrat an Trinkwasser da ist. */
function filtere(s: Siedlung, inhalte: Inhalte, stunden: number): void {
  const filter = s.bauplaetze.reduce((n, b) => n + (b ? gebaeudewert(inhalte, b.art, b.stufe, 'filter_tag') * (b.bau ? inhalte.regeln.bau.tempoImAusbau : 1) : 0), 0);
  const n = Math.min((filter * stunden) / 24, menge(s, 'schmutzwasser'), s.trinkwasserZiel - menge(s, 'wasser'));
  if (n <= 0) return;
  entnimm(s, 'schmutzwasser', n, quelle('filter'));
  lagere(s, 'wasser', n, quelle('filter'));
}

function versorge(s: Siedlung, inhalte: Inhalte, minute: number, stunden: number, melde: Melde): void {
  const { bedarf, energie } = inhalte.regeln;
  const tage = stunden / 24;
  const wasserProTag = bedarf.wasserProTag * jahreszeitregeln(minute, inhalte).wasserbedarf;
  const mitBett = new Set(s.personen.slice(0, betten(s, inhalte)));

  for (const p of s.personen) {
    if (p.ausfallBis !== null) {
      if (minute >= p.ausfallBis) {
        Object.assign(p, { ausfallBis: null, gesundheit: 50, nahrung: 50, wasser: 50, energie: 50 });
        melde('rueckkehr', p.id, { name: p.name });
      }
      continue;
    }
    const t = ausgeuebt(p, s, inhalte);
    const last = t ? bedarf.belastung[t.belastung] : 1;
    if (t) p.energie = Math.max(0, p.energie - energie.proArbeitsstunde[t.belastung] * stunden);
    else if (p.taetigkeit !== 'frei') {
      p.energie = Math.min(100, p.energie + energie.schlafProStunde * stunden * (mitBett.has(p) ? 1 : energie.faktorOhneBett));
    }
    p.nahrung = Math.max(0, p.nahrung - (100 / bedarf.tageBisLeer.nahrung) * p.verbrauch * last * tage);
    p.wasser = Math.max(0, p.wasser - (100 / bedarf.tageBisLeer.wasser) * p.verbrauch * last * tage * (wasserProTag / bedarf.wasserProTag));
  }

  // Wer am dringendsten braucht, kommt zuerst dran.
  const da = s.personen.filter((p) => p.ausfallBis === null && p.taetigkeit !== 'schlaf');
  for (const p of [...da].sort((a, b) => a.wasser - b.wasser)) {
    if (p.wasser <= bedarf.essenAb) nimm(s, inhalte, p, 'wasser', 100 / (bedarf.tageBisLeer.wasser * bedarf.wasserProTag), wasserProTag);
  }
  for (const p of [...da].sort((a, b) => a.nahrung - b.nahrung)) {
    if (p.nahrung <= bedarf.essenAb) nimm(s, inhalte, p, 'nahrung', 100 / (bedarf.tageBisLeer.nahrung * bedarf.nahrungProTag), bedarf.nahrungProTag);
  }

  for (const p of [...s.personen]) {
    if (p.ausfallBis !== null) continue;
    const verlust = (p.nahrung <= 0 ? 100 / bedarf.tageBisTod.nahrung : 0) + (p.wasser <= 0 ? 100 / bedarf.tageBisTod.wasser : 0);
    p.gesundheit = Math.min(100, p.gesundheit + (verlust > 0 ? -verlust : bedarf.heilungProTag) * tage);
    if (p.gesundheit > WINZIG) continue;
    if (p.anfuehrer) {
      Object.assign(p, { gesundheit: 0, taetigkeit: 'ausgefallen', ausfallBis: minute + inhalte.regeln.anfuehrerAusfallTage * MINUTEN_PRO_TAG });
      melde('ausfall', p.id, { name: p.name, tage: inhalte.regeln.anfuehrerAusfallTage });
    } else {
      s.personen = s.personen.filter((x) => x !== p);
      melde('gestorben', p.id, { name: p.name, ursache: p.wasser <= 0 ? 'durst' : 'hunger' });
    }
  }
  if (!s.personen.some((p) => !p.anfuehrer)) {
    s.verloren = true;
    melde('verloren', '');
  }
}

/** Isst oder trinkt nach der eigenen oder allgemeinen Regel, höchstens bis zur Ration des Tages. */
function nimm(s: Siedlung, inhalte: Inhalte, p: Person, art: 'nahrung' | 'wasser', jePunkt: number, bedarfProTag: number): void {
  const regel = p.regel ?? s.regel;
  const reihenfolge = art === 'nahrung' ? regel.essen : regel.trinken;
  const ration = art === 'nahrung' ? regel.rationNahrung : regel.rationWasser;
  const schon = reihenfolge.reduce((n, id) => n + (p.gegessen[id] ?? 0) * fuellwert(inhalte, id, art), 0);
  let darf = ration >= 1 ? Infinity : Math.max(0, ration * bedarfProTag * p.verbrauch - schon);
  for (const id of reihenfolge) {
    const fuellt = fuellwert(inhalte, id, art);
    const grenze = (regel.grenzen[id] ?? Infinity) - (p.gegessen[id] ?? 0);
    const n = Math.min(menge(s, id), (100 - p[art]) / jePunkt / fuellt, grenze, darf / fuellt);
    if (!(n > 0)) continue;
    entnimm(s, id, n, quelle('person', p.id));
    darf -= n * fuellt;
    zaehle(s.heute.gegessen, id, n);
    zaehle(p.gegessen, id, n);
    p[art] = Math.min(100, p[art] + n * fuellt * jePunkt);
    p.energie = Math.min(100, p.energie + n * zusatzEnergie(inhalte, id));
  }
}

function warne(s: Siedlung, inhalte: Inhalte, minute: number, melde: Melde): void {
  if (s.verloren) return;
  for (const art of ['nahrung', 'wasser'] as const) {
    const { tage } = versorgung(s, inhalte, art, minute);
    const grenze = inhalte.regeln.warnungTage[art];
    if (tage < grenze && !s.gewarnt[art]) {
      s.gewarnt[art] = true;
      melde('mangel', art, { tage: Math.round(tage * 10) / 10 });
    } else if (tage > grenze * 1.5) s.gewarnt[art] = false;
  }
}

/** Mitternacht: Verderb abziehen und den Tagesbericht ablegen. */
export function tagesabschluss(alt: Siedlung, inhalte: Inhalte, minute: number): Siedlung {
  if (alt.verloren) return alt;
  const s = kopie(alt);
  for (const [id, anteil] of Object.entries(inhalte.regeln.verderbProTag)) {
    const n = menge(s, id) * anteil;
    if (n <= 0) continue;
    s.lager[id] = menge(s, id) - n;
    zaehle(s.heute.verdorben, id, n);
    buche(s.heute.buch, id, quelle('verdorben'), -n);
  }
  for (const [id, anteil] of Object.entries(inhalte.regeln.verderbProTag)) {
    const n = (s.privat[id] ?? 0) * anteil;
    if (n <= 0) continue;
    s.privat[id]! -= n;
    zaehle(s.heute.verdorben, id, n);
  }
  const vorrat = { nahrung: versorgung(s, inhalte, 'nahrung', minute).vorrat, wasser: versorgung(s, inhalte, 'wasser', minute).vorrat };
  s.berichte = [...s.berichte, { ...s.heute, tag: minute / MINUTEN_PRO_TAG, leute: s.personen.length, vorrat }].slice(-inhalte.regeln.maxBerichte);
  s.heute = tagKopie(LEERER_TAG);
  for (const p of s.personen) Object.assign(p, { gestern: p.gegessen, gegessen: {} });
  return s;
}

export const lagerstand = (s: Siedlung, inhalte: Inhalte) => ({ kg: lagergewicht(s, inhalte), max: kapazitaet(s, inhalte) });
