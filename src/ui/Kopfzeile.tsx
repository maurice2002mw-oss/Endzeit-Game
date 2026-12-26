import { useState } from 'react';
import { datum } from '../engine/kalender';
import type { Zustand } from '../engine/spiel';
import { Dialog } from './Dialog';
import type { Ansicht, Steuerung } from './steuerung';
import { Tempo } from './Tempo';
import { datumText, uhrzeit } from './texte';
import { Versorgungsleiste } from './Versorgungsleiste';
import { Zeichen } from './Zeichen';

export function Kopfzeile({ steuerung, ansicht, zustand }: { steuerung: Steuerung; ansicht: Ansicht; zustand: Zustand }) {
  const [offen, setOffen] = useState<'vorspulen' | 'kalender' | null>(null);
  const { inhalte } = steuerung;
  const { zeit } = inhalte;
  const d = datum(zustand.minute, zeit);
  const zu = () => setOffen(null);
  const spule = (wohin: { tage: number } | 'ereignis' | 'aufgabe') => { zu(); steuerung.spuleVor(wohin); };

  return (
    <header className="kopf">
      <div className="kopf-zeile">
      <button className="datum" onClick={() => setOffen('kalender')}>
        <strong>{uhrzeit(zustand.minute, inhalte)}</strong>
        <span><Zeichen name={d.nacht ? 'mond' : 'sonne'} />{d.nacht ? 'Nacht' : 'Tag'}</span>
        <small>{datumText(zustand.minute, inhalte)}</small>
      </button>
      <Tempo steuerung={steuerung} ansicht={ansicht} />
      <button
        className={ansicht.laeuft ? '' : 'haupt'}
        aria-label={ansicht.laeuft ? 'Pause' : 'Start'}
        onClick={() => (ansicht.laeuft ? steuerung.pausiere() : steuerung.weiter())}
      >
        <Zeichen name={ansicht.laeuft ? 'pause' : 'start'} />
      </button>
      <button aria-label="Vorspulen" onClick={() => { steuerung.pausiere(); setOffen('vorspulen'); }}><Zeichen name="vorspulen" /></button>
      </div>
      <Versorgungsleiste steuerung={steuerung} zustand={zustand} />
      {offen === 'vorspulen' && (
        <Dialog titel="Vorspulen" schliessen={zu}>
          <p>Bei Gefahr und wichtigen Ereignissen hält die Zeit immer an.</p>
          <button className="haupt" onClick={() => spule('ereignis')}>Bis zum nächsten Ereignis</button>
          <button className="haupt" onClick={() => spule('aufgabe')}>Bis etwas fertig ist</button>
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
