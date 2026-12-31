import type { Eintrag, Inhalte } from '../content/schema';
import { feierstunden } from './arbeit';
import { mit, negativ, verbuche } from './befehle';
import { buche, buchKopie, quelle } from './buch';
import { MINUTEN_PRO_STUNDE, MINUTEN_PRO_TAG } from './kalender';
import { merke } from './moral';
import { naechsteErnte } from './prognose';
import { gebaeude, jahreszeitNr, menge, schoenheitsbonus, type Feier, type Mengen, type Person, type Siedlung } from './siedlung';
import type { Zustand } from './spiel';

export type Plan = Pick<Feier, 'anlass' | 'aufwand' | 'vorbereitung'>;
export type Festhindernis =
  | { art: 'geplant' | 'belohnung' | 'jahreszeit' }
  | { art: 'abstand'; tage: number }
  | { art: 'gebaeude'; fehlt: string }
  | { art: 'material'; fehlt: Mengen };

function finde<T extends { id: string }>(liste: T[], id: string): T {
  const e = liste.find((x) => x.id === id);
  if (!e) throw new Error(`„${id}“ gibt es nicht.`);
  return e;
}
const heute = (minute: number) => Math.floor(minute / MINUTEN_PRO_TAG);
const fehlt = (s: Siedlung, m: Mengen): Mengen =>
  Object.fromEntries(Object.entries(m).filter(([id, n]) => menge(s, id) < n).map(([id, n]) => [id, Math.ceil(n - menge(s, id))]));

/** Tage, bis etwas wieder möglich ist, sonst 0. */
function wartezeit(z: Zustand, id: string, abstand: number): number {
  const zuletzt = z.siedlung.zuletzt[id];
  return zuletzt === undefined ? 0 : Math.max(0, heute(zuletzt) + abstand - heute(z.minute));
}

/** Essen und Getränke für alle, die mitfeiern. */
export function festessen(s: Siedlung, inhalte: Inhalte, plan: Plan): Mengen {
  const jePerson = finde(inhalte.aufwand, plan.aufwand).speisen;
  const gaeste = s.personen.filter((p) => p.ausfallBis === null).length;
  return Object.fromEntries(Object.entries(finde(inhalte.anlaesse, plan.anlass).speisen).map(([id, n]) => [id, Math.ceil(n * jePerson * gaeste)]));
}

/** Güte eines Fests. `arbeit` und `essen` sind Anteile von 0 bis 1, `schoen` der Festbonus der Basis. */
export function festnote(inhalte: Inhalte, plan: Plan, schoen: number, arbeit = 1, essen = 1) {
  const { feier } = inhalte.regeln;
  const vorbereitung = feier.vorbereitung.find((v) => v.tage === plan.vorbereitung)?.punkte ?? 0;
  const punkte = (finde(inhalte.aufwand, plan.aufwand).punkte + vorbereitung + schoen) * Math.min(1, arbeit) * Math.min(1, essen);
  const note = feier.noten.findLast((n) => punkte >= n.ab - 1e-9)!;
  return { punkte, note, moral: note.moral + finde(inhalte.anlaesse, plan.anlass).moral };
}

export function festhindernis(z: Zustand, inhalte: Inhalte, plan: Plan): Festhindernis | null {
  const s = z.siedlung;
  if (s.feier) return { art: 'geplant' };
  if (s.belohnung) return { art: 'belohnung' };
  const { jahreszeit } = finde(inhalte.anlaesse, plan.anlass);
  if (jahreszeit > 0 && jahreszeitNr(z.minute + plan.vorbereitung * MINUTEN_PRO_TAG, inhalte) !== jahreszeit - 1) return { art: 'jahreszeit' };
  // Der Abstand zählt von Fest zu Fest.
  const tage = wartezeit(z, 'feier', inhalte.regeln.feier.abstandTage) - plan.vorbereitung;
  if (tage > 0) return { art: 'abstand', tage };
  const a = finde(inhalte.aufwand, plan.aufwand);
  if (a.gebaeude && !s.bauplaetze.some((b) => b?.art === a.gebaeude && b.stufe > 0)) return { art: 'gebaeude', fehlt: gebaeude(inhalte, a.gebaeude).id };
  const m = fehlt(s, a.material);
  return Object.keys(m).length > 0 ? { art: 'material', fehlt: m } : null;
}

