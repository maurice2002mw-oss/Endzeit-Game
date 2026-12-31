import type { Gelaende, Zierort } from '../content/schema';
import { male, maleBetrieb, maleFrei, maleGlut, lichtVon, PLATZ, type Bau } from './bauten';
import type { Stimmung } from './stimmung';
import { mische } from './stimmung';
import { dunkler, ellipse, flecken, heller, r, streu, teilchen, type Licht, type Stift } from './zeichnen';
import type { Wegenetz } from './wege';
import { feuerstelle, lampe, LAMPEN, lichterkette, maleZier, stufeVon, strasse, weg, zaun, zierlicht, type Zierbild } from './zierbilder';

/** Breite des Lageplans in Bildpunkten */
export const GELAENDE_BREITE = 160;
export type Figur = { id: string; x: number; y: number; haar: string; haut: string; kleid: string; schritt: number; arbeitet: boolean; /** Geht nach oben, man sieht den Rücken */ weg: boolean };
export type Platzbild = Bau & { laeuft: boolean };
/** Streifen über dem Zaun für Ruinen, darunter für Zierde und Straße */
const OBEN = 50;
const UNTEN = 62;
const STRASSE = 36;
export const gesamthoehe = (hoehe: number) => OBEN + hoehe + UNTEN;
export type Zierstelle = Zierbild & { ort: Zierort };
export const lageplan = (b: number, h: number, hoehe: number): Lage =>
  ({ b, h, hoehe, ox: Math.floor((b - GELAENDE_BREITE) / 2), oy: OBEN + Math.max(0, Math.floor((h - gesamthoehe(hoehe)) / 2)) });
/** Linke obere Ecke im Hof gemessen, also ohne den Versatz auf dem Bildschirm */
export const zierecke = ({ lage, ort: [x, y] }: Zierort, hoehe: number) => ({ x, y: lage === 'oben' ? y - OBEN : lage === 'unten' ? hoehe + y : y });
export type Lage = { b: number; h: number; ox: number; oy: number; hoehe: number };

/** Höhe des eingezäunten Teils für so viele Bauplätze */
export const gelaendeHoehe = (g: Gelaende, plaetze: number) => Math.max(...g.plaetze.slice(0, plaetze).map(([, y]) => y)) + 36;

function wiese(c: Stift, st: Stimmung, b: number, h: number) {
  const gras = mische(st.tag.boden, '#6f7a42', 0.25);
  r(c, gras, 0, 0, b, h);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < b; x += 2) {
    const n = flecken(x, y, 14, 1) * 0.7 + streu(x, y, 2) * 0.3;
    if (n > 0.6) r(c, heller(gras, 0.07), x, y, 2, 2);
    else if (n < 0.36) r(c, dunkler(gras, 0.14), x, y, 2, 2);
    const s = streu(x, y, 3);
    if (s > 0.965) { r(c, heller(gras, 0.22), x, y - 1, 1, 2); r(c, dunkler(gras, 0.25), x + 1, y + 1); }
    else if (s < 0.006) { r(c, '#8f9088', x, y, 3, 2); r(c, '#b9bab1', x, y, 2, 1); }
  }
}


