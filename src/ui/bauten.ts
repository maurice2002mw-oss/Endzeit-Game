import { dunkler, heller, r, scheibe, streu, type Licht, type Stift } from './zeichnen';

// Gebäude senkrecht von oben. Jeder Bauplatz ist 44 breit und 44 hoch, unten liegt das Namensschild.
export const PLATZ = 44;

export type Bau = { art: string; stufe: number; imBau: boolean; wachstum: number | null };

/** Satteldach mit First: Lichtseite, Schattenseite, Ziegelreihen und Schatten auf dem Boden. */
function dach(c: Stift, farbe: string, x: number, y: number, b: number, h: number, quer = true) {
  r(c, 'rgba(0,0,0,.34)', x + 2, y + 3, b + 1, h);
  r(c, dunkler(farbe, 0.6), x - 1, y - 1, b + 2, h + 2);
  if (quer) {
    const halb = Math.floor(h / 2);
    r(c, heller(farbe, 0.1), x, y, b, halb);
    r(c, dunkler(farbe, 0.22), x, y + halb, b, h - halb);
    for (let j = 2; j < h; j += 3) r(c, dunkler(farbe, j < halb ? 0.12 : 0.36), x, y + j, b, 1);
    for (let j = 0; j < h; j += 3) for (let i = (j / 3) % 2 ? 2 : 4; i < b; i += 5) r(c, dunkler(farbe, j < halb ? 0.16 : 0.42), x + i, y + j, 1, 2);
    r(c, heller(farbe, 0.32), x, y + halb - 1, b, 1);
  } else {
    const halb = Math.floor(b / 2);
    r(c, heller(farbe, 0.1), x, y, halb, h);
    r(c, dunkler(farbe, 0.22), x + halb, y, b - halb, h);
    for (let i = 2; i < b; i += 3) r(c, dunkler(farbe, i < halb ? 0.12 : 0.36), x + i, y, 1, h);
    r(c, heller(farbe, 0.32), x + halb - 1, y, 1, h);
  }
  // Ein paar geflickte Stellen
  for (let k = 0; k < 3; k++) {
    const px = x + 2 + Math.floor(streu(x + k, y, 31) * (b - 7));
    const py = y + 1 + Math.floor(streu(x, y + k, 32) * (h - 5));
    r(c, k % 2 ? '#8a8f86' : dunkler(farbe, 0.35), px, py, 4, 3);
    r(c, 'rgba(255,255,255,.18)', px, py, 4, 1);
  }
}
/** Flachdach mit Rand */
function flach(c: Stift, farbe: string, x: number, y: number, b: number, h: number) {
  r(c, 'rgba(0,0,0,.34)', x + 2, y + 3, b + 1, h);
  r(c, dunkler(farbe, 0.6), x - 1, y - 1, b + 2, h + 2);
  r(c, heller(farbe, 0.2), x, y, b, h);
  r(c, dunkler(farbe, 0.3), x + 1, y + 1, b - 2, h - 2);
  r(c, farbe, x + 2, y + 2, b - 3, h - 3);
  for (let k = 0; k < (b * h) / 24; k++) r(c, dunkler(farbe, 0.14), x + 2 + streu(k, x, 33) * (b - 5), y + 2 + streu(k, y, 34) * (h - 5), 2, 1);
}
function kamin(c: Stift, x: number, y: number) {
  r(c, 'rgba(0,0,0,.3)', x + 1, y + 2, 6, 5);
  r(c, '#6d665d', x, y, 6, 5); r(c, '#958c80', x, y, 6, 1); r(c, '#241f1b', x + 2, y + 1, 2, 3);
}
function kiste(c: Stift, x: number, y: number, g = 5) {
  r(c, 'rgba(0,0,0,.3)', x + 1, y + 1, g, g);
  r(c, '#6d4a2a', x, y, g, g); r(c, '#a87a48', x + 1, y + 1, g - 2, g - 2); r(c, '#6d4a2a', x + 1, y + Math.floor(g / 2), g - 2, 1);
}
function fass(c: Stift, x: number, y: number, farbe = '#5b6f78') {
  r(c, 'rgba(0,0,0,.3)', x + 1, y + 1, 5, 5);
  r(c, dunkler(farbe, 0.4), x + 1, y, 3, 5); r(c, dunkler(farbe, 0.4), x, y + 1, 5, 3); r(c, farbe, x + 1, y + 1, 3, 3); r(c, heller(farbe, 0.4), x + 1, y + 1);
}
function stapel(c: Stift, x: number, y: number, b = 10, n = 4) {
  r(c, 'rgba(0,0,0,.3)', x + 1, y + 1, b, n * 2);
  for (let i = 0; i < n; i++) { r(c, i % 2 ? '#93683c' : '#a87a48', x, y + i * 2, b, 2); r(c, '#5a3c22', x, y + i * 2 + 1, b, 1); r(c, '#d9b27a', x + b - 1, y + i * 2, 1, 1); }
}
/** Fenster im Dach: nachts und bei Betrieb leuchten sie, siehe `glut`. */
const LUKEN: Record<string, [number, number, number, number][]> = {
  hauptgebaeude: [[11, 9, 4, 3], [29, 9, 4, 3], [11, 21, 4, 3], [29, 21, 4, 3]],
  unterkunft: [[8, 7, 4, 2], [19, 7, 4, 2], [30, 7, 4, 2], [8, 23, 4, 2], [19, 23, 4, 2]],
  kueche: [[9, 9, 4, 3], [19, 9, 4, 3]],
  werkstatt: [[7, 6, 27, 2], [7, 13, 27, 2], [7, 20, 27, 2]],
};
const ALLGEMEINE_LUKEN: [number, number, number, number][] = [[11, 10, 4, 3], [27, 10, 4, 3]];
const luken = (art: string) => (art === 'feld' || art === 'brunnen' ? [] : LUKEN[art] ?? ALLGEMEINE_LUKEN);

