import { useState } from 'react';
import { item, versorgung } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Dialog } from './Dialog';
import type { Steuerung } from './steuerung';
import { tageText, vorrat, zahl } from './texte';
import { Zeichen } from './Zeichen';

/** Vorräte in der Kopfzeile. Beim Antippen erklärt sich jede Zahl. */
export function Versorgungsleiste({ steuerung, zustand }: { steuerung: Steuerung; zustand: Zustand }) {
  const [offen, setOffen] = useState<'nahrung' | 'wasser' | null>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const stand = { nahrung: versorgung(s, inhalte, 'nahrung', zustand.minute), wasser: versorgung(s, inhalte, 'wasser', zustand.minute) };
  const v = offen && stand[offen];
  const einheit = offen === 'wasser' ? ' l' : '';
  return (
    <div className="versorgung">
      {(['nahrung', 'wasser'] as const).map((art) => (
        <button key={art} className={stand[art].tage < inhalte.regeln.warnungTage[art] ? 'knapp' : ''} onClick={() => setOffen(art)} aria-label={`${art === 'nahrung' ? 'Nahrung' : 'Trinkwasser'}: reicht ${tageText(stand[art].tage)}`}>
          <Zeichen name={art} /><strong>{vorrat(stand[art].vorrat)}{art === 'wasser' && ' l'}</strong><small>{tageText(stand[art].tage)}</small>
        </button>
      ))}
      {v && (
        <Dialog titel={offen === 'nahrung' ? 'Nahrung' : 'Trinkwasser'} schliessen={() => setOffen(null)} abbrechen="Schließen">
          <ul className="lager">
            {v.posten.map((p) => <li key={p.id}><span>{vorrat(p.menge)} {item(inhalte, p.id).name}</span><strong>{zahl(p.fuellt)}{einheit}</strong></li>)}
            <li><span>Zusammen</span><strong>{zahl(v.vorrat)}{einheit}</strong></li>
            <li><span>Bedarf am Tag</span><strong>{zahl(v.bedarfProTag, 1)}{einheit}</strong></li>
            <li><span>Reicht für etwa</span><strong>{tageText(v.tage)}</strong></li>
          </ul>
          <small>Neue Ernten und gefördertes Wasser sind nicht eingerechnet. Schwere Arbeit erhöht den Bedarf.
            {offen === 'nahrung' && ' Gekochte Gerichte machen aus derselben Menge etwa doppelt so viele Leute satt.'}</small>
        </Dialog>
      )}
    </div>
  );
}
