import { baustelle, fass, haus, kiste, tuer } from './bauten';
import { mische } from './stimmung';
import { dunkler, ellipse, heller, r, streu, type Licht, type Stift } from './zeichnen';

// Alles, was sich verschönern lässt. Jede Stufe sieht anders aus.
export type Zierbild = { id: string; art: string; fertig: string[]; imBau: boolean };
/** Farben der Jahreszeit für Pflanzen */
export type Pflanzen = { tag: { laub: string }; belaubt: number };

export const stufeVon = (zier: Pick<Zierbild, 'art' | 'fertig'>[], art: string) => zier.find((z) => z.art === art)?.fertig.length ?? 0;
/** Laternen am oberen Rand der Straße */
export const LAMPEN = [3, 64, 96, 157];

/** Weg: Erde, Kies oder Pflaster */
export function weg(c: Stift, boden: string, stufe: number, x: number, y: number, b: number, h: number) {
  const grund = stufe === 0 ? mische('#94794f', boden, 0.2) : stufe === 1 ? '#aba48f' : '#8d8a80';
  r(c, dunkler(grund, stufe > 1 ? 0.45 : 0.25), x - 1, y - 1, b + 2, h + 2);
  r(c, grund, x, y, b, h);
  if (stufe > 1) {
    for (let j = 0; j < h; j += 2) for (let i = (j / 2) % 2 ? -1 : 0; i < b; i += 3) {
      const von = Math.max(0, i);
      r(c, streu(x + i, y + j, 11) < 0.5 ? '#aaa69a' : '#98958a', x + von, y + j, Math.min(b, i + 2) - von, 1);
    }
    return;
  }
  for (let k = 0; k < (b * h) / (stufe ? 5 : 9); k++) r(c, streu(k, x + y, 11) < 0.5 ? heller(grund, stufe ? 0.25 : 0.14) : dunkler(grund, stufe ? 0.22 : 0.16), x + streu(k, x, 12) * (b - 1), y + streu(k, y, 13) * (h - 1), stufe ? 1 : 1 + (k % 2), 1);
}

export function strasse(c: Stift, x0: number, y: number, b: number, stufe: number, wrackX: number) {
  r(c, '#2f302e', x0, y - 1, b, 24);
  if (stufe >= 3) {
    r(c, '#75726a', x0, y, b, 22);
    for (let j = 0; j < 22; j += 3) for (let i = (j % 2) * 2 - 2; i < b; i += 5) { const von = Math.max(0, i); const n = streu(i, j, 21); r(c, n < 0.33 ? '#a19d91' : n < 0.66 ? '#928e83' : '#86837a', x0 + von, y + j, Math.min(b, i + 4) - von, 2); }
    r(c, '#c0bbad', x0, y, b, 1); r(c, '#c0bbad', x0, y + 21, b, 1);
  } else {
    r(c, '#4d4e4b', x0, y, b, 22);
    for (let k = 0; k < b * 1.4; k++) r(c, k % 2 ? '#5a5b57' : '#42433f', x0 + streu(k, 1, 21) * (b - 1), y + streu(k, 2, 22) * 21, 2, 1);
    for (let x = 4; x < b - 9; x += 18) if (streu(x, 1, 23) > 0.25) r(c, '#b9b08a', x0 + x, y + 10, 9, 2);
    for (let k = 0; k < 5; k++) {
      let x = streu(k, 3, 24) * (b - 12) + 6;
      for (let j = 0; j < 22; j++) { r(c, stufe >= 2 ? '#3a3b39' : '#1f201e', x0 + x, y + j, stufe >= 2 ? 2 : 1); x += streu(k, j, 25) * 3 - 1.5; }
      if (stufe < 2) { const lx = x0 + streu(k, 5, 24) * (b - 10); r(c, '#33302a', lx, y + 4 + streu(k, 6, 24) * 11, 7, 3); r(c, '#6f7a42', lx + 2, y + 5 + streu(k, 6, 24) * 11, 2, 1); }
    }
  }
  if (stufe === 0) wrack(c, wrackX, y + 5, '#8b5a43');
}
function wrack(c: Stift, x: number, y: number, farbe: string) {
  r(c, 'rgba(0,0,0,.35)', x + 1, y + 9, 30, 6);
  r(c, dunkler(farbe, 0.55), x, y + 3, 28, 10); r(c, farbe, x + 1, y + 3, 26, 4); r(c, dunkler(farbe, 0.25), x + 1, y + 7, 26, 5); r(c, heller(farbe, 0.25), x + 1, y + 3, 26, 1);
  r(c, dunkler(farbe, 0.55), x + 6, y - 4, 16, 9); r(c, heller(farbe, 0.08), x + 7, y - 3, 14, 3); r(c, '#262c2e', x + 7, y + 1, 6, 4); r(c, '#262c2e', x + 15, y + 1, 6, 4); r(c, '#5c6c72', x + 8, y + 1, 2, 2);
  for (const rx of [4, 20]) { r(c, '#161514', x + rx, y + 10, 5, 5); r(c, '#5a5b57', x + rx + 2, y + 12, 1, 1); }
  r(c, '#7a4a2c', x + 14, y + 7, 5, 3); r(c, '#7a4a2c', x + 2, y + 4, 3, 2); r(c, '#e6d9ae', x + 26, y + 7, 2, 2);
}
export function lampe(c: Stift, x: number, y: number) {
  r(c, 'rgba(0,0,0,.3)', x + 1, y - 1, 5, 2); r(c, '#23272a', x, y - 11, 1, 11); r(c, '#4a5257', x - 1, y - 2, 3, 2);
  r(c, '#23272a', x - 2, y - 14, 5, 5); r(c, '#d8cfae', x - 1, y - 13, 3, 3); r(c, '#23272a', x - 1, y - 15, 3, 1);
}

