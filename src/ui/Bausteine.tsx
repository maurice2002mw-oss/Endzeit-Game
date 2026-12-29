import { useState, type ReactNode } from 'react';
import { Pixel, type Bildname } from './Pixel';
import { aenderung } from './texte';

/** Farbfamilien der Abschnitte, siehe stil.css */
export type Farbe = 'rot' | 'orange' | 'gelb' | 'gruen' | 'blau' | 'lila' | 'braun' | 'grau';

export function Balken({ wert, warn = false, name, farbe }: { wert: number; warn?: boolean; name?: string; farbe?: Farbe }) {
  const prozent = Math.round(Math.min(1, Math.max(0, wert)) * 100);
  return (
    <span className={`balken${warn ? ' warn' : ''}${farbe ? ` farbe-${farbe}` : ''}`} role="meter" aria-label={name} aria-valuenow={prozent} aria-valuemin={0} aria-valuemax={100}>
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

/** Aufklappliste des Handys, für längere Auswahlen. */
export function Auswahl({ name, wert, werte, waehle }: { name: string; wert: string; werte: readonly (readonly [string, string])[]; waehle: (w: string) => void }) {
  return (
    <select aria-label={name} value={wert} onChange={(e) => waehle(e.target.value)}>
      {werte.map(([w, text]) => <option key={w} value={w}>{text}</option>)}
    </select>
  );
}

export function Reiter<T extends string>({ name, wert, werte, waehle }: { name: string; wert: T; werte: readonly (readonly [T, string, number?])[]; waehle: (w: T) => void }) {
  return (
    <div className="reiter" role="tablist" aria-label={name}>
      {werte.map(([w, text, anzahl = 0]) => <button key={w} role="tab" aria-selected={w === wert} onClick={() => waehle(w)}>{text}{anzahl > 0 && <b className="anzahl">{anzahl}</b>}</button>)}
    </div>
  );
}

/** Abschnitt, der sich auf- und zuklappen lässt. */
export function Klappe({ titel, bild, farbe, offen = false, children }: { titel: string; bild?: Bildname; farbe?: Farbe; offen?: boolean; children: ReactNode }) {
  const [auf, setAuf] = useState(offen);
  return (
    <div className={farbe ? `klappe farbe-${farbe}` : 'klappe'}>
      <button className="klappe-kopf" aria-expanded={auf} onClick={() => setAuf(!auf)}>{bild && <Pixel bild={bild} />}<span>{titel}</span><i>›</i></button>
      {auf && <div className="klappe-inhalt">{children}</div>}
    </div>
  );
}

export function Aenderung({ n, einheit = '', stellen = 0 }: { n: number; einheit?: string; stellen?: number }) {
  const text = aenderung(n, stellen);
  return <span className={text.startsWith('+') ? 'plus' : text.startsWith('−') ? 'minus' : 'null'}>{text}{einheit}</span>;
}

/** Fester Abschnitt mit Bild und Farbe. */
export function Abschnitt({ titel, bild, farbe, rechts, children }: { titel: string; bild: Bildname; farbe: Farbe; rechts?: ReactNode; children: ReactNode }) {
  return (
    <section className={`abschnitt farbe-${farbe}`}>
      <div className="abschnitt-kopf"><Pixel bild={bild} /><h3>{titel}</h3>{rechts}</div>
      {children}
    </section>
  );
}
