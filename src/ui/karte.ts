import type { Gelaende } from '../content/schema';
import { male, maleBetrieb, maleFrei, maleGlut, lichtVon, PLATZ, type Bau } from './bauten';
import type { Stimmung } from './stimmung';
import { mische } from './stimmung';
import { dunkler, ellipse, flecken, heller, r, streu, teilchen, type Licht, type Stift } from './zeichnen';
import type { Wegenetz } from './wege';

/** Breite des Lageplans in Bildpunkten */
export const GELAENDE_BREITE = 160;
export type Figur = { id: string; x: number; y: number; haar: string; haut: string; kleid: string; schritt: number; arbeitet: boolean; /** Geht nach oben, man sieht den Rücken */ weg: boolean };
export type Platzbild = Bau & { laeuft: boolean };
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

function weg(c: Stift, st: Stimmung, x: number, y: number, b: number, h: number) {
  const erde = mische('#94794f', st.tag.boden, 0.2);
  r(c, dunkler(erde, 0.25), x - 1, y - 1, b + 2, h + 2);
  r(c, erde, x, y, b, h);
  for (let k = 0; k < (b * h) / 9; k++) r(c, streu(k, x + y, 11) < 0.5 ? heller(erde, 0.14) : dunkler(erde, 0.16), x + streu(k, x, 12) * (b - 1), y + streu(k, y, 13) * (h - 1), 1 + (k % 2), 1);
}