/** Verfallenes Haus. Stufe 0 mit Schutt, 1 leer geräumt, 2 mit Stützen und neuer Mauerkrone. */
function ruine(c: Stift, x: number, y: number, b: number, h: number, stufe: number) {
  r(c, 'rgba(0,0,0,.25)', x + 3, y + 3, b + 2, h); r(c, '#6f6e66', x, y, b, h);
  for (let j = 0; j < h; j += 4) for (let i = 0; i < b; i += 4) r(c, streu(x + i, y + j, 26) < 0.5 ? '#7d7c73' : '#64635b', x + i, y + j, 4, 4);
  /** Mauerstück mit gebrochener Oberkante. my ist der Fuß. */
  const mauer = (mx: number, my: number, mb: number, hoch: number, farbe: string) => {
    for (let i = 0; i < mb; i += 2) { const m = stufe >= 2 ? hoch : Math.max(1, Math.round(hoch * (0.45 + streu(Math.floor((mx + i) / 4), my, 27) * 0.75))); r(c, farbe, mx + i, my - m, 2, m); r(c, stufe >= 2 ? '#d6d0bd' : '#bab6a8', mx + i, my - m, 2, 1); r(c, '#4a4740', mx + i, my - 1, 2, 1); }
  };
  mauer(x, y + 2, b, 14, '#908c80');
  for (let i = 5; i < b - 6; i += 10) { r(c, '#35332e', x + i, y - 7, 5, 5); r(c, '#5a574e', x + i + 2, y - 7, 1, 5); }
  for (let j = 4; j < h; j += 3) { const m = stufe >= 2 ? 7 : 3 + Math.floor(streu(x, y + j, 30) * 6); r(c, '#7b776b', x, y + j - m, 3, m + 2); r(c, '#bab6a8', x, y + j - m, 3, 1); r(c, '#69665c', x + b - 3, y + j - m + 1, 3, m + 1); r(c, '#a5a296', x + b - 3, y + j - m + 1, 3, 1); }
  if (stufe === 0) for (let k = 0; k < 14; k++) { const sx = x + 5 + streu(k, x, 28) * (b - 13); const sy = y + 5 + streu(k, y, 29) * (h - 11); r(c, 'rgba(0,0,0,.3)', sx + 1, sy + 2, 4, 1); r(c, k % 3 ? '#8d8a7e' : '#8b4a32', sx, sy, 4, 2); r(c, k % 3 ? '#b4b0a2' : '#b0694c', sx, sy, 3, 1); }
  mauer(x, y + h, Math.floor(b * 0.35), 6, '#908c80'); mauer(x + Math.floor(b * 0.62), y + h, Math.ceil(b * 0.38), 7, '#908c80');
  if (stufe >= 2) {
    for (const i of [6, b / 2, b - 8]) { r(c, '#5a3c22', x + i, y - 10, 2, h + 6); r(c, '#b98a56', x + i, y - 10, 1, h + 6); }
    r(c, '#5a3c22', x + 2, y - 11, b - 4, 3); r(c, '#cfa468', x + 2, y - 11, b - 4, 1);
  }
}
function treppe(c: Stift, x: number, y: number) {
  r(c, '#3a3833', x - 1, y - 1, 16, 13);
  for (let j = 0; j < 5; j++) r(c, ['#8d8a7e', '#77746a', '#5f5c54', '#45433d', '#24221f'][4 - j]!, x, y + j * 2 + 1, 14, 2);
}
const BLUETEN = ['#d9604a', '#f0cf5a', '#efe9d8', '#b57fc4', '#e08a33'];
function blumen(c: Stift, x: number, y: number, b: number, h: number, p: Pflanzen, dichte = 0.55) {
  for (let j = 0; j < h; j += 2) for (let i = 0; i < b; i += 2) if (streu(x + i, y + j, 95) < dichte) {
    r(c, mische(p.tag.laub, '#4d7a35', 0.5), x + i, y + j, 2, 2);
    if (p.belaubt > 0.4 && streu(x + i, y + j, 96) < 0.6) r(c, BLUETEN[Math.floor(streu(x + i, y + j, 97) * 5)]!, x + i, y + j - 1);
  }
}

