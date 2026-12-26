import { useState, useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Dialog } from './Dialog';
import { Kopfzeile } from './Kopfzeile';
import { Mehr } from './Mehr';
import type { Steuerung } from './steuerung';

const BEREICHE = [
  { id: 'basis', name: 'Basis', zeichen: '⌂', leer: 'Hier entsteht deine Siedlung mit Bauplätzen und Gebäuden.' },
  { id: 'karte', name: 'Karte', zeichen: '▦', leer: 'Hier erkundest du später die Umgebung.' },
  { id: 'leute', name: 'Leute', zeichen: '☻', leer: 'Hier siehst du später deine Einwohner.' },
  { id: 'produktion', name: 'Produktion', zeichen: '⚒', leer: 'Hier steuerst du später die Herstellung.' },
  { id: 'mehr', name: 'Mehr', zeichen: '≡', leer: '' },
] as const;

export function App({ steuerung }: { steuerung: Steuerung }) {
  const ansicht = useSyncExternalStore(steuerung.abonniere, steuerung.lese);
  const [bereichId, setBereich] = useState<(typeof BEREICHE)[number]['id']>('basis');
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

  return (
    <div className="rahmen">
      <Kopfzeile steuerung={steuerung} ansicht={ansicht} zustand={zustand} />
      <main className="inhalt">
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
        <h1>{bereich.name}</h1>
        {bereich.id === 'mehr' ? <Mehr steuerung={steuerung} zustand={zustand} /> : <p className="leer">{bereich.leer}</p>}
      </main>
      <nav className="leiste">
        {BEREICHE.map((b) => (
          <button key={b.id} aria-current={b.id === bereichId ? 'page' : undefined} onClick={() => setBereich(b.id)}>
            <span aria-hidden="true">{b.zeichen}</span>
            {b.name}
          </button>
        ))}
      </nav>
      {ereignis && (
        <Dialog titel={ereignis.name}>
          <p>{ereignis.text}</p>
          {ereignis.aktionen.map((a) => (
            <button key={a} className="haupt" onClick={() => steuerung.entscheide(a)}>{a}</button>
          ))}
        </Dialog>
      )}
    </div>
  );
}
