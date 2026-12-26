import { useState } from 'react';
import type { Mengen } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Waren } from './Infos';
import type { Steuerung } from './steuerung';
import { meldungText, uhrzeit, zahl } from './texte';

export function Tagesbericht({ steuerung, zustand }: { steuerung: Steuerung; zustand: Zustand }) {
  const [zurueck, setZurueck] = useState(0);
  const { inhalte } = steuerung;
  const { berichte } = zustand.siedlung;
  const b = berichte.at(-1 - zurueck);
  if (!b) return <section><h2>Tagesbericht</h2><p className="leise">Der erste Bericht kommt um Mitternacht.</p></section>;
  const liste = (m: Mengen) => {
    const teile = Object.entries(m).filter(([, n]) => n >= 0.5).sort((x, y) => y[1] - x[1]).map(([id, n]) => [id, Math.round(n)]);
    return teile.length > 0 ? <Waren mengen={Object.fromEntries(teile)} inhalte={inhalte} /> : 'nichts';
  };
  const passiert = zustand.meldungen.filter((m) => m.art !== 'tageswechsel' && m.minute >= (b.tag - 1) * 1440 && m.minute < b.tag * 1440);
  return (
    <section>
      <h2>Tagesbericht, Tag {b.tag}</h2>
      <dl className="bericht">
        <dt>Dazugekommen</dt><dd>{liste(b.erzeugt)}</dd>
        <dt>Verbraucht</dt><dd>{liste(b.verbraucht)}</dd>
        <dt>Verdorben</dt><dd>{liste(b.verdorben)}</dd>
        <dt>Vorrat am Abend</dt><dd>{zahl(b.vorrat.nahrung)} Nahrung, {zahl(b.vorrat.wasser)} l Wasser für {b.leute} Leute</dd>
        {passiert.length > 0 && <><dt>Ereignisse</dt>{passiert.map((m, i) => <dd key={i}>{uhrzeit(m.minute, inhalte)} {meldungText(m, inhalte)}</dd>)}</>}
      </dl>
      <div className="reihe">
        <button disabled={zurueck >= berichte.length - 1} onClick={() => setZurueck(zurueck + 1)}>Tag davor</button>
        <button disabled={zurueck === 0} onClick={() => setZurueck(zurueck - 1)}>Tag danach</button>
      </div>
    </section>
  );
}
