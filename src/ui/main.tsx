import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { bericht, inhalte } from '../content';
import { App } from './App';
import { Steuerung } from './steuerung';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/jersey-10/latin-400.css';
import './stil.css';

const wurzel = createRoot(document.getElementById('app')!);
for (const h of bericht.hinweise) if (import.meta.env.DEV) console.info(`Inhalte: ${h}`);

if (!inhalte) {
  wurzel.render(
    <main className="vollbild">
      <h1>Fehler in den Inhalten</h1>
      <ul>{bericht.fehler.map((f) => <li key={f}>{f}</li>)}</ul>
    </main>,
  );
} else {
  const steuerung = new Steuerung(inhalte);
  void steuerung.starte();
  wurzel.render(<StrictMode><App steuerung={steuerung} /></StrictMode>);
}
