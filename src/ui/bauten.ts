import { dunkler, ellipse, heller, r, streu, type Licht, type Stift } from './zeichnen';

// Gebäude schräg von oben: Dach und Vorderseite sind sichtbar. Jeder Bauplatz ist 44 breit und 44 hoch, unten liegt das Namensschild.
// Dächer dürfen bis 11 Punkte über den Bauplatz hinausragen.
export const PLATZ = 44;

export type Bau = { art: string; stufe: number; imBau: boolean; wachstum: number | null };

type Haus = { x: number; y: number; b: number; dach: number; wand: number; dachfarbe: string; wandfarbe: string; blech?: boolean };

/** Haus schräg von oben: Dachfläche, Traufe, Vorderwand und Schatten nach rechts. y ist die Oberkante des Dachs. */
export function haus(c: Stift, h: Haus, schnee: number) {
  const { x, y, b, dach, wand, dachfarbe: d, wandfarbe: w } = h;
  const unten = y + dach + wand;
  for (let i = 0; i < 5; i++) r(c, 'rgba(0,0,0,.26)', x + b, y + dach + i, 5 - Math.floor(i / 2), wand - i + 1);
  r(c, 'rgba(0,0,0,.3)', x + 1, unten, b + 3, 2);
  // Vorderwand aus Brettern oder Steinen
  r(c, dunkler(w, 0.55), x + 1, y + dach, b - 2, wand);
  r(c, w, x + 2, y + dach, b - 4, wand - 1);
  if (h.blech) for (let j = 2; j < wand; j += 3) { r(c, dunkler(w, 0.18), x + 2, y + dach + j, b - 4, 1); for (let i = j % 2 ? 4 : 7; i < b - 4; i += 6) r(c, dunkler(w, 0.18), x + i, y + dach + j - 2, 1, 2); }
  else for (let i = 5; i < b - 2; i += 4) { r(c, dunkler(w, 0.2), x + i, y + dach, 1, wand - 1); r(c, heller(w, 0.12), x + i + 1, y + dach, 1, wand - 1); }
  r(c, dunkler(w, 0.5), x + 2, y + dach, b - 4, 2);
  // Dach: schmale Rückseite, First, große Vorderseite
  r(c, dunkler(d, 0.6), x - 1, y - 1, b + 2, dach + 2);
  r(c, heller(d, 0.16), x, y, b, 3);
  r(c, heller(d, 0.38), x, y + 3, b, 1);
  for (let j = 4; j < dach; j++) r(c, dunkler(d, 0.03 + (j / dach) * 0.2), x, y + j, b, 1);
  if (h.blech) for (let i = 2; i < b; i += 3) r(c, dunkler(d, 0.24), x + i, y, 1, dach);
  else for (let j = 5; j < dach; j += 3) { r(c, dunkler(d, 0.34), x, y + j, b, 1); for (let i = (j % 2) * 2 + 2; i < b; i += 5) r(c, dunkler(d, 0.34), x + i, y + j - 2, 1, 2); }
  r(c, heller(d, 0.2), x, y + dach - 1, b, 1);
  // Ein paar geflickte Stellen
  for (let k = 0; k < 2; k++) {
    const px = x + 3 + Math.floor(streu(k, b, 31) * (b - 9));
    const py = y + 5 + Math.floor(streu(b, k, 32) * Math.max(1, dach - 9));
    r(c, k ? '#8a8f86' : dunkler(d, 0.35), px, py, 4, 3); r(c, 'rgba(255,255,255,.2)', px, py, 4, 1);
  }
  if (schnee > 0.05) for (let i = -1; i <= b; i++) {
    const tief = Math.floor((dach * 0.45 + streu(Math.floor(i / 3), b, 63) * 5) * schnee);
    r(c, '#eef4f7', x + i, y - 1, 1, tief); r(c, '#c3d2dc', x + i, y - 1 + tief, 1, 1);
    if (streu(Math.floor(i / 2), dach, 64) < 0.8 * schnee) r(c, '#e3ecf1', x + i, y + dach - 1, 1, 1 + Math.round(streu(i, dach, 65)));
  }
}
export function tuer(c: Stift, x: number, y: number, b: number, h: number, farbe = '#5a3a24') {
  r(c, '#2a1f17', x - 1, y - 1, b + 2, h + 1); r(c, farbe, x, y, b, h); r(c, heller(farbe, 0.2), x, y, 1, h); r(c, dunkler(farbe, 0.3), x + Math.floor(b / 2), y, 1, h); r(c, '#dcbc4c', x + b - 2, y + Math.floor(h / 2)); r(c, '#a39a86', x - 1, y + h, b + 2, 1);
}
function kamin(c: Stift, x: number, y: number, h: number) {
  r(c, '#3a332d', x - 1, y - 1, 7, h + 1); r(c, '#8b6a55', x, y, 5, h); r(c, '#6a4d3d', x + 3, y, 2, h);
  for (let j = 2; j < h; j += 3) r(c, '#5a4033', x, y + j, 5, 1);
  r(c, '#a5866f', x - 1, y - 1, 7, 2); r(c, '#1f1a17', x + 1, y - 1, 3, 1);
}
export function kiste(c: Stift, x: number, y: number, g = 5) {
  r(c, 'rgba(0,0,0,.3)', x + 1, y + 2, g + 1, g); r(c, '#5a3c22', x, y - 2, g, g + 2); r(c, '#c29560', x, y - 2, g, 2); r(c, '#946a3c', x + 1, y + 1, g - 2, g - 2); r(c, '#6d4a2a', x + 1, y + 1 + Math.floor((g - 2) / 2), g - 2, 1);
}
export function fass(c: Stift, x: number, y: number, farbe = '#5b6f78') {
  r(c, 'rgba(0,0,0,.3)', x + 1, y + 4, 6, 3); r(c, dunkler(farbe, 0.45), x, y - 1, 5, 7); r(c, farbe, x + 1, y, 3, 6); r(c, heller(farbe, 0.3), x + 1, y, 1, 6); r(c, heller(farbe, 0.45), x + 1, y - 2, 3, 1); r(c, heller(farbe, 0.2), x, y - 1, 5, 1); r(c, dunkler(farbe, 0.4), x, y + 2, 5, 1);
}
/** Holzstapel mit sichtbaren Stirnseiten */
function stapel(c: Stift, x: number, y: number, b = 10, n = 3) {
  r(c, 'rgba(0,0,0,.3)', x + 1, y + 2, b + 1, n * 2);
  for (let i = 0; i < n; i++) { r(c, i === 0 ? '#b98a56' : '#93683c', x, y + i * 2, b, 2); r(c, '#5a3c22', x, y + i * 2 + 1, b, 1); for (let k = 1 + (i % 2); k < b; k += 3) r(c, '#e0bd88', x + k, y + i * 2); }
}
/** Fenster in der Vorderwand: nachts und bei Betrieb leuchten sie, siehe `maleGlut`. */
const LUKEN: Record<string, [number, number, number, number][]> = {
  hauptgebaeude: [[7, 19, 5, 5], [32, 19, 5, 5], [20, 9, 4, 4]],
  unterkunft: [[7, 10, 4, 3], [19, 10, 4, 3], [32, 10, 4, 3], [6, 25, 4, 3], [22, 25, 4, 3]],
  kueche: [[7, 20, 7, 5]],
  werkstatt: [[6, 18, 10, 5]],
};
const ALLGEMEINE_LUKEN: [number, number, number, number][] = [[9, 20, 5, 4], [30, 20, 5, 4]];
const luken = (art: string) => (art === 'feld' || art === 'brunnen' ? [] : LUKEN[art] ?? ALLGEMEINE_LUKEN);