/** Fertige Gebäude aus Ruinen, 44 mal 44 */
const HAEUSER: Record<string, (c: Stift, x: number, y: number, schnee: number, p: Pflanzen) => void> = {
  kapelle(c, x, y, schnee) {
    haus(c, { x: x + 14, y: y + 12, b: 27, dach: 13, wand: 15, dachfarbe: '#5f6f7a', wandfarbe: '#b3ac99' }, schnee);
    haus(c, { x: x + 2, y: y + 7, b: 14, dach: 7, wand: 26, dachfarbe: '#5f6f7a', wandfarbe: '#bdb6a3' }, schnee);
    // Glockenstube und bunte Fenster
    r(c, '#2a2622', x + 6, y + 17, 6, 6); r(c, '#e0b64c', x + 8, y + 18, 3, 3); r(c, '#a87a2c', x + 7, y + 21, 5, 1);
    for (const i of [20, 28, 35]) { r(c, '#3a332d', x + i - 1, y + 27, 5, 9); for (let j = 0; j < 7; j++) r(c, ['#cf4a34', '#3f7fc0', '#e6c55c'][(j + i) % 3]!, x + i, y + 28 + j, 3, 1); }
    tuer(c, x + 6, y + 31, 5, 8, '#6d4a2a'); r(c, '#a39a86', x + 3, y + 40, 11, 1);
  },
  museum(c, x, y, schnee) {
    haus(c, { x: x + 2, y: y + 9, b: 40, dach: 10, wand: 21, dachfarbe: '#8a8f94', wandfarbe: '#cdbf9c' }, schnee);
    // Säulen unter einem Giebel
    r(c, '#6a604c', x + 8, y + 20, 28, 19);
    for (let j = 0; j < 7; j++) { r(c, '#8f856c', x + 21 - j * 2, y + 13 + j, 2 + j * 4, 1); r(c, '#e6dcc0', x + 22 - j * 2, y + 13 + j, Math.max(0, j * 4), 1); }
    for (const i of [9, 15, 26, 32]) { r(c, '#efe6cc', x + i, y + 20, 2, 18); r(c, '#a89c7e', x + i + 2, y + 20, 1, 18); }
    tuer(c, x + 19, y + 30, 6, 8, '#7a3f2c');
    r(c, '#cf5a40', x + 4, y + 22, 3, 11); r(c, '#cf5a40', x + 37, y + 22, 3, 11); r(c, '#f0cf5a', x + 5, y + 25); r(c, '#f0cf5a', x + 38, y + 25);
    r(c, '#b5ad99', x + 6, y + 39, 32, 1); r(c, '#8f8876', x + 4, y + 40, 36, 1);
  },
  blumenhaus(c, x, y, schnee, p) {
    r(c, 'rgba(0,0,0,.28)', x + 5, y + 38, 38, 4);
    r(c, '#54402c', x + 2, y + 10, 40, 30); r(c, '#6f9f8c', x + 3, y + 11, 38, 14); r(c, '#8fc0b2', x + 3, y + 25, 38, 11);
    blumen(c, x + 4, y + 28, 36, 8, { ...p, belaubt: 1 }, 0.9);
    for (let i = 0; i <= 38; i += 6) { r(c, '#e6e2d2', x + 3 + i, y + 11, 1, 26); r(c, 'rgba(255,255,255,.35)', x + 5 + i, y + 12, 1, 9); }
    r(c, '#f4f0e2', x + 2, y + 10, 40, 1); r(c, '#cfcab8', x + 2, y + 24, 40, 1); r(c, '#8a5a3a', x + 2, y + 36, 40, 4);
    tuer(c, x + 19, y + 28, 6, 11, '#7fae9f');
    if (schnee > 0.05) r(c, '#eef4f7', x + 2, y + 9, 40, 1 + Math.round(6 * schnee));
    blumen(c, x + 2, y + 41, 16, 2, p, 0.9); blumen(c, x + 28, y + 41, 14, 2, p, 0.9);
  },
  gewoelbekeller(c, x, y, schnee) {
    ellipse(c, 'rgba(0,0,0,.28)', x + 24, y + 28, 21, 14);
    ellipse(c, '#4f5c2c', x + 22, y + 26, 21, 15); ellipse(c, '#6b7a3a', x + 22, y + 24, 20, 13); ellipse(c, '#7f8f48', x + 20, y + 20, 14, 7);
    if (schnee > 0.05) ellipse(c, '#e9f0f4', x + 21, y + 19, 18 * schnee, 8 * schnee);
    r(c, '#4a4740', x + 9, y + 21, 26, 20);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) r(c, streu(i, j, 98) < 0.5 ? '#a5a296' : '#8d8a7e', x + 10 + i * 4 + (j % 2), y + 22 + j * 3, 3, 2);
    ellipse(c, '#24221f', x + 22, y + 32, 7, 6); r(c, '#24221f', x + 15, y + 32, 15, 9); r(c, '#7a5230', x + 17, y + 31, 5, 10); r(c, '#6a4427', x + 23, y + 31, 5, 10); r(c, '#dcbc4c', x + 23, y + 36);
    fass(c, x + 37, y + 34, '#a5502f'); kiste(c, x + 2, y + 36, 6);
  },
  krankenstation(c, x, y, schnee) {
    haus(c, { x: x + 3, y: y + 9, b: 38, dach: 14, wand: 17, dachfarbe: '#8b5a43', wandfarbe: '#d6d0bd' }, schnee);
    r(c, '#efe9d8', x + 16, y + 11, 12, 10); r(c, '#cf4a34', x + 21, y + 12, 2, 8); r(c, '#cf4a34', x + 18, y + 15, 8, 2); tuer(c, x + 19, y + 30, 6, 9);
  },
};
const ZIERDE: Record<string, (c: Stift, x: number, y: number, schnee: number, p: Pflanzen) => void> = {
  blumenbeet(c, x, y, schnee, p) {
    r(c, '#8a6238', x + 2, y + 4, 32, 21); r(c, '#c29560', x + 2, y + 4, 32, 1); r(c, '#4a321f', x + 4, y + 6, 28, 17);
    if (schnee > 0.5) r(c, '#dfe8ed', x + 5, y + 7, 26, 14);
    blumen(c, x + 5, y + 8, 26, 14, p, schnee > 0.5 ? 0.12 : 0.85);
  },
  obstbaum(c, x, y, schnee, p) {
    ellipse(c, 'rgba(0,0,0,.28)', x + 21, y + 26, 13, 3); ellipse(c, '#5c4128', x + 18, y + 25, 8, 3);
    r(c, '#3a291c', x + 16, y + 8, 4, 18); r(c, '#6a4c32', x + 17, y + 8, 1, 17);
    for (const [dx, dy] of [[-1, -0.7], [1, -0.7], [-0.5, -1.1], [0.6, -1.2]] as const) for (let i = 0; i < 9; i++) r(c, '#4a3524', x + 18 + dx * i, y + 10 + dy * i, i < 4 ? 2 : 1, 1);
    const laub = mische(p.tag.laub, '#4f8a35', 0.35);
    for (let j = -10; j <= 9; j++) for (let i = -13; i <= 13; i++) {
      const d = Math.sqrt(i * i * 0.6 + j * j) + streu(x + i, y + j, 16) * 1.4;
      if (d > 10 || streu(x + i, y + j, 17) > p.belaubt * 1.25) continue;
      const hell = -i * 0.4 - j;
      r(c, d > 8.7 ? dunkler(laub, 0.62) : hell > 4 ? heller(laub, 0.22) : hell > -3 ? laub : dunkler(laub, 0.3), x + 18 + i, y + 7 + j);
    }
    if (p.belaubt > 0.4) for (const [i, j] of [[-7, 4], [-2, -3], [4, 5], [8, -1], [1, 9], [-9, -2]] as const) { r(c, '#cf4a34', x + 18 + i, y + 7 + j, 2, 2); r(c, '#f0a08c', x + 18 + i, y + 7 + j); }
    if (schnee > 0.3) for (let i = -8; i < 8; i++) if (streu(i, x, 19) < schnee) r(c, '#eef4f7', x + 18 + i, y - 1 + Math.abs(i) / 3, 1, 2);
  },
  statue(c, x, y, schnee) {
    r(c, 'rgba(0,0,0,.3)', x + 12, y + 24, 18, 4); r(c, '#5c5a52', x + 9, y + 18, 18, 9); r(c, '#a5a296', x + 10, y + 18, 16, 3); r(c, '#83857c', x + 10, y + 21, 16, 5); r(c, '#dcbc4c', x + 14, y + 22, 8, 2);
    // Figur mit erhobenem Arm
    r(c, '#5c5a52', x + 13, y - 2, 10, 20); r(c, '#a9aaa1', x + 14, y + 3, 8, 10); r(c, '#c9cac2', x + 14, y + 3, 3, 10); r(c, '#8f9088', x + 15, y + 13, 3, 5); r(c, '#8f9088', x + 19, y + 13, 3, 5);
    r(c, '#b9bab1', x + 15, y - 3, 6, 6); r(c, '#d6d7cf', x + 15, y - 3, 3, 3); r(c, '#a9aaa1', x + 22, y - 4, 2, 9); r(c, '#c9cac2', x + 22, y - 6, 3, 3);
    if (schnee > 0.3) { r(c, '#eef4f7', x + 15, y - 4, 6, 1); r(c, '#eef4f7', x + 9, y + 17, 18, 1); }
  },
};