const DACHFARBEN = ['#7d6a52', '#6b7059', '#8b5a43', '#5f6f7a', '#7a6a7a', '#8a7a4a'];

const BAUTEN: Record<string, (c: Stift, x: number, y: number) => void> = {
  hauptgebaeude(c, x, y) {
    dach(c, '#9c4a34', x + 4, y + 3, 36, 26);
    r(c, '#6b3224', x + 16, y + 27, 12, 6); r(c, '#b86046', x + 16, y + 27, 12, 2); r(c, '#cdb38a', x + 19, y + 33, 6, 2);
    fass(c, x + 34, y + 30, '#7f8f94'); kiste(c, x + 5, y + 31); kiste(c, x + 11, y + 32, 4);
    // Antenne und Fahnenmast
    r(c, '#2a2622', x + 33, y + 5, 1, 7); r(c, '#c9c6ba', x + 30, y + 6, 7, 1); r(c, '#c9c6ba', x + 31, y + 9, 5, 1);
  },
  unterkunft(c, x, y) {
    dach(c, '#6f7a5e', x + 3, y + 2, 38, 13);
    dach(c, '#7a7364', x + 3, y + 19, 27, 13);
    // Wäscheleine
    r(c, '#4a3626', x + 32, y + 18, 1, 15); r(c, '#4a3626', x + 41, y + 18, 1, 15);
    r(c, '#d8d2c0', x + 32, y + 20, 10, 1); r(c, '#d8d2c0', x + 32, y + 27, 10, 1);
    r(c, '#b65a45', x + 34, y + 21, 3, 4); r(c, '#dcd4bd', x + 38, y + 21, 3, 3); r(c, '#5d7f9c', x + 34, y + 28, 4, 4); r(c, '#cfa650', x + 39, y + 28, 2, 4);
  },
  kueche(c, x, y) {
    dach(c, '#b06a3c', x + 4, y + 4, 26, 22);
    kamin(c, x + 21, y + 14);
    // Vordach mit Tisch
    r(c, 'rgba(0,0,0,.3)', x + 33, y + 8, 9, 14); r(c, '#8a6238', x + 32, y + 6, 9, 14); r(c, '#b58a54', x + 33, y + 7, 7, 12);
    r(c, '#d9d4c4', x + 34, y + 9, 2, 2); r(c, '#cf4a34', x + 37, y + 12, 2, 2); r(c, '#86b352', x + 34, y + 15, 3, 2);
    stapel(c, x + 5, y + 29, 12, 3); fass(c, x + 20, y + 29); fass(c, x + 26, y + 30, '#7a5a3a'); r(c, '#4a3626', x + 33, y + 23, 7, 2);
  },
  brunnen(c, x, y) {
    scheibe(c, 'rgba(0,0,0,.3)', x + 19, y + 18, 12); scheibe(c, '#4d4f4a', x + 17, y + 15, 12); scheibe(c, '#8f9088', x + 17, y + 15, 11);
    for (let k = 0; k < 12; k++) r(c, k % 2 ? '#74766f' : '#a9aaa1', x + 17 + Math.cos(k * 0.5236) * 9, y + 15 + Math.sin(k * 0.5236) * 9, 2, 2);
    scheibe(c, '#22384a', x + 17, y + 15, 7); scheibe(c, '#2f6488', x + 17, y + 16, 6);
    r(c, '#6d4a2a', x + 3, y + 14, 29, 3); r(c, '#a87a48', x + 3, y + 14, 29, 1); r(c, '#d8d2c0', x + 17, y + 13, 1, 5);
    // Filterfässer und Rohr
    r(c, '#6f7a7c', x + 28, y + 23, 10, 2); r(c, '#6f7a7c', x + 28, y + 18, 2, 7);
    for (const [i, f] of ['#4f7f9c', '#c2a878', '#4f7f9c'].entries()) { fass(c, x + 36, y + 5 + i * 9, f); }
    r(c, '#8d9a9c', x + 38, y + 10, 1, 4); r(c, '#8d9a9c', x + 38, y + 19, 1, 4);
    kiste(c, x + 4, y + 29, 5);
  },
  werkstatt(c, x, y) {
    flach(c, '#6a7078', x + 4, y + 3, 33, 24);
    for (let i = 0; i < 3; i++) { r(c, '#8d959c', x + 6, y + 5 + i * 7, 29, 2); r(c, '#3c4248', x + 6, y + 9 + i * 7, 29, 1); }
    r(c, 'rgba(0,0,0,.3)', x + 5, y + 31, 13, 4); r(c, '#7a5230', x + 4, y + 30, 13, 4); r(c, '#a87a48', x + 4, y + 30, 13, 1); r(c, '#c9ccca', x + 6, y + 31, 4, 1); r(c, '#cf4a34', x + 12, y + 31, 2, 2);
    stapel(c, x + 21, y + 29, 11, 3);
    r(c, '#5a5f5c', x + 35, y + 29, 6, 5); r(c, '#a5502f', x + 36, y + 30, 3, 2); r(c, '#8d959c', x + 39, y + 32, 2, 2);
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

function baustelle(c: Stift, x: number, y: number, neu: boolean) {
  if (neu) {
    r(c, '#5a4630', x + 3, y + 3, 38, 30); r(c, '#7d6242', x + 4, y + 4, 36, 28);
    for (let k = 0; k < 26; k++) r(c, k % 2 ? '#8f7350' : '#69502f', x + 4 + streu(k, x, 51) * 34, y + 4 + streu(k, y, 52) * 26, 2, 1);
    r(c, '#a39a86', x + 7, y + 7, 28, 1); r(c, '#a39a86', x + 7, y + 7, 1, 19); r(c, '#a39a86', x + 34, y + 7, 1, 12);
  }
  // Gerüst
  for (const px of [3, 21, 39]) { r(c, 'rgba(0,0,0,.3)', x + px + 1, y + 2, 2, 32); r(c, '#b58a54', x + px, y + 1, 2, 32); }
  for (const py of [2, 16, 30]) { r(c, '#cfa468', x + 1, y + py, 42, 2); r(c, '#7a5230', x + 1, y + py + 1, 42, 1); }
  stapel(c, x + 8, y + 21, 10, 3); kiste(c, x + 27, y + 8);
}

/** Zeichnet ein Gebäude samt Baustelle. x und y sind die linke obere Ecke des Bauplatzes. */
export function male(c: Stift, bau: Bau, x: number, y: number, schnee = 0) {
  if (bau.stufe > 0) {
    if (bau.art === 'feld') feld(c, x, y, bau.wachstum ?? 0);
    else if (BAUTEN[bau.art]) BAUTEN[bau.art]!(c, x, y);
    else {
      const farbe = DACHFARBEN[[...bau.art].reduce((n, z) => n + z.charCodeAt(0), 0) % DACHFARBEN.length]!;
      dach(c, farbe, x + 5, y + 4, 33, 24); kiste(c, x + 8, y + 30); fass(c, x + 15, y + 30);
    }
    const fenster = () => { for (const [lx, ly, b, h] of luken(bau.art)) { r(c, '#23282a', x + lx - 1, y + ly - 1, b + 2, h + 2); r(c, '#7d949c', x + lx, y + ly, b, h); r(c, '#b5c8cc', x + lx, y + ly, Math.ceil(b / 3), 1); } };
    fenster();
    if (bau.stufe > 1) { kiste(c, x + 37, y + 34, 6); r(c, '#dcbc4c', x + 3, y + 2, 3, 1); r(c, '#dcbc4c', x + 3, y + 2, 1, 3); }
    if (schnee > 0.05) {
      const beet = bau.art === 'feld';
      for (let j = 0; j < 34; j++) for (let i = 1; i < 42; i++) {
        // Auf Dächern liegt eine geschlossene Decke auf der oberen Hälfte, damit Farbe und Form erkennbar bleiben.
        const decke = i > 4 && i < 37 && j > 3 && j < 11 + Math.floor(streu(Math.floor((x + i) / 3), y, 63) * 5);
        const dicht = beet ? 0.5 : bau.art === 'brunnen' ? 0.4 : decke ? 1.02 : i > 3 && i < 38 && j > 2 && j < 28 ? 0.1 : 0.22;
        if (bau.art === 'brunnen' && (i - 17) ** 2 + (j - 15) ** 2 < 60) continue;
        if (flecken2(x + i, y + j) < dicht * schnee) r(c, j % 5 === 4 ? '#c9d6de' : '#e9f0f4', x + i, y + j);
      }
      fenster();
    }
  }
  if (bau.imBau) baustelle(c, x, y, bau.stufe === 0);
}
const flecken2 = (x: number, y: number) => streu(Math.floor(x / 3), Math.floor(y / 2), 61) * 0.75 + streu(x, y, 62) * 0.25;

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
    const t = Math.floor(zeit * 3) % 4;
    r(c, '#8fd0e8', x + 13 + t * 2, y + 14 + (t % 2) * 3, 3, 1); r(c, '#c9ecf6', x + 20 - t, y + 19, 2, 1);
    r(c, '#8fd0e8', x + 38, y + 10 + (Math.floor(zeit * 5) % 4)); r(c, '#8fd0e8', x + 38, y + 19 + (Math.floor(zeit * 5 + 2) % 4));
    r(c, '#d8d2c0', x + (t < 2 ? 1 : 31), y + 12 + t, 2, 5);
  } else if (bau.art === 'werkstatt') {
    rauch(c, x + 30, y + 6, zeit, 'rgba(120,120,118,');
    if (Math.floor(zeit * 4) % 3 !== 0) for (let k = 0; k < 4; k++) r(c, k % 2 ? '#fff0b0' : '#f0a44c', x + 9 + streu(k, Math.floor(zeit * 9), 73) * 8, y + 27 + streu(Math.floor(zeit * 9), k, 74) * 5);
  } else if (bau.art !== 'feld') rauch(c, x + (bau.art === 'kueche' ? 23 : 28), y + (bau.art === 'kueche' ? 14 : 8), zeit, 'rgba(226,222,210,');
}
function rauch(c: Stift, x: number, y: number, zeit: number, farbe: string) {
  for (let k = 0; k < 5; k++) {
    const t = (zeit * 0.45 + k / 5) % 1;
    const g = 2 + Math.floor(t * 4);
    r(c, `${farbe}${(0.75 * (1 - t)).toFixed(2)})`, x + t * 12 + Math.sin(zeit + k * 2) * 1.5 - g / 2, y - t * 20, g, g);
  }
}

/** Leuchtende Dachfenster, liegen über dem Nachtschatten */
export function maleGlut(c: Stift, bau: Bau, x: number, y: number) {
  for (const [lx, ly, b, h] of luken(bau.art)) { r(c, '#f6bd62', x + lx, y + ly, b, h); r(c, '#ffe6a6', x + lx, y + ly, Math.ceil(b / 2), 1); }
}
export const lichtVon = (bau: Bau, x: number, y: number): Licht => ({ x: x + 21, y: y + (bau.art === 'feld' ? 18 : 24), radius: 24, farbe: '#ffb45e' });