const DACHFARBEN = ['#7d6a52', '#6b7059', '#8b5a43', '#5f6f7a', '#7a6a7a', '#8a7a4a'];

const BAUTEN: Record<string, (c: Stift, x: number, y: number, schnee: number) => void> = {
  hauptgebaeude(c, x, y, schnee) {
    r(c, '#3a332d', x + 35, y - 11, 1, 14);
    haus(c, { x: x + 3, y: y - 1, b: 38, dach: 17, wand: 15, dachfarbe: '#a84f37', wandfarbe: '#b39a74' }, schnee);
    // Giebel über dem Eingang
    for (let j = 0; j < 12; j++) { const w = Math.min(8, j + 1); r(c, '#5a2a1e', x + 22 - w - 1, y + 5 + j, w * 2 + 2, 1); r(c, '#c4ab84', x + 22 - w, y + 5 + j, w * 2, 1); if (j < 8) { r(c, schnee > 0.4 ? '#eef4f7' : '#c4634a', x + 22 - w - 1, y + 5 + j, 2, 1); r(c, schnee > 0.4 ? '#d5e0e7' : '#8f3f2c', x + 21 + w, y + 5 + j, 2, 1); } }
    tuer(c, x + 19, y + 22, 6, 9); r(c, '#a39a86', x + 16, y + 31, 12, 1); r(c, '#7c7568', x + 16, y + 32, 12, 1);
    fass(c, x + 37, y + 28, '#7f8f94'); kiste(c, x + 3, y + 29); kiste(c, x + 9, y + 30, 4);
  },
  unterkunft(c, x, y, schnee) {
    haus(c, { x: x + 3, y: y - 2, b: 38, dach: 11, wand: 7, dachfarbe: '#76835f', wandfarbe: '#9a8a6c', blech: true }, schnee);
    haus(c, { x: x + 2, y: y + 14, b: 28, dach: 10, wand: 9, dachfarbe: '#857b68', wandfarbe: '#a08d6d' }, schnee);
    tuer(c, x + 14, y + 26, 5, 6);
    // Wäscheleine
    r(c, '#4a3626', x + 33, y + 18, 1, 14); r(c, '#4a3626', x + 42, y + 18, 1, 14); r(c, '#d8d2c0', x + 33, y + 19, 10, 1);
    r(c, '#b65a45', x + 34, y + 20, 3, 5); r(c, '#dcd4bd', x + 38, y + 20, 2, 4); r(c, '#5d7f9c', x + 40, y + 20, 2, 6);
  },
  kueche(c, x, y, schnee) {
    haus(c, { x: x + 3, y: y + 1, b: 27, dach: 15, wand: 14, dachfarbe: '#bd7340', wandfarbe: '#c2a67c' }, schnee);
    kamin(c, x + 21, y - 6, 12);
    tuer(c, x + 19, y + 21, 6, 8, '#3f5f6b');
    // Vordach mit Tisch
    r(c, 'rgba(0,0,0,.26)', x + 31, y + 28, 13, 4); r(c, '#5a3c22', x + 31, y + 14, 1, 16); r(c, '#5a3c22', x + 41, y + 14, 1, 16);
    for (let i = 0; i < 12; i++) { r(c, i % 4 < 2 ? '#cf5a40' : '#e6dcc0', x + 30 + i, y + 9, 1, 6); r(c, i % 4 < 2 ? '#9c3f2c' : '#b8ae92', x + 30 + i, y + 14, 1, 2); }
    if (schnee > 0.4) r(c, '#eef4f7', x + 30, y + 8, 12, 3);
    r(c, '#b58a54', x + 32, y + 23, 9, 2); r(c, '#6d4a2a', x + 32, y + 25, 1, 4); r(c, '#6d4a2a', x + 40, y + 25, 1, 4); r(c, '#cf4a34', x + 34, y + 21, 2, 2); r(c, '#86b352', x + 37, y + 22, 3, 1);
    stapel(c, x + 3, y + 28, 11, 3);
  },
  brunnen(c, x, y, schnee) {
    // Steinring mit sichtbarer Vorderseite
    ellipse(c, 'rgba(0,0,0,.3)', x + 20, y + 26, 14, 7);
    ellipse(c, '#4d4f4a', x + 17, y + 25, 13, 7); ellipse(c, '#74766f', x + 17, y + 24, 12, 7); r(c, '#74766f', x + 5, y + 18, 25, 6); r(c, '#4d4f4a', x + 4, y + 18, 1, 7); r(c, '#4d4f4a', x + 30, y + 18, 1, 7);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) if (j < 2 || (i > 0 && i < 5)) { r(c, streu(i, j, 66) < 0.5 ? '#8f9088' : '#83857c', x + 6 + i * 4 + (j % 2), y + 21 + j * 3, 3, 2); }
    ellipse(c, '#a9aaa1', x + 17, y + 17, 13, 6); ellipse(c, '#5a5c56', x + 17, y + 17, 10, 4); ellipse(c, '#2f6488', x + 17, y + 18, 9, 3); r(c, '#5f9cc0', x + 11, y + 17, 5, 1);
    // Dach auf zwei Pfosten
    r(c, '#6d4a2a', x + 5, y + 4, 2, 15); r(c, '#6d4a2a', x + 27, y + 4, 2, 15); r(c, '#a87a48', x + 5, y + 4, 1, 15); r(c, '#a87a48', x + 27, y + 4, 1, 15);
    r(c, '#8a6238', x + 5, y + 9, 24, 2); r(c, '#d8d2c0', x + 14, y + 8, 6, 4);
    r(c, '#3c2a1c', x + 1, y - 4, 32, 10); for (let j = 0; j < 8; j++) r(c, j < 3 ? '#96724a' : j % 3 === 0 ? '#5e4329' : '#7d5b38', x + 2, y - 3 + j, 30, 1);
    if (schnee > 0.05) r(c, '#eef4f7', x + 1, y - 5, 32, 1 + Math.round(4 * schnee));
    // Filterfässer
    r(c, '#6f7a7c', x + 38, y + 4, 2, 24);
    for (const [i, f] of ['#4f7f9c', '#c2a878', '#4f7f9c'].entries()) fass(c, x + 36, y + 3 + i * 10, f);
  },
  werkstatt(c, x, y, schnee) {
    haus(c, { x: x + 3, y: y + 1, b: 34, dach: 13, wand: 16, dachfarbe: '#7c858d', wandfarbe: '#8d7a6c', blech: true }, schnee);
    // Zackendach
    for (const i of [0, 1, 2]) for (let j = 0; j < 6; j++) { r(c, '#4a5057', x + 5 + i * 11 + j, y + 1 - j, 10 - j, 1); r(c, schnee > 0.4 && j > 2 ? '#eef4f7' : '#a5b7be', x + 5 + i * 11 + j, y + 1 - j, 2, 1); }
    // Rolltor
    r(c, '#2c2f31', x + 19, y + 17, 15, 13); for (let j = 0; j < 12; j += 2) { r(c, '#71797d', x + 20, y + 18 + j, 13, 1); r(c, '#50575b', x + 20, y + 19 + j, 13, 1); }
    stapel(c, x + 4, y + 28, 12, 3);
    r(c, 'rgba(0,0,0,.3)', x + 37, y + 30, 7, 3); r(c, '#3a3f42', x + 37, y + 25, 6, 2); r(c, '#5b6266', x + 38, y + 27, 3, 4); r(c, '#a5502f', x + 39, y + 23, 3, 2);
  },
};

