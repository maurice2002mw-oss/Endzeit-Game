import { useState } from 'react';
import { fuellwert, item, menge, versorgung, type Versorgung } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Aenderung, Klappe } from './Bausteine';
import { Bilanz } from './Bilanz';
import { Dialog } from './Dialog';
import { useInfo } from './Infos';
import type { Steuerung } from './steuerung';
import { tageText, vorrat, zahl } from './texte';
import { Zeichen } from './Zeichen';

type Art = 'nahrung' | 'wasser' | 'strom';
const NAMEN: Record<Art, string> = { nahrung: 'Nahrung', wasser: 'Trinkwasser', strom: 'Strom' };
const EINHEIT: Record<Art, string> = { nahrung: '', wasser: ' l', strom: ' kWh' };

/** Vorräte in der Kopfzeile. Beim Antippen erklärt sich jede Zahl. */
export function Versorgungsleiste({ steuerung, zustand }: { steuerung: Steuerung; zustand: Zustand }) {
  const [offen, setOffen] = useState<Art | null>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const stand = { nahrung: versorgung(s, inhalte, 'nahrung', zustand.minute), wasser: versorgung(s, inhalte, 'wasser', zustand.minute) };
  return (
    <div className="versorgung">
      {(['nahrung', 'wasser'] as const).map((art) => {
        const v = stand[art];
        return (
          <button key={art} className={v.tage < inhalte.regeln.warnungTage[art] ? 'knapp' : ''} onClick={() => setOffen(art)} aria-label={`${NAMEN[art]}: ${vorrat(v.vorrat)}, reicht ${tageText(v.tage)}`}>
            <Zeichen name={art} /><strong>{vorrat(v.vorrat)}{EINHEIT[art]}</strong><Aenderung n={v.gewinn - v.verbrauch} /><small>{tageText(v.tage)}</small>
          </button>
        );
      })}
      <button onClick={() => setOffen('strom')} aria-label="Strom">
        <Zeichen name="strom" /><strong>{vorrat(menge(s, 'strom'))}</strong><Aenderung n={0} /><small>kWh</small>
      </button>
      {offen && (
        <Dialog titel={NAMEN[offen]} schliessen={() => setOffen(null)} abbrechen="Schließen">
          {offen === 'strom' ? (
            <>
              <Kennzahlen bestand={menge(s, 'strom')} gewinn={0} verbrauch={0} einheit=" kWh" />
              <p className="leise">Noch erzeugt und verbraucht hier niemand Strom. Generatoren und Stromspeicher kommen später.</p>
            </>
          ) : <Uebersicht steuerung={steuerung} zustand={zustand} art={offen} v={stand[offen]} ersterTag={s.berichte.length === 0} />}
        </Dialog>
      )}
    </div>
  );
}

function Kennzahlen({ bestand, gewinn, verbrauch, einheit }: { bestand: number; gewinn: number; verbrauch: number; einheit: string }) {
  return (
    <div className="kennzahlen">
      <div><small>Bestand</small><strong>{vorrat(bestand)}{einheit}</strong></div>
      <div><small>Gewinn</small><strong><Aenderung n={gewinn} einheit={einheit} /></strong></div>
      <div><small>Verbrauch</small><strong><Aenderung n={-verbrauch} einheit={einheit} /></strong></div>
    </div>
  );
}

function Uebersicht({ steuerung, zustand, art, v, ersterTag }: { steuerung: Steuerung; zustand: Zustand; art: 'nahrung' | 'wasser'; v: Versorgung; ersterTag: boolean }) {
  const zeige = useInfo();
  return (
    <>
      <Kennzahlen bestand={v.vorrat} gewinn={v.gewinn} verbrauch={v.verbrauch} einheit={EINHEIT[art]} />
      <table className="tabelle">
        <thead><tr><th>Art</th><th>Anzahl</th><th>{art === 'nahrung' ? 'Nahrungswert' : 'Wasserwert'}</th></tr></thead>
        <tbody>
          {v.posten.map((p) => (
            <tr key={p.id} onClick={() => zeige({ art: 'item', id: p.id })}>
              <td><button className="textknopf">{item(steuerung.inhalte, p.id).name}</button></td>
              <td>{vorrat(p.menge)} (<Aenderung n={p.mengeAenderung} />)</td>
              <td>{vorrat(p.fuellt)} (<Aenderung n={p.fuelltAenderung} />)</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td>Zusammen</td><td /><td>{vorrat(v.vorrat)} (<Aenderung n={v.gewinn - v.verbrauch} />)</td></tr></tfoot>
      </table>
      <p>Reicht für etwa <strong>{tageText(v.tage)}</strong> bei {zahl(v.bedarfProTag)}{EINHEIT[art]} Bedarf am Tag.</p>
      <Klappe titel="Gewinn und Verbrauch im Einzelnen">
        <Bilanz steuerung={steuerung} zustand={zustand} einheit={EINHEIT[art]} fehlend={v.gewinn - v.verbrauch}
          waren={Object.fromEntries(v.posten.map((p) => [p.id, fuellwert(steuerung.inhalte, p.id, art)]))} />
        <small>Angaben als {art === 'nahrung' ? 'Nahrungswert' : 'Wasserwert'}. Bei der Herstellung sind die Zutaten schon abgezogen.</small>
      </Klappe>
      <Klappe titel="Wie wird gerechnet?">
        <small>Änderungen gelten {ersterTag ? 'seit Spielbeginn' : 'für etwa die letzten 24 Stunden'}. Neuer Nachschub ist bei „Reicht für“ nicht eingerechnet, schwere Arbeit erhöht den Bedarf.
          {art === 'nahrung' ? ' Zum Verbrauch zählt auch Verdorbenes. Kochen zählt als Gewinn, weil ein Gericht mehr satt macht als seine Zutaten.' : ' Der Gewinn ist gefiltertes Wasser aus dem Brunnen.'}</small>
      </Klappe>
    </>
  );
}