export function planeFest(z: Zustand, inhalte: Inhalte, plan: Plan): Zustand {
  if (!inhalte.regeln.feier.vorbereitung.some((v) => v.tage === plan.vorbereitung) || festhindernis(z, inhalte, plan)) throw new Error('Fest derzeit nicht möglich.');
  return mit(z, {
    ...verbuche(z.siedlung, negativ(finde(inhalte.aufwand, plan.aufwand).material), quelle('feier')),
    feier: { ...plan, tag: heute(z.minute) + plan.vorbereitung, erledigt: 0 },
  });
}
/** Material kommt zurück, solange noch niemand angefangen hat. */
export function sageFestAb(z: Zustand, inhalte: Inhalte): Zustand {
  const f = z.siedlung.feier;
  if (!f) return z;
  const zurueck = f.erledigt === 0 ? finde(inhalte.aufwand, f.aufwand).material : {};
  return mit(z, { ...verbuche(z.siedlung, zurueck, quelle('feier')), feier: null });
}

/** Entnimmt Speisen erst aus dem allgemeinen Lager, dann aus dem privaten Abteil. */
function tischeAuf(alt: Siedlung, speisen: Mengen, faktor: number): Siedlung {
  const s = { ...alt, lager: { ...alt.lager }, privat: { ...alt.privat }, heute: { ...alt.heute, verbraucht: { ...alt.heute.verbraucht }, gegessen: { ...alt.heute.gegessen }, buch: buchKopie(alt.heute.buch) } };
  for (const [id, soll] of Object.entries(speisen)) {
    const n = Math.min(soll * faktor, menge(s, id) + (s.privat[id] ?? 0));
    const ausLager = Math.min(n, menge(s, id));
    s.lager[id] = menge(s, id) - ausLager;
    if (n > ausLager) s.privat[id] = (s.privat[id] ?? 0) - (n - ausLager);
    buche(s.heute.buch, id, quelle('feier'), -ausLager);
    s.heute.verbraucht[id] = (s.heute.verbraucht[id] ?? 0) + n;
    s.heute.gegessen[id] = (s.heute.gegessen[id] ?? 0) + n;
  }
  return s;
}
const satt = (p: Person): Person => ({ ...p, nahrung: 100, wasser: 100, gegessen: { ...p.gegessen, gericht: (p.gegessen.gericht ?? 0) + 1 } });
/** Anteil der Speisen, der da ist. Das Knappste entscheidet. */
export const gedeckt = (s: Siedlung, speisen: Mengen) =>
  Math.min(1, ...Object.entries(speisen).map(([id, n]) => (menge(s, id) + (s.privat[id] ?? 0)) / n));

/** Ist gerade die Stunde des Fests? */
export const istFeststunde = (s: Siedlung, inhalte: Inhalte, minute: number) =>
  s.feier !== null && minute >= s.feier.tag * MINUTEN_PRO_TAG + inhalte.regeln.feier.stunde * MINUTEN_PRO_STUNDE;

export function feiere(alt: Siedlung, inhalte: Inhalte, minute: number): { siedlung: Siedlung; note: string; anlass: string; belohnung: number } {
  const f = alt.feier!;
  const speisen = festessen(alt, inhalte, f);
  const essen = gedeckt(alt, speisen);
  const { note, moral } = festnote(inhalte, f, schoenheitsbonus(alt, inhalte).fest, f.erledigt / Math.max(1e-9, feierstunden(f, inhalte)), essen);
  const s = tischeAuf(alt, speisen, 1);
  return {
    siedlung: {
      ...s, feier: null, ruhetag: f.tag, zuletzt: { ...s.zuletzt, feier: minute },
      belohnung: note.belohnung > 0 ? { faktor: note.belohnung } : null,
      personen: s.personen.map((p) => (p.ausfallBis !== null ? p : merke(essen >= 1 ? satt(p) : p, 'feier', moral))),
    },
    note: note.name, anlass: f.anlass, belohnung: note.belohnung,
  };
}

/** Hebt eine Fähigkeit, höchstens bis `grenze`. */
const lerne = (p: Person, id: string, n: number, grenze: number): Person => {
  const alt = p.faehigkeiten[id] ?? 0;
  return alt >= grenze ? p : { ...p, faehigkeiten: { ...p.faehigkeiten, [id]: Math.min(grenze, alt + n) } };
};
const kenntFaehigkeit = (inhalte: Inhalte, id: string | null): id is string => id !== null && inhalte.skills_anfuehrer.some((x) => x.faehigkeit === id && id !== 'kombi');

export function waehleBelohnung(z: Zustand, inhalte: Inhalte, id: string, faehigkeit: string | null = null): Zustand {
  const s = z.siedlung;
  if (!s.belohnung) throw new Error('Keine Belohnung offen.');
  const b = finde(inhalte.belohnungen, id);
  const n = b.wert * s.belohnung.faktor;
  if (b.art === 'faehigkeit') {
    if (!kenntFaehigkeit(inhalte, faehigkeit)) throw new Error('Fähigkeit wählen.');
    return mit(z, { belohnung: null, personen: s.personen.map((p) => lerne(p, faehigkeit, n, inhalte.regeln.hoechsteFaehigkeit)) });
  }
  if (b.art === 'schwung') return mit(z, { belohnung: null, personen: s.personen.map((p) => ({ ...p, schwung: Math.max(p.schwung, Math.round(n)) })) });
  if (b.art === 'laschen') return mit(z, { belohnung: null, laschen: s.laschen + Math.round(n) });
  return mit(z, { belohnung: null, ...verbuche(s, Object.fromEntries(Object.entries(b.waren).map(([w, m]) => [w, Math.round(m * n)])), quelle('belohnung')) });
}

