import { useEffect, useRef, useState } from 'react';
import type { Ansicht, Steuerung } from './steuerung';

const name = (g: number) => `x${String(g).replace('.', ',')}`;

/** Zeigt nur das gewählte Tempo. Die Auswahl fährt beim Antippen zur Seite aus. */
export function Tempo({ steuerung, ansicht }: { steuerung: Steuerung; ansicht: Ansicht }) {
  const [offen, setOffen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!offen) return;
    const daneben = (e: PointerEvent) => { if (!ref.current!.contains(e.target as Node)) setOffen(false); };
    const taste = (e: KeyboardEvent) => { if (e.key === 'Escape') setOffen(false); };
    document.addEventListener('pointerdown', daneben);
    document.addEventListener('keydown', taste);
    return () => {
      document.removeEventListener('pointerdown', daneben);
      document.removeEventListener('keydown', taste);
    };
  }, [offen]);

  return (
    <div className="tempo" ref={ref}>
      <button aria-expanded={offen} aria-label={`Geschwindigkeit ${name(ansicht.tempo)}, ändern`} onClick={() => setOffen(!offen)}>
        <span className="pfeil" aria-hidden="true">‹</span>{name(ansicht.tempo)}
      </button>
      {offen && (
        <div className="tempo-auswahl" role="group" aria-label="Geschwindigkeit">
          {steuerung.inhalte.zeit.geschwindigkeiten.map((g) => (
            <button key={g} aria-pressed={g === ansicht.tempo} onClick={() => { steuerung.weiter(g); setOffen(false); }}>{name(g)}</button>
          ))}
        </div>
      )}
    </div>
  );
}