/** Alles mit fester Fläche. Straße, Wege, Zaun und Feuerstelle zeichnet die Karte selbst. */
export function maleZier(c: Stift, z: Zierbild, x: number, y: number, schnee: number, p: Pflanzen) {
  const letzte = z.fertig.at(-1) ?? '';
  const flaeche = z.art === 'gruenflaeche';
  if (HAEUSER[letzte]) HAEUSER[letzte]!(c, x, y, schnee, p);
  else if (ZIERDE[letzte]) ZIERDE[letzte]!(c, x, y, schnee, p);
  else if (flaeche) {
    ellipse(c, 'rgba(90,65,38,.45)', x + 18, y + 16, 14, 8);
    for (let k = 0; k < 14; k++) r(c, k % 3 ? '#8f8a4a' : '#6d6a35', x + 6 + streu(k, 1, 99) * 24, y + 9 + streu(k, 2, 99) * 14, 1, 3);
    for (const [i, j] of [[4, 6], [31, 6], [4, 25], [31, 25]] as const) { r(c, '#4a3626', x + i, y + j - 2, 2, 4); r(c, '#b58a54', x + i, y + j - 2, 1, 3); }
  } else if (HAT_EIGENES_BILD.has(z.art)) { /* zeichnet die Karte */ } else {
    ruine(c, x + 2, y + 14, 40, 27, Math.min(2, z.fertig.length));
    if (z.art === 'kellerruine') { treppe(c, x + 15, y + 22); if (z.fertig.length === 0) for (let k = 0; k < 6; k++) { r(c, '#77746a', x + 14 + streu(k, 3, 99) * 14, y + 22 + streu(k, 4, 99) * 9, 4, 3); r(c, '#b4b0a2', x + 14 + streu(k, 3, 99) * 14, y + 22 + streu(k, 4, 99) * 9, 3, 1); } }
  }
  if (!z.imBau) return;
  if (HAT_EIGENES_BILD.has(z.art) || flaeche) { kiste(c, x + 1, y + 20); r(c, '#b58a54', x + 8, y + 22, 8, 2); r(c, '#6d4a2a', x + 8, y + 24, 8, 1); }
  else baustelle(c, x, y + 8, false);
}
const HAT_EIGENES_BILD = new Set(['strasse', 'wege', 'zaun', 'feuerstelle']);

