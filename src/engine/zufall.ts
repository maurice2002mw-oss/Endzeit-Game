/** Wiederholbarer Zufall (Mulberry32). Der Zustand ist eine einzige Zahl und wird mitgespeichert. */
export function naechsterZufall(zustand: number): { wert: number; zustand: number } {
  const neu = (zustand + 0x6d2b79f5) >>> 0;
  let t = neu;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { wert: ((t ^ (t >>> 14)) >>> 0) / 4294967296, zustand: neu };
}

/** Ganze Zahl von min bis max, beide eingeschlossen. */
export function ganzzahl(zustand: number, min: number, max: number): { wert: number; zustand: number } {
  const z = naechsterZufall(zustand);
  return { wert: min + Math.floor(z.wert * (max - min + 1)), zustand: z.zustand };
}
