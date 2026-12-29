import { useState, useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Basis } from './Basis';
import { Dialog } from './Dialog';
import { Fenster } from './Fenster';
import { Kopfzeile } from './Kopfzeile';
import { Einwohner, type Bereich } from './Einwohner';
import { Mehr } from './Mehr';
import { Betrieb, type Betriebsreiter } from './Betrieb';
import { alsStil, Szene } from './Szene';
import type { Steuerung } from './steuerung';
import { stimmung } from './stimmung';
import { Zeichen } from './Zeichen';

const BEREICHE = [
  { id: 'basis', name: 'Basis', leer: '' },
  { id: 'karte', name: 'Karte', leer: 'Hier erkundest du später die Umgebung.' },
  { id: 'einwohner', name: 'Einwohner', leer: '' },
  { id: 'betrieb', name: 'Betrieb', leer: '' },
  { id: 'mehr', name: 'Mehr', leer: '' },
] as const;

/** So oft ändert sich das Licht. Spart Rechenzeit, der Unterschied ist nicht sichtbar. */
const LICHT_MINUTEN = 5;

export function App({ steuerung }: { steuerung: Steuerung }) {
  const ansicht = useSyncExternalStore(steuerung.abonniere, steuerung.lese);
  const [bereichId, setBereich] = useState<(typeof BEREICHE)[number]['id']>('basis');
  const [betriebReiter, setBetriebReiter] = useState<Betriebsreiter>('stationen');
  /** Führt von einem Zettel der Pinnwand dorthin, wo man ihn erledigt. */
  const gehe = (b: Bereich) => {
    if (b === 'basis' || b === 'einwohner') return setBereich(b);
    setBetriebReiter(b);
    setBereich('betrieb');
  };
  const { needRefresh: [neueVersion], updateServiceWorker } = useRegisterSW();
  const { zustand } = ansicht;

  if (ansicht.phase === 'laedt') return <main className="vollbild">Lädt …</main>;
  if (ansicht.phase === 'ladefehler' || !zustand) {
    return (
      <main className="vollbild">
        <h1>Laden nicht möglich</h1>
        <p>{ansicht.fehler}</p>
        <button className="haupt" onClick={() => location.reload()}>Erneut versuchen</button>
        <button onClick={() => void steuerung.exportiereRohdaten()}>Alten Stand als Datei sichern</button>
        <button onClick={() => steuerung.neu()}>Neues Spiel (ersetzt den alten Stand)</button>
      </main>
    );
  }

  const bereich = BEREICHE.find((b) => b.id === bereichId)!;
  const ereignis = zustand.entscheidung && steuerung.inhalte.testereignisse.find((e) => e.id === zustand.entscheidung!.id);

  const licht = stimmung(Math.floor(zustand.minute / LICHT_MINUTEN) * LICHT_MINUTEN, steuerung.inhalte.zeit);

  return (
    <div className="rahmen" style={alsStil(licht)}>
      <Fenster steuerung={steuerung} zustand={zustand}>
      {bereichId !== 'basis' && <Szene stimmung={licht} bewegt={ansicht.laeuft} />}
      <Kopfzeile steuerung={steuerung} ansicht={ansicht} zustand={zustand} />
      <main key={bereich.id} className={`inhalt bereich-${bereich.id}`}>
        {neueVersion && (
          <div className="hinweis">
            <span>Eine neue Version ist da.</span>
            <button onClick={() => void steuerung.sichere().then(async (ok) => { if (ok) await updateServiceWorker(true); })}>Laden</button>
          </div>
        )}
        {ansicht.hinweis && (
          <div className="hinweis" role="status">
            <span>{ansicht.hinweis}</span>
            <button aria-label="Hinweis schließen" onClick={() => steuerung.schliesseHinweis()}>✕</button>
          </div>
        )}
        {bereich.id === 'basis' ? <Basis steuerung={steuerung} zustand={zustand} stimmung={licht} bewegt={ansicht.laeuft} /> : (
          <div className="tafel">
            <h1>{bereich.name}</h1>
            {bereich.id === 'einwohner' && <Einwohner steuerung={steuerung} zustand={zustand} gehe={gehe} />}
            {bereich.id === 'betrieb' && <Betrieb steuerung={steuerung} zustand={zustand} reiter={betriebReiter} setReiter={setBetriebReiter} />}
            {bereich.id === 'mehr' && <Mehr steuerung={steuerung} zustand={zustand} />}
            {bereich.leer && <p className="leer">{bereich.leer}</p>}
          </div>
        )}
      </main>
      <nav className="leiste">
        {BEREICHE.map((b) => (
          <button key={b.id} aria-current={b.id === bereichId ? 'page' : undefined} onClick={() => setBereich(b.id)}>
            <Zeichen name={b.id === 'einwohner' ? 'leute' : b.id} />
            {b.name}
          </button>
        ))}
      </nav>
      {zustand.siedlung.verloren && bereichId !== 'mehr' && (
        <Dialog titel="Die Siedlung ist untergegangen">
          <p>Niemand ist mehr da, der weitermachen könnte. Ihr habt {Math.floor(zustand.minute / 1440)} Tage durchgehalten.</p>
          <button className="haupt" onClick={() => steuerung.neu()}>Neues Spiel</button>
          <button onClick={() => setBereich('mehr')}>Spielstände ansehen</button>
        </Dialog>
      )}
      {ereignis && (
        <Dialog titel={ereignis.name}>
          <p>{ereignis.text}</p>
          {ereignis.aktionen.map((a) => (
            <button key={a} className="haupt" onClick={() => steuerung.entscheide(a)}>{a}</button>
          ))}
        </Dialog>
      )}
      </Fenster>
    </div>
  );
}