/** Baum schräg von oben. x und y sind der Fuß des Stamms, die Krone reicht rund 2,5 g nach oben. */
function baum(c: Stift, st: Stimmung, x: number, y: number, g: number) {
  const my = y - 5 - g;
  ellipse(c, 'rgba(0,0,0,.28)', x + 4, y + 1, g, 3);
  r(c, '#3a291c', x - 1, y - 9, 4, 11); r(c, '#6a4c32', x, y - 9, 1, 10);
  for (const [dx, dy] of [[-1, -1], [1, -1], [0.3, -1.3], [-0.5, -1.2], [1.2, -0.4]] as const) for (let i = 0; i < g * 0.75; i++) r(c, '#4a3524', x + 1 + dx * i * 0.8, y - 8 + dy * i, i < 3 ? 2 : 1, 1);
  const laub = st.tag.laub;
  for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i++) {
    const d = Math.sqrt(i * i + j * j * 1.15) + streu(x + i, y + j, 16) * 2.2;
    if (d > g) continue;
    // Oben links trifft das Licht, unten liegt die Krone im Schatten.
    const hell = (-i * 0.5 - j) / g + (streu(Math.floor((x + i) / 2), Math.floor((y + j) / 2), 18) - 0.5) * 0.7;
    if (streu(x + i, y + j, 17) < st.belaubt * 1.25) r(c, hell > 0.6 ? heller(laub, 0.22) : hell > 0 ? laub : hell > -0.6 ? dunkler(laub, 0.18) : dunkler(laub, 0.42), x + 1 + i, my + j);
    if (st.schnee > 0.3 && j < 0 && streu(x + i, y + j, 19) < st.schnee * 0.6) r(c, '#e9f0f4', x + 1 + i, my + j);
  }
}

/** Alles, was sich nicht bewegt. Wird nur neu gezeichnet, wenn sich Jahreszeit oder Gebäude ändern. */
export function maleGelaende(c: Stift, g: Gelaende, netz: Wegenetz, plaetze: (Bau | null)[], zier: Zierstelle[], st: Stimmung, l: Lage) {
  const { b, h, ox, oy, hoehe } = l;
  wiese(c, st, b, h);
  const strasseY = oy + hoehe + STRASSE;
  const stufe = (art: string) => stufeVon(zier, art);
  strasse(c, 0, strasseY, b, stufe('strasse'), ox + 104);
  // Hof: festgetretener Boden
  const hof = mische(mische('#8a7a55', st.tag.boden, 0.5), '#3a2f1e', 0.08);
  for (let y = 0; y < hoehe - 4; y += 2) for (let x = 0; x < GELAENDE_BREITE - 4; x += 2) {
    const n = flecken(x, y, 11, 4) * 0.75 + streu(x, y, 5) * 0.25;
    if (n > 0.38) r(c, n > 0.62 ? heller(hof, 0.05) : hof, ox + 2 + x, oy + 2 + y, 2, 2);
  }

  if (st.schnee > 0.05) {
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      const n = flecken(x, y, 9, 6) * 0.65 + streu(x, y, 7) * 0.35;
      const grenze = y >= strasseY && y < strasseY + 22 ? 0.34 : 0.72;
      if (n < st.schnee * grenze) r(c, n < 0.4 ? '#e6edf1' : '#d2dee5', x, y);
    }
  }

  // Wege sind geräumt, nur am Rand bleibt etwas liegen.
  netz.nachbarn.forEach((liste, a) => liste.forEach((n) => {
    if (n < a) return;
    const p = netz.punkte[a]!;
    const q = netz.punkte[n]!;
    weg(c, st.tag.boden, stufe('wege'), ox + Math.min(p.x, q.x) - 2, oy + Math.min(p.y, q.y) - 2, Math.abs(p.x - q.x) + 5, Math.abs(p.y - q.y) + 5);
  }));
  // Zufahrt vom Tor zur Straße
  for (const x of g.hauptwege) weg(c, st.tag.boden, stufe('wege'), ox + x - 2, oy + hoehe - 14, 5, STRASSE + 14);
  feuerstelle(c, ox + g.feuerstelle[0], oy + g.feuerstelle[1], stufe('feuerstelle'), st.schnee);
  if (st.schnee > 0.05) for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (streu(Math.floor(x / 2), y, 8) < st.schnee * 0.16) r(c, '#dbe5ea', x, y);

  zaun(c, ox + 1, oy + 1, GELAENDE_BREITE - 5, hoehe - 3, g.hauptwege.map((x) => ox + x), st.schnee, stufe('zaun'));

  for (const z of zier) {
    const e = zierecke(z.ort, hoehe);
    maleZier(c, z, ox + e.x, oy + e.y, st.schnee, st);
  }
  if (stufe('strasse') >= 4) for (const x of LAMPEN) lampe(c, ox + x, strasseY);

  plaetze.forEach((p, i) => {
    const [px, py] = g.plaetze[i]!;
    const x = ox + px - PLATZ / 2;
    const y = oy + py - PLATZ / 2;
    if (p) male(c, p, x, y, st.schnee);
    else maleFrei(c, x, y);
  });

  // Bäume rundherum, nie auf Hof oder Straße
  for (let y = 6; y < h; y += 15) for (let x = 6; x < b; x += 14) {
    const bx = x + streu(x, y, 9) * 9;
    const by = y + streu(x, y, 10) * 8;
    const imHof = bx > ox - 9 && bx < ox + GELAENDE_BREITE + 8 && by > oy - 1 && by < oy + hoehe + 28;
    const aufZier = bx > ox - 4 && bx < ox + GELAENDE_BREITE + 4 && by > oy - OBEN - 2 && by < strasseY;
    const aufStrasse = by > strasseY - 1 && by < strasseY + 42;
    if (!imHof && !aufZier && !aufStrasse && streu(x, y, 14) < 0.5) baum(c, st, bx, by, 6 + streu(x, y, 13) * 4);
  }
}