function feld(c: Stift, x: number, y: number, wachstum: number) {
  r(c, '#3c2a1a', x + 1, y + 1, 42, 34); r(c, '#5c4128', x + 2, y + 2, 40, 32);
  const reif = wachstum > 0.75;
  for (let reihe = 0; reihe < 6; reihe++) {
    const ry = y + 5 + reihe * 5;
    r(c, '#48311d', x + 3, ry + 1, 38, 2); r(c, '#6e5033', x + 3, ry - 1, 38, 1);
    if (wachstum <= 0.02) continue;
    for (let i = 0; i < 13; i++) {
      const px = x + 4 + i * 3;
      const da = wachstum > 0.15 || streu(px, ry, 41) < 0.6;
      if (!da) continue;
      const gruen = streu(px, ry, 42) < 0.5 ? '#6f9a3f' : '#8ab552';
      if (wachstum < 0.35) r(c, gruen, px, ry, 1, 1);
      else if (wachstum < 0.6) { r(c, gruen, px, ry - 1, 1, 2); r(c, gruen, px - 1, ry, 3, 1); }
      else { r(c, reif ? '#a5852f' : '#557a33', px - 1, ry - 1, 3, 3); r(c, reif ? '#e6c55c' : gruen, px, ry - 2, 1, 3); if (reif) r(c, '#f3dc8a', px, ry - 2); }
    }
  }
  // Zaunpfosten und Schuppen
  for (const [px, py] of [[0, 0], [43, 0], [0, 34], [43, 34], [21, 0], [0, 17], [43, 17]] as const) { r(c, '#8a6238', x + px, y + py, 1, 2); }
}

