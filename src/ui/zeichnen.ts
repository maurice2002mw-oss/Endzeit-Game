import { mische } from './stimmung';

// Grundwerkzeug für alle Pixelbilder auf Zeichenflächen. Eine Einheit ist ein Bildpunkt.
export type Stift = CanvasRenderingContext2D;

export function r(c: Stift, farbe: string, x: number, y: number, b = 1, h = 1) {
  c.fillStyle = farbe;
  c.fillRect(Math.round(x), Math.round(y), Math.round(b), Math.round(h));
}
export const heller = (f: string, n: number) => mische(f, '#ffffff', n);
export const dunkler = (f: string, n: number) => mische(f, '#14120f', n);

/** Fester Zufall je Stelle, damit das Gelände immer gleich aussieht. 0 bis 1. */
export function streu(x: number, y: number, art = 0): number {
  let n = Math.imul(Math.round(x) + 101, 374761393) + Math.imul(Math.round(y) + 57, 668265263) + Math.imul(art + 7, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** Weicher Zufall für große Flecken */
export function flecken(x: number, y: number, weite: number, art = 0): number {
  const gx = Math.floor(x / weite);
  const gy = Math.floor(y / weite);
  const fx = x / weite - gx;
  const fy = y / weite - gy;
  const oben = streu(gx, gy, art) * (1 - fx) + streu(gx + 1, gy, art) * fx;
  const unten = streu(gx, gy + 1, art) * (1 - fx) + streu(gx + 1, gy + 1, art) * fx;
  return oben * (1 - fy) + unten * fy;
}

/** Scheibe aus ganzen Bildpunkten, ohne weiche Kanten */
export function scheibe(c: Stift, farbe: string, x: number, y: number, radius: number) {
  c.fillStyle = farbe;
  const mx = Math.round(x);
  const my = Math.round(y);
  for (let dy = -Math.floor(radius); dy <= radius; dy++) {
    const w = Math.floor(Math.sqrt(radius * radius - dy * dy));
    c.fillRect(mx - w, my + dy, w * 2 + 1, 1);
  }
}

export function ellipse(c: Stift, farbe: string, x: number, y: number, rx: number, ry: number) {
  c.fillStyle = farbe;
  for (let dy = -Math.floor(ry); dy <= ry; dy++) {
    const w = Math.floor(rx * Math.sqrt(1 - (dy / (ry + 0.3)) ** 2));
    c.fillRect(Math.round(x) - w, Math.round(y) + dy, w * 2 + 1, 1);
  }
}

export type Licht = { x: number; y: number; radius: number; farbe: string };

/** Schnee, Laub, Pollen oder Staub. Reine Zierde, kein Wetter. */
export function teilchen(c: Stift, art: 'pollen' | 'staub' | 'blaetter' | 'schnee', laub: string, b: number, h: number, zeit: number) {
  const anzahl = Math.round((b * h) / 2600);
  for (let i = 0; i < anzahl; i++) {
    const tempo = 6 + (i % 5) * 2;
    const y0 = streu(i, 1) * h;
    if (art === 'schnee' || art === 'blaetter') {
      const y = (y0 + zeit * tempo) % h;
      const x = (streu(i, 2) * b + Math.sin(zeit * 0.7 + i) * 4 - zeit * 3 + b * 1000) % b;
      if (art === 'schnee') r(c, '#f4f8fa', x, y, 1 + (i % 3 === 0 ? 1 : 0), 1 + (i % 3 === 0 ? 1 : 0));
      else r(c, i % 2 ? laub : heller(laub, 0.2), x, y, Math.sin(zeit * 2 + i) > 0 ? 2 : 1, Math.sin(zeit * 2 + i) > 0 ? 1 : 2);
    } else if (i % 2 === 0) {
      const y = (y0 - zeit * 2 + h * 1000) % h;
      const x = (streu(i, 2) * b + zeit * tempo * 0.5) % b;
      r(c, art === 'pollen' ? 'rgba(243,236,196,.55)' : 'rgba(230,205,150,.5)', x, y);
    }
  }
}
