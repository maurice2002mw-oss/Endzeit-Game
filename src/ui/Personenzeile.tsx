import type { ReactNode } from 'react';
import type { Inhalte } from '../content/schema';
import type { Person } from '../engine/siedlung';
import { steckbrief } from './Person';
import { Portraet } from './Pixel';

export const Gesicht = ({ p, inhalte }: { p: Person; inhalte: Inhalte }) => <Portraet aussehen={steckbrief(p, inhalte)?.aussehen ?? {}} />;

/** Eine Person in einer Liste: Porträt, Name, ein kurzer Satz und rechts ein Wert. Überall gleich. */
export function Personenzeile({ p, inhalte, text, rechts, gewaehlt, tippe }: {
  p: Person; inhalte: Inhalte; text?: ReactNode; rechts?: ReactNode; gewaehlt?: boolean; tippe: () => void;
}) {
  return (
    <button className={gewaehlt ? 'personenzeile gewaehlt' : 'personenzeile'} aria-pressed={gewaehlt} onClick={tippe}>
      <Gesicht p={p} inhalte={inhalte} />
      <span><strong>{p.name}{p.anfuehrer && ' ★'}</strong>{text && <small>{text}</small>}</span>
      {rechts && <strong className="wert">{rechts}</strong>}
    </button>
  );
}

/** Arbeitstempo, farbig nach gut und schlecht */
export function Tempowert({ n }: { n: number }) {
  const prozent = Math.round(n * 100);
  return <span className={prozent > 100 ? 'plus' : prozent < 100 ? 'minus' : ''}>{prozent} %</span>;
}