function strasse(c: Stift, y: number, b: number) {
  r(c, '#2f302e', 0, y - 1, b, 24); r(c, '#4d4e4b', 0, y, b, 22);
  for (let k = 0; k < b * 1.4; k++) r(c, k % 2 ? '#5a5b57' : '#42433f', streu(k, 1, 21) * b, y + streu(k, 2, 22) * 21, 2, 1);
  for (let x = 4; x < b; x += 18) if (streu(x, 1, 23) > 0.25) r(c, '#b9b08a', x, y + 10, 9, 2);
  for (let k = 0; k < 5; k++) { let x = streu(k, 3, 24) * b; for (let j = 0; j < 22; j++) { r(c, '#2b2c2a', x, y + j); x += streu(k, j, 25) * 3 - 1.5; } }
}
function wrack(c: Stift, x: number, y: number, farbe: string) {
  r(c, 'rgba(0,0,0,.35)', x + 1, y + 9, 30, 6);
  r(c, dunkler(farbe, 0.55), x, y + 3, 28, 10); r(c, farbe, x + 1, y + 3, 26, 4); r(c, dunkler(farbe, 0.25), x + 1, y + 7, 26, 5); r(c, heller(farbe, 0.25), x + 1, y + 3, 26, 1);
  r(c, dunkler(farbe, 0.55), x + 6, y - 4, 16, 9); r(c, heller(farbe, 0.08), x + 7, y - 3, 14, 3); r(c, '#262c2e', x + 7, y + 1, 6, 4); r(c, '#262c2e', x + 15, y + 1, 6, 4); r(c, '#5c6c72', x + 8, y + 1, 2, 2);
  for (const rx of [4, 20]) { r(c, '#161514', x + rx, y + 10, 5, 5); r(c, '#5a5b57', x + rx + 2, y + 12, 1, 1); }
  r(c, '#7a4a2c', x + 14, y + 7, 5, 3); r(c, '#7a4a2c', x + 2, y + 4, 3, 2); r(c, '#e6d9ae', x + 26, y + 7, 2, 2);
}
function ruine(c: Stift, x: number, y: number, b: number, h: number) {
  r(c, 'rgba(0,0,0,.25)', x + 3, y + 3, b + 2, h); r(c, '#6f6e66', x, y, b, h);
  for (let j = 0; j < h; j += 4) for (let i = 0; i < b; i += 4) r(c, streu(x + i, y + j, 26) < 0.5 ? '#7d7c73' : '#64635b', x + i, y + j, 4, 4);
  /** Mauerstück mit gebrochener Oberkante. my ist der Fuß. */
  const mauer = (mx: number, my: number, mb: number, hoch: number, farbe: string) => {
    for (let i = 0; i < mb; i += 2) { const m = Math.max(1, Math.round(hoch * (0.45 + streu(Math.floor((mx + i) / 4), my, 27) * 0.75))); r(c, farbe, mx + i, my - m, 2, m); r(c, '#bab6a8', mx + i, my - m, 2, 1); r(c, '#4a4740', mx + i, my - 1, 2, 1); }
  };
  mauer(x, y + 2, b, 15, '#908c80');
  for (let i = 5; i < b - 6; i += 10) { r(c, '#35332e', x + i, y - 7, 5, 5); r(c, '#5a574e', x + i + 2, y - 7, 1, 5); }
  for (let j = 4; j < h; j += 3) { const m = 3 + Math.floor(streu(x, y + j, 30) * 6); r(c, '#7b776b', x, y + j - m, 3, m + 2); r(c, '#bab6a8', x, y + j - m, 3, 1); r(c, '#69665c', x + b - 3, y + j - m + 1, 3, m + 1); r(c, '#a5a296', x + b - 3, y + j - m + 1, 3, 1); }
  for (let k = 0; k < 9; k++) { const sx = x + 5 + streu(k, x, 28) * (b - 13); const sy = y + 5 + streu(k, y, 29) * (h - 11); r(c, 'rgba(0,0,0,.3)', sx + 1, sy + 2, 4, 1); r(c, k % 3 ? '#8d8a7e' : '#8b4a32', sx, sy, 4, 2); r(c, k % 3 ? '#b4b0a2' : '#b0694c', sx, sy, 3, 1); }
  mauer(x, y + h, Math.floor(b * 0.35), 6, '#908c80'); mauer(x + Math.floor(b * 0.62), y + h, Math.ceil(b * 0.38), 7, '#908c80');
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
function zaun(c: Stift, x: number, y: number, b: number, h: number, tore: number[], schnee: number) {
  const pfosten = (px: number, py: number) => { r(c, 'rgba(0,0,0,.3)', px + 1, py + 1, 4, 2); r(c, '#4a3626', px, py - 7, 3, 9); r(c, '#a87a48', px, py - 7, 1, 8); r(c, schnee > 0.4 ? '#eef4f7' : '#cfa468', px, py - 8, 3, 1); };
  const offen = (px: number) => tore.some((t) => Math.abs(px - t) < 8);
  const latten = (py: number, tor: boolean) => { for (let i = 0; i < b; i++) if (!(tor && offen(x + i))) { r(c, i % 13 > 9 ? '#6d4a2a' : '#8a6238', x + i, py - 5, 1, 2); r(c, '#5a3c22', x + i, py - 1, 1, 1); if (i % 5 === 0) r(c, '#8a6238', x + i, py - 6, 1, 7); } };
  latten(y, false);
  for (let i = 0; i <= b; i += 13) pfosten(x + i, y);
  for (let j = 6; j < h; j++) for (const px of [x + 1, x + b + 1]) r(c, j % 4 ? '#6d4a2a' : '#4a3626', px, y + j - 4);
  for (let j = 13; j < h; j += 13) { pfosten(x, y + j); pfosten(x + b, y + j); }
  latten(y + h, true);
  for (let i = 0; i <= b; i += 13) if (!offen(x + i)) pfosten(x + i, y + h);
  for (const t of tore) { pfosten(t - 9, y + h); pfosten(t + 7, y + h); }
}
function feuerstelle(c: Stift, x: number, y: number) {
  ellipse(c, '#7a6340', x, y, 18, 13);
  for (let k = 0; k < 40; k++) r(c, k % 2 ? '#8f7650' : '#665033', x + (streu(k, 1, 35) - 0.5) * 28, y + (streu(k, 2, 36) - 0.5) * 20, 2, 1);
  // Bänke aus Stämmen
  for (const [bx, by, b] of [[-17, -2, 8], [10, -2, 8], [-6, -12, 13]] as const) { r(c, 'rgba(0,0,0,.3)', x + bx + 1, y + by + 4, b, 2); r(c, '#a87a48', x + bx, y + by, b, 2); r(c, '#6d4a2a', x + bx, y + by + 2, b, 3); r(c, '#e0bd88', x + bx, y + by + 1, 1, 3); }
  ellipse(c, '#4a4740', x, y + 1, 6, 4); ellipse(c, '#a5a296', x, y, 6, 4); ellipse(c, '#241c16', x, y, 4, 2);
}

/** Alles, was sich nicht bewegt. Wird nur neu gezeichnet, wenn sich Jahreszeit oder Gebäude ändern. */
export function maleGelaende(c: Stift, g: Gelaende, netz: Wegenetz, plaetze: (Bau | null)[], st: Stimmung, l: Lage) {
  const { b, h, ox, oy, hoehe } = l;
  wiese(c, st, b, h);
  const strasseY = oy + hoehe + 16;
  const mitStrasse = strasseY < h;
  if (mitStrasse) strasse(c, strasseY, b);
  // Hof: festgetretener Boden
  const hof = mische(mische('#8a7a55', st.tag.boden, 0.5), '#3a2f1e', 0.08);
  for (let y = 0; y < hoehe - 4; y += 2) for (let x = 0; x < GELAENDE_BREITE - 4; x += 2) {
    const n = flecken(x, y, 11, 4) * 0.75 + streu(x, y, 5) * 0.25;
    if (n > 0.38) r(c, n > 0.62 ? heller(hof, 0.05) : hof, ox + 2 + x, oy + 2 + y, 2, 2);
  }

  if (st.schnee > 0.05) {
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      const n = flecken(x, y, 9, 6) * 0.65 + streu(x, y, 7) * 0.35;
      const grenze = mitStrasse && y >= strasseY && y < strasseY + 22 ? 0.34 : 0.72;
      if (n < st.schnee * grenze) r(c, n < 0.4 ? '#e6edf1' : '#d2dee5', x, y);
    }
  }

  // Wege sind geräumt, nur am Rand bleibt etwas liegen.
  netz.nachbarn.forEach((liste, a) => liste.forEach((n) => {
    if (n < a) return;
    const p = netz.punkte[a]!;
    const q = netz.punkte[n]!;
    weg(c, st, ox + Math.min(p.x, q.x) - 2, oy + Math.min(p.y, q.y) - 2, Math.abs(p.x - q.x) + 5, Math.abs(p.y - q.y) + 5);
  }));
  // Zufahrt vom Tor zur Straße
  for (const x of g.hauptwege) weg(c, st, ox + x - 2, oy + hoehe - 14, 5, (mitStrasse ? strasseY : h) - oy - hoehe + 14);
  feuerstelle(c, ox + g.feuerstelle[0], oy + g.feuerstelle[1]);
  if (st.schnee > 0.05) for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (streu(Math.floor(x / 2), y, 8) < st.schnee * 0.16) r(c, '#dbe5ea', x, y);

  if (mitStrasse) { wrack(c, ox + 104, strasseY + 5, '#8b5a43'); if (strasseY + 60 < h) { ruine(c, ox - 6, strasseY + 34, 46, 34); ruine(c, ox + 100, strasseY + 40, 54, 30); } }
  if (oy > 44) { ruine(c, ox + 14, oy - 42, 40, 28); ruine(c, ox + 96, oy - 46, 34, 32); }
  zaun(c, ox + 1, oy + 1, GELAENDE_BREITE - 5, hoehe - 3, g.hauptwege.map((x) => ox + x), st.schnee);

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
    const aufStrasse = mitStrasse && by > strasseY - 1 && by < strasseY + 48;
    if (!imHof && !aufStrasse && streu(x, y, 14) < 0.5) baum(c, st, bx, by, 6 + streu(x, y, 13) * 4);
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
export function maleLeben(c: Stift, g: Gelaende, plaetze: (Platzbild | null)[], figuren: Figur[], st: Stimmung, l: Lage, zeit: number) {
  const { ox, oy } = l;
  const ecke = (i: number) => [ox + g.plaetze[i]![0] - PLATZ / 2, oy + g.plaetze[i]![1] - PLATZ / 2] as const;
  for (const f of [...figuren].sort((a, b) => a.y - b.y)) maleFigur(c, f, ox, oy, zeit);
  plaetze.forEach((p, i) => { if (p?.laeuft) maleBetrieb(c, p, ...ecke(i), zeit); });

  const [fx, fy] = [ox + g.feuerstelle[0], oy + g.feuerstelle[1]];
  const dunkel = 1 - st.helligkeit;
  // Fahne am Hauptgebäude
  const haupt = plaetze.findIndex((p) => p?.art === 'hauptgebaeude' && p.stufe > 0);
  if (haupt >= 0) { const [x, y] = ecke(haupt); for (let i = 0; i < 9; i++) r(c, i % 4 === 3 ? '#a8432e' : '#cf5a40', x + 36 + i, y - 11 + Math.round(Math.sin(zeit * 4 - i * 0.7)), 1, 5); }

  if (dunkel > 0.02) {
    const lichter: Licht[] = [{ x: fx, y: fy, radius: 34 + Math.floor(zeit * 6) % 3, farbe: '#ff9a45' }];
    plaetze.forEach((p, i) => { if (p && p.stufe > 0 && leuchtet(p)) lichter.push(lichtVon(p, ...ecke(i))); });
    nacht(c, l, st, dunkel, lichter);
    plaetze.forEach((p, i) => { if (p && p.stufe > 0 && leuchtet(p) && dunkel > 0.35) maleGlut(c, p, ...ecke(i)); });
  }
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