function maleFigur(c: Stift, f: Figur, ox: number, oy: number, zeit: number) {
  const x = Math.round(ox + f.x);
  const y = Math.round(oy + f.y) + 3; // Fußpunkt
  const schritt = f.schritt > 0 ? Math.floor(f.schritt * 6) % 2 : 2;
  ellipse(c, 'rgba(0,0,0,.35)', x + 1, y, 4, 1);
  r(c, '#2a241d', x - 1, y - 2, 2, schritt === 0 ? 1 : 2); r(c, '#2a241d', x + 2, y - 2, 1, schritt === 1 ? 1 : 2);
  r(c, dunkler(f.kleid, 0.45), x - 2, y - 7, 6, 5); r(c, f.kleid, x - 1, y - 7, 4, 4); r(c, heller(f.kleid, 0.2), x - 1, y - 7, 2, 1);
  const arm = f.arbeitet && Math.floor(zeit * 4) % 2 === 0;
  r(c, f.haut, x - 2, y - 4); r(c, f.haut, x + 3, y - (arm ? 6 : 4));
  if (f.arbeitet) { r(c, '#8a6238', x + 4, y - (arm ? 10 : 5), 1, 5); r(c, '#c9ccca', x + 3, y - (arm ? 11 : 1), 3, 1); }
  r(c, dunkler(f.haar, 0.35), x - 2, y - 11, 6, 4); r(c, f.haar, x - 1, y - 12, 4, 5); r(c, heller(f.haar, 0.2), x - 1, y - 12, 2, 1);
  if (!f.weg) { r(c, f.haut, x - 1, y - 9, 4, 2); r(c, '#1d1a17', x - 1, y - 9); r(c, '#1d1a17', x + 2, y - 9); }
}

let lichtblatt: HTMLCanvasElement | null = null;