export function baustelle(c: Stift, x: number, y: number, neu: boolean) {
  if (neu) {
    r(c, '#5a4630', x + 3, y + 3, 38, 30); r(c, '#7d6242', x + 4, y + 4, 36, 28);
    for (let k = 0; k < 26; k++) r(c, k % 2 ? '#8f7350' : '#69502f', x + 4 + streu(k, x, 51) * 34, y + 4 + streu(k, y, 52) * 26, 2, 1);
    r(c, '#a39a86', x + 7, y + 7, 28, 1); r(c, '#a39a86', x + 7, y + 7, 1, 19); r(c, '#a39a86', x + 34, y + 7, 1, 12);
  }
  if (neu) { r(c, '#5e3324', x + 8, y + 17, 27, 13); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if (j > 0 || i < 3) r(c, streu(i, j, 53) < 0.5 ? '#a8593f' : '#96492f', x + 9 + i * 4 + (j % 2), y + 18 + j * 3, 3, 2); }
  // Gerüst
  for (const px of [3, 21, 39]) { r(c, 'rgba(0,0,0,.3)', x + px + 1, y + 2, 2, 32); r(c, '#b58a54', x + px, y + 1, 2, 32); }
  for (const py of [2, 16, 30]) { r(c, '#cfa468', x + 1, y + py, 42, 2); r(c, '#7a5230', x + 1, y + py + 1, 42, 1); }
  stapel(c, x + 8, y + 21, 10, 3); kiste(c, x + 27, y + 8);
}

