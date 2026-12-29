import type { Inhalte } from '../content/schema';
import { inSpanne } from '../engine/siedlung';
import type { Farbe } from './Bausteine';
import { taetigkeitName } from './texte';

const FARBEN: Record<string, string> = {
  brunnen: '#4f8fcb', kueche: '#dd8a3c', bauen: '#e3c04e', feld: '#79ab4a', werkstatt: '#9a86b8', holz: '#a8743f', stein: '#9a9a90', schlaf: '#33435f', eigenarbeit: '#f0cf5a', feier: '#cf5a4a',
};

/** Fasst gleiche Stunden zusammen: `8–12, 13–17 Uhr` */
export function stundenText(plan: string[], passt: (t: string) => boolean): string {
  const teile: string[] = [];
  for (let h = 0; h < 24; h++) {
    if (!passt(plan[h]!)) continue;
    const von = h;
    while (h < 23 && passt(plan[h + 1]!)) h++;
    teile.push(`${von}–${h + 1}`);
  }
  return teile.length > 0 ? `${teile.join(', ')} Uhr` : '';
}

/** Der Tag einer Person als Farbband. Mit `nur` ist allein diese Tätigkeit farbig. */
export function Tagesband({ plan, minute, inhalte, nur }: { plan: string[]; minute: number; inhalte: Inhalte; nur?: string }) {
  const arten = [...new Set(plan)].filter((t) => t !== 'frei' && (!nur || t === nur));
  return (
    <span className="tagesband" role="img" aria-label={arten.map((t) => `${taetigkeitName(t, inhalte)} ${stundenText(plan, (x) => x === t)}`).join('; ')}>
      {plan.map((t, h) => <i key={h} style={!nur || t === nur ? { background: FARBEN[t] } : undefined} />)}
      <b style={{ left: `${(minute % 1440) / 14.4}%` }} />
    </span>
  );
}

export function Legende({ plaene, inhalte }: { plaene: string[][]; inhalte: Inhalte }) {
  return (
    <p className="legende">
      {[...new Set(plaene.flat())].filter((t) => FARBEN[t]).map((t) => <span key={t}><i style={{ background: FARBEN[t] }} />{t === 'schlaf' ? 'Schlaf' : t === 'eigenarbeit' ? 'Eigenarbeit' : taetigkeitName(t, inhalte)}</span>)}
    </p>
  );
}
export const Stundenskala = () => <span className="stunden" aria-hidden="true"><i>0</i><i>6</i><i>12</i><i>18</i><i>24</i></span>;

/** Arbeitszeit einer Schicht über den Tag */
export function Schichtband({ arbeit, minute, farbe }: { arbeit: readonly (readonly [number, number])[]; minute: number; farbe: Farbe }) {
  return (
    <span className={`tagesband farbe-${farbe}`} aria-hidden="true">
      {Array.from({ length: 24 }, (_, h) => <i key={h} style={inSpanne(h, arbeit) ? { background: 'var(--f)' } : undefined} />)}
      <b style={{ left: `${(minute % 1440) / 14.4}%` }} />
    </span>
  );
}