export type Aktionshindernis = { art: 'abstand'; tage: number } | { art: 'material'; fehlt: Mengen } | { art: 'festtag' };
export const aktionskosten = (s: Siedlung, a: Eintrag<'aktionen'>): Mengen =>
  Object.fromEntries(Object.entries(a.kosten).map(([id, n]) => [id, n * s.personen.filter((p) => p.ausfallBis === null).length]));

export function aktionshindernis(z: Zustand, a: Eintrag<'aktionen'>): Aktionshindernis | null {
  const s = z.siedlung;
  const tage = wartezeit(z, a.id, a.abstand_tage);
  if (tage > 0) return { art: 'abstand', tage };
  if (a.art === 'ruhetag' && s.feier?.tag === heute(z.minute) + 1) return { art: 'festtag' };
  const m = fehlt(s, aktionskosten(s, a));
  return Object.keys(m).length > 0 ? { art: 'material', fehlt: m } : null;
}

/** Wer beim Lernabend vorträgt: die Person, die es am besten kann. */
export const lehrer = (s: Siedlung, faehigkeit: string): Person | null =>
  s.personen.filter((p) => p.ausfallBis === null).reduce<Person | null>((a, p) => ((p.faehigkeiten[faehigkeit] ?? 0) > (a?.faehigkeiten[faehigkeit] ?? 0) ? p : a), null);

export function fuehreAktionAus(z: Zustand, inhalte: Inhalte, id: string, faehigkeit: string | null = null): Zustand {
  const a = finde(inhalte.aktionen, id);
  if (aktionshindernis(z, a)) throw new Error('Aktion derzeit nicht möglich.');
  let s = z.siedlung;
  let stufe = 0;
  if (a.art === 'lernen') {
    const wer = kenntFaehigkeit(inhalte, faehigkeit) ? lehrer(s, faehigkeit) : null;
    if (!wer) throw new Error('Keine Person beherrscht diese Fähigkeit.');
    // Gelernt wird höchstens bis eine Stufe unter der lehrenden Person.
    stufe = wer.faehigkeiten[faehigkeit!]! - 1;
  }
  s = tischeAuf(s, aktionskosten(s, a), 1);
  return mit(z, {
    ...s,
    zuletzt: { ...s.zuletzt, [a.id]: z.minute },
    ruhetag: a.art === 'ruhetag' ? heute(z.minute) + 1 : s.ruhetag,
    personen: s.personen.map((alt) => {
      if (alt.ausfallBis !== null) return alt;
      let p = merke(a.art === 'essen' ? satt(alt) : alt, 'aktion', a.moral);
      p = { ...p, energie: Math.max(0, p.energie - a.energie) };
      return a.art === 'lernen' ? lerne(p, faehigkeit!, a.wert, stufe) : p;
    }),
  });
}

export type Termin = { tag: number; art: 'fest' | 'ruhetag' | 'wochenbericht' | 'jahreszeit' | 'ernte'; wert: string | number };
/** Was sich absehen lässt, nach Tagen sortiert. `tag` zählt ab 0. */
export function termine(z: Zustand, inhalte: Inhalte): Termin[] {
  const s = z.siedlung;
  const jetzt = heute(z.minute);
  const { tageProJahreszeit, jahreszeiten } = inhalte.zeit;
  const { wocheTage } = inhalte.regeln.moral;
  const wechsel = (Math.floor(jetzt / tageProJahreszeit) + 1) * tageProJahreszeit;
  const ernte = naechsteErnte(s, inhalte, z.minute);
  const liste: Termin[] = [
    { tag: (Math.floor(jetzt / wocheTage) + 1) * wocheTage, art: 'wochenbericht', wert: '' },
    { tag: wechsel, art: 'jahreszeit', wert: jahreszeiten[(wechsel / tageProJahreszeit) % jahreszeiten.length]! },
  ];
  if (s.feier) liste.push({ tag: s.feier.tag, art: 'fest', wert: s.feier.anlass });
  if (s.ruhetag !== null && s.ruhetag > jetzt) liste.push({ tag: s.ruhetag, art: 'ruhetag', wert: '' });
  if (ernte) liste.push({ tag: jetzt + Math.ceil(ernte.tage), art: 'ernte', wert: ernte.menge });
  return liste.sort((a, b) => a.tag - b.tag);
}