/** Zeichnet ein Gebäude samt Baustelle. x und y sind die linke obere Ecke des Bauplatzes. */
export function male(c: Stift, bau: Bau, x: number, y: number, schnee = 0) {
  if (bau.stufe > 0) {
    if (bau.art === 'feld') {
      feld(c, x, y, bau.wachstum ?? 0);
      if (schnee > 0.05) for (let j = 0; j < 34; j++) for (let i = 1; i < 42; i++) if (streu(Math.floor((x + i) / 3), Math.floor((y + j) / 2), 61) * 0.75 + streu(x + i, y + j, 62) * 0.25 < 0.5 * schnee) r(c, '#e9f0f4', x + i, y + j);
    } else if (BAUTEN[bau.art]) BAUTEN[bau.art]!(c, x, y, schnee);
    else {
      const farbe = DACHFARBEN[[...bau.art].reduce((n, z) => n + z.charCodeAt(0), 0) % DACHFARBEN.length]!;
      haus(c, { x: x + 5, y: y + 1, b: 34, dach: 15, wand: 14, dachfarbe: farbe, wandfarbe: '#a8926e' }, schnee);
      tuer(c, x + 19, y + 21, 6, 8); kiste(c, x + 5, y + 29); fass(c, x + 37, y + 26);
    }
    for (const [lx, ly, b, h] of luken(bau.art)) { r(c, '#2a2622', x + lx - 1, y + ly - 1, b + 2, h + 2); r(c, '#6d8c98', x + lx, y + ly, b, h); r(c, '#b5d0d8', x + lx, y + ly, Math.ceil(b / 3), Math.ceil(h / 2)); r(c, '#d6c7a4', x + lx - 1, y + ly + h, b + 2, 1); }
    if (bau.stufe > 1) { kiste(c, x + 37, y + 31, 6); r(c, '#dcbc4c', x + 3, y + 30, 2, 3); r(c, '#fff3b0', x + 3, y + 30); }
  }
  if (bau.imBau) baustelle(c, x, y, bau.stufe === 0);
}

