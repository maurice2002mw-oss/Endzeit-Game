import type { ReactNode } from 'react';

export function Balken({ wert, warn = false, name }: { wert: number; warn?: boolean; name?: string }) {
  const prozent = Math.round(Math.min(1, Math.max(0, wert)) * 100);
  return (
    <span className={warn ? 'balken warn' : 'balken'} role="meter" aria-label={name} aria-valuenow={prozent} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${prozent}%` }} />
    </span>
  );
}

/** Reihe von Knöpfen, von denen einer gewählt ist. */
export function Wahl<T extends string | number>({ name, wert, werte, waehle }: {
  name: string; wert: T; werte: readonly (readonly [T, ReactNode])[]; waehle: (w: T) => void;
}) {
  return (
    <div className="wahl" role="group" aria-label={name}>
      {werte.map(([w, text]) => (
        <button key={w} aria-pressed={w === wert} onClick={() => waehle(w)}>{text}</button>
      ))}
    </div>
  );
}

export function Stufenregler({ name, wert, schritt, min, einheit = '', setze }: {
  name: string; wert: number; schritt: number; min: number; einheit?: string; setze: (n: number) => void;
}) {
  return (
    <div className="regler" role="group" aria-label={name}>
      <button aria-label="weniger" disabled={wert <= min} onClick={() => setze(Math.max(min, wert - schritt))}>−</button>
      <output>{wert.toLocaleString('de-DE')}{einheit}</output>
      <button aria-label="mehr" onClick={() => setze(wert + schritt)}>+</button>
    </div>
  );
}
