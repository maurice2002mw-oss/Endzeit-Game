import { useEffect, useRef, type ReactNode } from 'react';
import type { Farbe } from './Bausteine';

/** Fenster, das aus einem anderen heraus geöffnet wurde. */
export type Rahmen = { schliessen: () => void };

/** Alle offenen Fenster von unten nach oben, damit „Alles schließen“ überall wirkt. */
const offen: { zu: () => void }[] = [];
const alleSchliessen = () => [...offen].reverse().forEach((f) => f.zu());

/**
 * Ohne `schliessen` muss eine der angebotenen Antworten gewählt werden.
 * `ganzZu` ist nötig, wenn „Zurück“ im selben Fenster nur eine Seite zurückgeht.
 */
export function Dialog({ titel, bild, farbe, schliessen, ganzZu, abbrechen, children }: {
  titel: string; bild?: ReactNode; farbe?: Farbe; schliessen?: () => void; ganzZu?: () => void; abbrechen?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const eintrag = useRef({ zu: () => {} });
  eintrag.current.zu = () => (ganzZu ?? schliessen)?.();
  useEffect(() => {
    const d = ref.current!;
    const ich = eintrag.current;
    if (!d.open) d.showModal();
    offen.push(ich);
    return () => {
      offen.splice(offen.indexOf(ich), 1);
      d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={farbe && `farbe-${farbe}`}
      aria-label={titel}
      onCancel={(e) => { e.preventDefault(); schliessen?.(); }}
      onKeyDown={(e) => { if (e.key === 'Escape' && !schliessen) e.preventDefault(); }}
      onClick={(e) => { if (e.target === ref.current) schliessen?.(); }}
    >
      <div className="fensterkopf">
        {schliessen && <button aria-label="Zurück" onClick={schliessen}><svg viewBox="0 0 11 9" shapeRendering="crispEdges" aria-hidden="true"><path d="M4 0h2v3h5v3H6v3H4V8H3V7H2V6H1V5H0V4h1V3h1V2h1V1h1z" /></svg></button>}
        {bild}
        <h2>{titel}</h2>
        {schliessen && <button aria-label="Alles schließen" onClick={alleSchliessen}><svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true"><path d="M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z" /></svg></button>}
      </div>
      <div className="dialog">
        {children}
        {schliessen && abbrechen && <button onClick={schliessen}>{abbrechen}</button>}
      </div>
    </dialog>
  );
}