/** Licht eines fertigen Gebäudes bei Nacht */
export const zierlicht = (z: Zierbild, x: number, y: number): Licht | null =>
  HAEUSER[z.fertig.at(-1) ?? ''] ? { x: x + 22, y: y + 32, radius: 22, farbe: z.fertig.at(-1) === 'blumenhaus' ? '#cfe8a0' : '#ffb45e' } : null;

/** Stufe 0 mit Lücken, 1 ausgebessert, 2 weiß gekalkt, 3 mit Blumenkästen */
export function zaun(c: Stift, x: number, y: number, b: number, h: number, tore: number[], schnee: number, stufe: number) {
  const f = stufe >= 2 ? { dunkel: '#8f8b7e', mittel: '#d8d3c4', hell: '#f1ecdd', fuss: '#77746a' } : { dunkel: '#6d4a2a', mittel: '#8a6238', hell: '#cfa468', fuss: '#4a3626' };
  const kaputt = (px: number) => stufe === 0 && streu(Math.floor(px / 7), y, 94) < 0.28;
  const pfosten = (px: number, py: number) => { r(c, 'rgba(0,0,0,.3)', px + 1, py + 1, 4, 2); r(c, f.fuss, px, py - 7, 3, 9); r(c, stufe >= 2 ? f.mittel : '#a87a48', px, py - 7, 1, 8); r(c, schnee > 0.4 ? '#eef4f7' : f.hell, px, py - 8, 3, 1); };
  const offen = (px: number) => tore.some((t) => Math.abs(px - t) < 8);
  const latten = (py: number, tor: boolean) => { for (let i = 0; i < b; i++) if (!(tor && offen(x + i)) && !kaputt(i + py)) { r(c, i % 13 > 9 ? f.dunkel : f.mittel, x + i, py - 5, 1, 2); r(c, f.fuss, x + i, py - 1, 1, 1); if (i % 5 === 0) r(c, f.mittel, x + i, py - 6, 1, 7); } };
  latten(y, false);
  for (let i = 0; i <= b; i += 13) pfosten(x + i, y);
  for (let j = 6; j < h; j++) for (const px of [x + 1, x + b + 1]) if (!kaputt(j + px)) r(c, j % 4 ? f.dunkel : f.fuss, px, y + j - 4);
  for (let j = 13; j < h; j += 13) { pfosten(x, y + j); pfosten(x + b, y + j); }
  latten(y + h, true);
  for (let i = 0; i <= b; i += 13) if (!offen(x + i)) pfosten(x + i, y + h);
  for (const t of tore) { pfosten(t - 9, y + h); pfosten(t + 7, y + h); }
  if (stufe < 3) return;
  for (const [zeile, tor] of [[y, false], [y + h, true]] as const) for (let i = 4; i + 8 < b; i += 13) {
    if (tor && (offen(x + i) || offen(x + i + 8))) continue;
    r(c, '#7a4f2c', x + i, zeile - 3, 8, 3);
    for (let k = 0; k < 8; k += 2) { r(c, schnee < 0.4 ? '#5f9a3f' : '#eef4f7', x + i + k, zeile - 4, 2, 1); if (schnee < 0.4) r(c, BLUETEN[(i + k) % 5]!, x + i + k, zeile - 6); }
  }
}

