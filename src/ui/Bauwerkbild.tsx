import { useEffect, useRef } from 'react';
import { male, PLATZ, type Bau } from './bauten';
import { r, streu } from './zeichnen';

/** Dächer und Fahnen ragen über den Bauplatz hinaus. */
const HOCH = 50;

/** Einzelnes Gebäude schräg von oben, z. B. für die Bauauswahl */
export function Bauwerkbild({ art, stufe, imBau, wachstum }: Bau) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stand = wachstum === null ? null : Math.round(wachstum * 12) / 12;
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    r(c, '#6b7345', 0, 0, PLATZ + 4, HOCH);
    for (let k = 0; k < 90; k++) r(c, k % 2 ? '#7a8350' : '#5c643a', streu(k, 1, 91) * (PLATZ + 4), streu(k, 2, 91) * HOCH, 2, 1);
    male(c, { art, stufe, imBau, wachstum: stand }, 2, 13);
  }, [art, stufe, imBau, stand]);
  return <canvas ref={ref} className="bauwerk" width={PLATZ + 4} height={HOCH} aria-hidden="true" />;
}
