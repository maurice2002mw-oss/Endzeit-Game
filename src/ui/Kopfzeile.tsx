import { useState } from 'react';
import { datum } from '../engine/kalender';
import type { Zustand } from '../engine/spiel';
import { Dialog } from './Dialog';
import type { Ansicht, Steuerung } from './steuerung';
import { datumText, uhrzeit } from './texte';

export function Kopfzeile({ steuerung, ansicht, zustand }: { steuerung: Steuerung; ansicht: Ansicht; zustand: Zustand }) {
  const [offen, setOffen] = useState<'vorspulen' | 'kalender' | null>(null);
  const { inhalte } = steuerung;
  const { zeit } = inhalte;
  const d = datum(zustand.minute, zeit);
  const zu = () => setOffen(null);
  const spule = (wohin: { tage: number } | 'ereignis') => { zu(); steuerung.spuleVor(wohin); };

  return (
    <header className="kopf">
      <div className="kopf-zeile">
        <button className="datum" onClick={() => setOffen('kalender')}>
          <strong>{uhrzeit(zustand.minute, inhalte)}</strong>
          <span>{d.nacht ? '☾ Nacht' : '☀ Tag'}</span>
          <small>{datumText(zustand.minute, inhalte)}</small>
        </button>
        <button
          className={ansicht.laeuft ? '' : 'haupt'}
          onClick={() => (ansicht.laeuft ? steuerung.pausiere() : steuerung.weiter())}
        >
          {ansicht.laeuft ? 'Pause' : 'Start'}
        </button>
        <button onClick={() => { steuerung.pausiere(); setOffen('vorspulen'); }}>Vorspulen</button>
      </div>
      <div className="tempo" role="group" aria-label="Geschwindigkeit">
        {zeit.geschwindigkeiten.map((g) => (
          <button key={g} aria-pressed={ansicht.laeuft && g === ansicht.tempo} className={g === ansicht.tempo ? 'gewaehlt' : ''} onClick={() => steuerung.weiter(g)}>
            x{String(g).replace('.', ',')}
          </button>
        ))}
      </div>
      {offen === 'vorspulen' && (
        <Dialog titel="Vorspulen" schliessen={zu}>
          <p>Wichtige Ereignisse halten die Zeit immer an.</p>
          <button className="haupt" onClick={() => spule('ereignis')}>Bis zum nächsten Ereignis</button>
          {zeit.vorspulTage.map((t) => (
            <button key={t} onClick={() => spule({ tage: t })}>{t} {t === 1 ? 'Tag' : 'Tage'}</button>
          ))}
        </Dialog>
      )}
      {offen === 'kalender' && (
        <Dialog titel="Kalender" schliessen={zu}>
          <p>Heute ist Tag {d.tagGesamt} seit der Gründung.</p>
          <p>
            Eine Jahreszeit dauert {zeit.tageProJahreszeit} Tage, ein Jahr {zeit.tageProJahreszeit * zeit.jahreszeiten.length}.
            Tag ist von {zeit.tagAbStunde} bis {zeit.nachtAbStunde} Uhr.
          </p>
          <p>Bei x1 vergeht in einer Sekunde {zeit.minutenProSekunde} Spielminute.</p>
        </Dialog>
      )}
    </header>
  );
}