/** Stufe 0 nur Steine und ein Stamm, 1 Bänke, 2 Überdachung. Die Lichterkette leuchtet und kommt extra. */
export function feuerstelle(c: Stift, x: number, y: number, stufe: number, schnee: number) {
  ellipse(c, '#7a6340', x, y, 18, 13);
  for (let k = 0; k < 40; k++) r(c, k % 2 ? '#8f7650' : '#665033', x + (streu(k, 1, 35) - 0.5) * 28, y + (streu(k, 2, 36) - 0.5) * 20, 2, 1);
  if (stufe === 0) for (const [bx, by, b] of [[-15, 1, 7], [-4, -11, 10]] as const) { r(c, 'rgba(0,0,0,.3)', x + bx + 1, y + by + 4, b, 2); r(c, '#a87a48', x + bx, y + by, b, 2); r(c, '#6d4a2a', x + bx, y + by + 2, b, 3); r(c, '#e0bd88', x + bx, y + by + 1, 1, 3); }
  else for (const [bx, by, b] of [[-19, -2, 9], [10, -2, 9], [-8, -13, 17]] as const) {
    r(c, 'rgba(0,0,0,.3)', x + bx + 1, y + by + 5, b, 2);
    r(c, '#8a6238', x + bx, y + by - 3, b, 2); r(c, '#d8ad70', x + bx, y + by - 3, b, 1); r(c, '#c29560', x + bx, y + by, b, 2); r(c, '#6d4a2a', x + bx, y + by + 2, b, 1);
    r(c, '#4a3626', x + bx, y + by + 3, 1, 3); r(c, '#4a3626', x + bx + b - 1, y + by + 3, 1, 3);
  }
  if (stufe >= 2) {
    // Dach über der hinteren Bank
    for (const px of [-14, 13]) { r(c, '#5a3c22', x + px, y - 18, 2, 14); r(c, '#a87a48', x + px, y - 18, 1, 14); }
    r(c, '#3c2a1c', x - 18, y - 27, 37, 11);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 35; i++) r(c, Math.floor(i / 5) % 2 ? dunkler('#cf5a40', j / 30) : dunkler('#e6dcc0', j / 30), x - 17 + i, y - 26 + j);
    if (schnee > 0.05) r(c, '#eef4f7', x - 18, y - 28, 37, 1 + Math.round(5 * schnee));
  }
  ellipse(c, '#4a4740', x, y + 1, 6, 4); ellipse(c, '#a5a296', x, y, 6, 4); ellipse(c, '#241c16', x, y, 4, 2);
}
export function lichterkette(c: Stift, x: number, y: number, leuchtet: boolean, zeit: number) {
  for (const px of [-22, 21]) { r(c, '#4a3626', x + px, y - 10, 1, 18); }
  for (let i = 0; i <= 42; i++) {
    const h = Math.round(Math.sin((i / 42) * Math.PI) * 6);
    r(c, '#2c2f31', x - 21 + i, y - 10 + h);
    if (i % 5 === 2) r(c, leuchtet ? ['#ffe6a6', '#ffb07a', '#cfe8a0'][(i + Math.floor(zeit)) % 3]! : '#d8cfae', x - 21 + i, y - 9 + h, 2, 2);
  }
}

/** Vorschau für die Fenster, 48 mal 50 */
export function maleVorschau(c: Stift, z: Zierbild, p: Pflanzen) {
  const n = z.fertig.length;
  switch (z.art) {
    case 'strasse': strasse(c, 0, 18, 48, n, 10); if (n >= 4) for (const x of [10, 36]) lampe(c, x, 18); break;
    case 'wege': weg(c, '#6b7345', n, 20, 0, 7, 50); weg(c, '#6b7345', n, 0, 24, 48, 6); break;
    case 'zaun': zaun(c, 4, 14, 39, 28, [], 0, n); break;
    case 'feuerstelle': feuerstelle(c, 24, 32, n, 0); if (n >= 3) lichterkette(c, 24, 32, true, 0); r(c, '#e8622e', 22, 28, 5, 4); r(c, '#f6bd4c', 23, 26, 3, 5); break;
    default: maleZier(c, { ...z, imBau: false }, z.art === 'gruenflaeche' ? 6 : 2, z.art === 'gruenflaeche' ? 12 : 4, 0, p);
  }
}