/** Freier Bauplatz: geharkter Boden mit Pflöcken und Schnur */
export function maleFrei(c: Stift, x: number, y: number) {
  r(c, 'rgba(30,22,12,.16)', x + 2, y + 2, 40, 34);
  for (let i = 4; i < 40; i += 4) { r(c, 'rgba(236,226,196,.55)', x + i, y + 2, 2, 1); r(c, 'rgba(236,226,196,.55)', x + i, y + 35, 2, 1); }
  for (let j = 4; j < 34; j += 4) { r(c, 'rgba(236,226,196,.55)', x + 2, y + j, 1, 2); r(c, 'rgba(236,226,196,.55)', x + 41, y + j, 1, 2); }
  for (const [px, py] of [[1, 1], [40, 1], [1, 34], [40, 34]] as const) { r(c, '#4a3626', x + px, y + py, 3, 3); r(c, '#b58a54', x + px, y + py, 2, 2); }
}

/** Bewegtes, das zeigt, dass hier gearbeitet wird: Rauch, Funken, Wasser, Hammerschläge. */
export function maleBetrieb(c: Stift, bau: Bau, x: number, y: number, zeit: number) {
  if (bau.imBau) {
    for (let k = 0; k < 3; k++) {
      const t = (zeit * 1.6 + k * 0.33) % 1;
      if (t < 0.35) { const px = x + 10 + streu(Math.floor(zeit * 1.6 + k * 0.33), k, 71) * 24; const py = y + 8 + streu(k, Math.floor(zeit * 1.6 + k * 0.33), 72) * 18; r(c, '#ffe9a8', px, py, 2, 2); r(c, '#e6d9ae', px - 2, py - 1); r(c, '#e6d9ae', px + 3, py + 2); }
    }
    if (bau.stufe === 0) return;
  }
  if (bau.art === 'brunnen') {
    // Der Eimer geht auf und ab.
    const tief = Math.round((Math.sin(zeit * 1.8) + 1) * 3);
    r(c, '#d8d2c0', x + 17, y + 11, 1, tief + 1); r(c, '#5a3c22', x + 15, y + 11 + tief, 5, 4); r(c, '#a87a48', x + 15, y + 11 + tief, 5, 1);
    if (tief > 3) { r(c, '#c9ecf6', x + 12, y + 18, 2, 1); r(c, '#c9ecf6', x + 21, y + 19, 2, 1); }
    r(c, '#8fd0e8', x + 38, y + 9 + (Math.floor(zeit * 5) % 3)); r(c, '#8fd0e8', x + 38, y + 19 + (Math.floor(zeit * 5 + 2) % 3));
  } else if (bau.art === 'werkstatt') {
    // Das Tor steht offen, drinnen sprühen Funken.
    r(c, '#1d1a18', x + 20, y + 21, 13, 9); r(c, '#4a3020', x + 21, y + 26, 5, 3);
    rauch(c, x + 31, y - 3, zeit, 'rgba(120,120,118,');
    if (Math.floor(zeit * 4) % 3 !== 0) for (let k = 0; k < 6; k++) r(c, k % 2 ? '#fff0b0' : '#f0a44c', x + 23 + streu(k, Math.floor(zeit * 9), 73) * 9, y + 22 + streu(Math.floor(zeit * 9), k, 74) * 7);
  } else if (bau.art !== 'feld') rauch(c, x + (bau.art === 'kueche' ? 23 : 28), y + (bau.art === 'kueche' ? -7 : 0), zeit, 'rgba(226,222,210,');
}
function rauch(c: Stift, x: number, y: number, zeit: number, farbe: string) {
  for (let k = 0; k < 5; k++) {
    const t = (zeit * 0.45 + k / 5) % 1;
    const g = 2 + Math.floor(t * 4);
    r(c, `${farbe}${(0.75 * (1 - t)).toFixed(2)})`, x + t * 12 + Math.sin(zeit + k * 2) * 1.5 - g / 2, y - t * 20, g, g);
  }
}

/** Leuchtende Fenster, liegen über dem Nachtschatten */
export function maleGlut(c: Stift, bau: Bau, x: number, y: number) {
  for (const [lx, ly, b, h] of luken(bau.art)) { r(c, '#f6bd62', x + lx, y + ly, b, h); r(c, '#ffe6a6', x + lx, y + ly, Math.ceil(b / 2), 1); }
}
export const lichtVon = (bau: Bau, x: number, y: number): Licht => ({ x: x + 21, y: y + (bau.art === 'feld' ? 18 : 28), radius: 25, farbe: '#ffb45e' });
