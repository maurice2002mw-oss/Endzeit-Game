import { useEffect, useRef, type MouseEvent } from 'react';
import type { Stift } from './zeichnen';

/** Bildschirmpunkte je Bildpunkt */
export const KORN = 2;
/** Bewegtes wird etwa 12-mal je Sekunde gezeichnet. Das passt zur Pixeloptik und spart Akku. */
const TAKT_MS = 80;

/** Zeichenfläche in groben Pixeln. `male` bekommt die Laufzeit in Sekunden, sie steht mit der Uhr. */
export function Leinwand({ male, bewegt, klasse, tippe }: {
  male: (c: Stift, b: number, h: number, zeit: number, vergangen: number) => void; bewegt: boolean; klasse: string; tippe?: (x: number, y: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const zeit = useRef(0);
  const zeichne = useRef(male);
  zeichne.current = male;
  const zeige = (vergangen: number) => {
    const flaeche = ref.current;
    const c = flaeche?.getContext('2d');
    if (!flaeche || !c) return;
    const b = Math.max(1, Math.ceil(flaeche.clientWidth / KORN));
    const h = Math.max(1, Math.ceil(flaeche.clientHeight / KORN));
    if (flaeche.width !== b || flaeche.height !== h) { flaeche.width = b; flaeche.height = h; }
    zeit.current += vergangen;
    zeichne.current(c, b, h, zeit.current, vergangen);
  };
  useEffect(() => {
    const beobachter = new ResizeObserver(() => zeige(0));
    beobachter.observe(ref.current!);
    return () => beobachter.disconnect();
  }, []);
  // Im Stillstand genügt ein Bild je Änderung.
  useEffect(() => { if (!bewegt) zeige(0); });
  useEffect(() => {
    if (!bewegt) return;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let letzte = performance.now();
    let id = requestAnimationFrame(function bild(jetzt) {
      if (jetzt - letzte >= TAKT_MS) { zeige(ruhig ? 0 : Math.min(0.25, (jetzt - letzte) / 1000)); letzte = jetzt; }
      id = requestAnimationFrame(bild);
    });
    return () => cancelAnimationFrame(id);
  }, [bewegt]);
  const beiTipp = (e: MouseEvent) => {
    const rand = ref.current!.getBoundingClientRect();
    tippe?.((e.clientX - rand.left) / KORN, (e.clientY - rand.top) / KORN);
  };
  return <canvas ref={ref} className={klasse} aria-hidden="true" onClick={tippe && beiTipp} />;
}
