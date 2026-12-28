import type { CSSProperties } from 'react';
import { Leinwand } from './Leinwand';
import { mische, type Stimmung } from './stimmung';
import { dunkler, flecken, heller, r, scheibe, streu, teilchen, type Stift } from './zeichnen';

/** Farben der Jahreszeit für die Bedienung */
export function alsStil({ farben: f }: Stimmung): CSSProperties {
  return { '--akzent': f.akzent } as CSSProperties;
}

/** Pixellandschaft hinter den Menüs. Im Bereich „Basis“ steht dort das Gelände von oben. */
export function Szene({ stimmung, bewegt }: { stimmung: Stimmung; bewegt: boolean }) {
  return <Leinwand klasse="szene" bewegt={bewegt} male={(c, b, h, zeit) => landschaft(c, b, h, stimmung, zeit)} />;
}

/** Ruinen am Horizont: zerbrochene Dächer, leere Fenster */
function haeuser(c: Stift, farbe: string, fenster: string, b: number, grund: number, art: number, hoch: number, licht: string | null) {
  for (let x = -4 - art * 3; x < b; ) {
    const breit = 9 + Math.floor(streu(x, art, 1) * 13);
    const hoehe = Math.floor(hoch * (0.35 + streu(x, art, 2) * 0.65));
    if (streu(x, art, 3) > 0.16) {
      for (let i = 0; i < breit; i++) {
        const bruch = Math.floor(streu(Math.floor((x + i) / 3), art, 4) * 9);
        r(c, farbe, x + i, grund - hoehe + bruch, 1, hoehe - bruch);
      }
      if (streu(x, art, 5) > 0.6) r(c, farbe, x + Math.floor(breit / 2), grund - hoehe - 9, 1, 14);
      for (let y = grund - hoehe + 13; y < grund - 5; y += 6) for (let i = 2; i < breit - 3; i += 4) {
        const w = streu(x + i, y, 6);
        if (w > 0.35) r(c, licht && w > 0.985 ? licht : fenster, x + i, y, 2, 3);
      }
    }
    x += breit + Math.floor(streu(x, art, 7) * 7);
  }
}
function mast(c: Stift, f: string, x: number, grund: number, h: number) {
  for (let j = 0; j < h; j++) { const w = Math.floor((j / h) * 5); r(c, f, x - w, grund - h + j); r(c, f, x + w, grund - h + j); if (j % 6 === 5) r(c, f, x - w, grund - h + j, w * 2 + 1, 1); }
  r(c, f, x - 9, grund - h + 8, 19, 1); r(c, f, x - 7, grund - h + 14, 15, 1);
}

function landschaft(c: Stift, b: number, h: number, st: Stimmung, zeit: number) {
  const f = st.farben;
  const horizont = Math.floor(h * 0.6);
  // Himmel in Streifen mit gerasterten Übergängen
  const stufen = 11;
  const hoehe = Math.ceil(horizont / stufen);
  for (let i = 0; i < stufen; i++) {
    const farbe = mische(f.himmelOben, f.himmelUnten, i / (stufen - 1));
    r(c, farbe, 0, i * hoehe, b, hoehe + 1);
    if (i > 0) for (let x = 0; x < b; x += 2) { r(c, farbe, x, i * hoehe - 1); r(c, farbe, x + (i % 2), i * hoehe - 3); }
  }
  if (st.helligkeit < 0.4) for (let i = 0; i < b / 3; i++) if ((i + Math.floor(zeit)) % 11) r(c, i % 4 ? '#aab4c4' : '#eef2f6', streu(i, 1, 11) * b, streu(i, 2, 11) * horizont * 0.75);
  const gx = b * (0.08 + st.gestirn.weg * 0.84);
  const gy = horizont * 0.92 - Math.sin(st.gestirn.weg * Math.PI) * horizont * 0.55;
  if (st.gestirn.art === 'sonne') { scheibe(c, mische(f.himmelUnten, '#ffe2a0', 0.35), gx, gy, 13); scheibe(c, '#ffe2a0', gx, gy, 9); scheibe(c, '#fff3cf', gx - 1, gy - 1, 6); }
  else { scheibe(c, '#dfe5ea', gx, gy, 7); r(c, '#b9c2cb', gx - 3, gy - 2, 3, 2); r(c, '#b9c2cb', gx + 2, gy + 2, 2, 2); r(c, '#b9c2cb', gx, gy - 5, 2, 1); }
  for (let i = 0; i < 4; i++) { const wx = ((streu(i, 3, 12) * b * 1.4 + zeit * (0.6 + i * 0.2)) % (b + 50)) - 50; const wy = horizont * (0.18 + i * 0.13); const wf = mische(f.himmelUnten, '#ffffff', 0.18 * st.helligkeit); r(c, wf, wx, wy, 34, 3); r(c, wf, wx + 6, wy - 3, 18, 3); r(c, wf, wx - 5, wy + 3, 28, 2); }

  const licht = st.helligkeit < 0.45 ? '#f0b45c' : null;
  haeuser(c, mische(f.ferne, f.himmelUnten, 0.35), mische(f.ferne, f.himmelUnten, 0.6), b, horizont + 4, 1, h * 0.27, null);
  mast(c, f.mitte, Math.floor(b * 0.3), horizont + 4, 62);
  mast(c, f.mitte, Math.floor(b * 0.72), horizont + 6, 48);
  haeuser(c, f.mitte, dunkler(f.mitte, 0.35), b, horizont + 8, 2, h * 0.16, licht);

  const boden = (x: number) => horizont + Math.round(Math.sin(x / 23) * 3 + Math.sin(x / 9 + 2) * 1.2);
  const vorne = (x: number) => Math.floor(h * 0.8) + Math.round(Math.sin(x / 31 + 1) * 4 + Math.sin(x / 11) * 1.5);
  const eis = mische('#1a2434', '#eef4f7', 0.3 + st.helligkeit * 0.7);
  for (let x = 0; x < b; x++) {
    r(c, f.boden, x, boden(x), 1, h); r(c, heller(f.boden, 0.12), x, boden(x), 1, 1);
    if (st.schnee > 0.05) r(c, eis, x, boden(x), 1, 1 + Math.round(st.schnee * 2));
  }
  for (let y = horizont + 5; y < h; y += 2) for (let x = 0; x < b; x += 2) { const n = flecken(x, y, 10, 3) * 0.6 + streu(x, y, 13) * 0.4; if (n > 0.64) r(c, heller(f.boden, 0.07), x, y, 2, 1); else if (n < 0.34) r(c, dunkler(f.boden, 0.14), x, y, 2, 1); }
  // Alte Straße
  for (let y = horizont + 4; y < h; y++) { const t = (y - horizont) / (h - horizont); const m = b * 0.5 + Math.sin(t * 5) * b * 0.1; const w = 3 + t * 26; r(c, mische(f.vorne, f.boden, 0.35), m - w / 2, y, w, 1); if (y % 9 < 4) r(c, mische(f.boden, '#d9cf9a', 0.35), m, y, 1 + t, 1); }

  lager(c, st, b, Math.floor(h * 0.76), zeit);
  for (let x = 0; x < b; x++) { r(c, f.vorne, x, vorne(x), 1, h); if (streu(x, 1, 14) > 0.55) r(c, f.vorne, x, vorne(x) - 1 - Math.floor(streu(x, 2, 14) * 3), 1, 3); if (st.schnee > 0.05) r(c, eis, x, vorne(x), 1, 1 + Math.round(st.schnee * 3)); }
  teilchen(c, st.teilchen, f.laub, b, h, zeit);
}

