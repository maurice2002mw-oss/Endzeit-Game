import type { Inhalte } from '../content/schema';
import { datum } from '../engine/kalender';
import type { Meldung } from '../engine/spiel';

const zwei = (n: number) => String(n).padStart(2, '0');

export function uhrzeit(minute: number, inhalte: Inhalte): string {
  const d = datum(minute, inhalte.zeit);
  return `${zwei(d.stunde)}:${zwei(d.minute)}`;
}

export function datumText(minute: number, inhalte: Inhalte): string {
  const d = datum(minute, inhalte.zeit);
  return `${d.tag}. Tag ${d.jahreszeit}, Jahr ${d.jahr}`;
}

export function meldungText(m: Meldung, inhalte: Inhalte): string {
  const e = inhalte.testereignisse.find((t) => t.id === m.id);
  switch (m.art) {
    case 'spielstart': return 'Die Siedlung wird gegründet.';
    case 'tageswechsel': return `Tag ${m.werte.tag} beginnt.`;
    case 'testereignis': return e?.text ?? 'Vergangenes Ereignis';
    case 'entscheidung': return `${e?.name ?? 'Entscheidung'}: ${m.werte.aktion}`;
  }
}

export function dauerText(minuten: number): string {
  const tage = Math.floor(minuten / 1440);
  const stunden = Math.floor((minuten % 1440) / 60);
  const teile = [
    tage > 0 && `${tage} ${tage === 1 ? 'Tag' : 'Tage'}`,
    stunden > 0 && `${stunden} Std.`,
    `${minuten % 60} Min.`,
  ];
  return teile.filter(Boolean).join(' ');
}