/** Alles Bewegte über dem fertigen Gelände, danach Nacht, Lichter und Wetter. */
export function maleLeben(c: Stift, g: Gelaende, plaetze: (Platzbild | null)[], zier: (Zierstelle & { laeuft: boolean })[], figuren: Figur[], st: Stimmung, l: Lage, zeit: number) {
  const { ox, oy, hoehe } = l;
  const strasseY = oy + hoehe + STRASSE;
  const ecke = (i: number) => [ox + g.plaetze[i]![0] - PLATZ / 2, oy + g.plaetze[i]![1] - PLATZ / 2] as const;
  for (const f of [...figuren].sort((a, b) => a.y - b.y)) maleFigur(c, f, ox, oy, zeit);
  plaetze.forEach((p, i) => { if (p?.laeuft) maleBetrieb(c, p, ...ecke(i), zeit); });

  for (const z of zier) if (z.laeuft) { const e = zierecke(z.ort, hoehe); maleBetrieb(c, { art: 'zier', stufe: 0, imBau: true, wachstum: null }, ox + e.x + z.ort.ort[2] / 2 - 22, oy + e.y + z.ort.ort[3] / 2 - 18, zeit); }

  const [fx, fy] = [ox + g.feuerstelle[0], oy + g.feuerstelle[1]];
  const dunkel = 1 - st.helligkeit;
  // Fahne am Hauptgebäude
  const haupt = plaetze.findIndex((p) => p?.art === 'hauptgebaeude' && p.stufe > 0);
  if (haupt >= 0) { const [x, y] = ecke(haupt); for (let i = 0; i < 9; i++) r(c, i % 4 === 3 ? '#a8432e' : '#cf5a40', x + 36 + i, y - 11 + Math.round(Math.sin(zeit * 4 - i * 0.7)), 1, 5); }

  if (dunkel > 0.02) {
    const lichter: Licht[] = [{ x: fx, y: fy, radius: 34 + Math.floor(zeit * 6) % 3, farbe: '#ff9a45' }];
    plaetze.forEach((p, i) => { if (p && p.stufe > 0 && leuchtet(p)) lichter.push(lichtVon(p, ...ecke(i))); });
    const laternen = stufeVon(zier, 'strasse') >= 4;
    if (laternen) for (const x of LAMPEN) lichter.push({ x: ox + x, y: strasseY + 2, radius: 20, farbe: '#ffc46e' });
    for (const z of zier) { const e = zierecke(z.ort, hoehe); const n = zierlicht(z, ox + e.x, oy + e.y); if (n) lichter.push(n); }
    nacht(c, l, st, dunkel, lichter);
    if (laternen && dunkel > 0.35) for (const x of LAMPEN) r(c, '#ffe6a6', ox + x - 1, strasseY - 13, 3, 3);
    plaetze.forEach((p, i) => { if (p && p.stufe > 0 && leuchtet(p) && dunkel > 0.35) maleGlut(c, p, ...ecke(i)); });
  }
  if (stufeVon(zier, 'feuerstelle') >= 3) lichterkette(c, fx, fy, dunkel > 0.35, zeit);
  const f = Math.floor(zeit * 7);
  r(c, '#5a3c22', fx - 4, fy, 9, 2);
  for (let i = 0; i < 5; i++) { const hoch = 4 + Math.floor(streu(i, f, 37) * 5) - Math.abs(i - 2) * 2; if (hoch > 0) { r(c, '#e8622e', fx - 2 + i, fy + 1 - hoch, 1, hoch); r(c, '#f6bd4c', fx - 2 + i, fy + 1 - Math.floor(hoch / 2), 1, Math.floor(hoch / 2)); } }
  r(c, '#ffe6a6', fx, fy - 1, 1, 2);
  teilchen(c, st.teilchen, st.tag.laub, l.b, l.h, zeit);
}
const leuchtet = (p: Platzbild) => p.laeuft || p.art === 'hauptgebaeude' || p.art === 'unterkunft';

function nacht(c: Stift, l: Lage, st: Stimmung, dunkel: number, lichter: Licht[]) {
  lichtblatt ??= document.createElement('canvas');
  if (lichtblatt.width !== l.b || lichtblatt.height !== l.h) { lichtblatt.width = l.b; lichtblatt.height = l.h; }
  const n = lichtblatt.getContext('2d')!;
  const daemmerung = 4 * st.helligkeit * dunkel;
  n.globalCompositeOperation = 'source-over';
  r(n, mische(mische('#ffffff', '#465892', dunkel), '#ffa066', daemmerung * 0.4), 0, 0, l.b, l.h);
  n.globalCompositeOperation = 'lighter';
  n.globalAlpha = 0.11 * dunkel;
  for (const x of lichter) for (const teil of [1, 0.88, 0.76, 0.64, 0.52, 0.4, 0.28]) ellipse(n, x.farbe, x.x, x.y, x.radius * teil, x.radius * teil * 0.8);
  n.globalAlpha = 1;
  c.globalCompositeOperation = 'multiply';
  c.drawImage(lichtblatt, 0, 0);
  c.globalCompositeOperation = 'source-over';
}