function lager(c: Stift, st: Stimmung, b: number, y: number, zeit: number) {
  const f = st.farben;
  const holz = mische(f.vorne, '#5a4028', 0.35);
  // Wachturm
  const tx = Math.floor(b * 0.8);
  for (const dx of [0, 21]) r(c, holz, tx + dx, y - 40, 2, 48);
  for (let i = 0; i < 20; i++) { r(c, holz, tx + 1 + i, y - 18 + i, 2, 1); r(c, holz, tx + 20 - i, y - 18 + i, 2, 1); }
  r(c, dunkler(holz, 0.3), tx - 4, y - 41, 31, 3); r(c, holz, tx - 2, y - 52, 27, 5); r(c, dunkler(holz, 0.5), tx + 1, y - 47, 21, 6);
  for (let i = 0; i < 8; i++) r(c, st.schnee > 0.5 && i < 2 ? '#e6edf1' : dunkler(holz, 0.2), tx - 6 + i * 2, y - 52 - i, 35 - i * 4, 1);
  // Zelt
  const zx = Math.floor(b * 0.57);
  for (let j = 0; j < 24; j++) { const w = Math.floor(j * 0.75); r(c, mische(f.vorne, '#7a6a3f', 0.4), zx - w, y - 18 + j, w * 2, 1); r(c, mische(f.vorne, '#4a4026', 0.4), zx, y - 18 + j, w, 1); if (j > 6) { const o = Math.floor((j - 6) * 0.3); r(c, st.helligkeit < 0.6 ? '#f0a44c' : dunkler(f.vorne, 0.4), zx - o, y - 18 + j, o * 2 + 1, 1); } }
  // Lagerfeuer
  const fx = Math.floor(b * 0.4);
  if (st.helligkeit < 0.8) { c.globalAlpha = 0.13 * (1 - st.helligkeit); for (const g of [44, 32, 21, 11]) scheibe(c, '#ff9a45', fx, y + 2, g + (Math.floor(zeit * 6) % 2)); c.globalAlpha = 1; }
  const n = Math.floor(zeit * 7);
  r(c, dunkler(holz, 0.2), fx - 6, y + 5, 13, 2); r(c, holz, fx - 4, y + 4, 9, 1);
  for (let i = 0; i < 5; i++) { const hoch = 4 + Math.floor(streu(i, n, 21) * 5) - Math.abs(i - 2); r(c, '#e8622e', fx - 4 + i * 2, y + 4 - hoch, 2, hoch); r(c, '#f6bd4c', fx - 4 + i * 2, y + 4 - Math.floor(hoch / 2), 2, Math.floor(hoch / 2)); }
  r(c, '#ffe6a6', fx - 1, y + 2, 2, 2);
  // Baum
  const bx = Math.floor(b * 0.13);
  r(c, holz, bx, y - 32, 4, 42); for (let i = 0; i < 12; i++) { r(c, holz, bx - i, y - 22 - i, 2, 1); r(c, holz, bx + 3 + i, y - 26 - i, 2, 1); r(c, holz, bx + 1 + Math.floor(i / 4), y - 32 - i, 1, 1); }
  for (let j = -15; j < 13; j++) for (let i = -21; i < 22; i++) {
    if ((i / 20) ** 2 + (j / 13) ** 2 + streu(i, j, 22) * 0.45 > 1) continue;
    if (streu(i, j, 23) < st.belaubt) r(c, i + j < -8 ? heller(f.laub, 0.15) : i + j > 9 ? dunkler(f.laub, 0.3) : f.laub, bx + 2 + i, y - 38 + j);
  }
  // Zaun
  for (let x = Math.floor(b * 0.02); x < b * 0.26; x += 12) { r(c, holz, x, y + 1, 2, 13); r(c, '#8d8a7e', x, y + 4, 13, 1); r(c, '#8d8a7e', x, y + 9, 13, 1); }
}
