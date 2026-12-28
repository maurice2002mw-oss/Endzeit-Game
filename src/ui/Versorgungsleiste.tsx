import { useState } from 'react';
import { naechsteErnte, proTag, tagesbilanz } from '../engine/prognose';
import { item, menge, versorgung, type Versorgung } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Aenderung, Klappe } from './Bausteine';
import { Bilanz } from './Bilanz';
import { Dialog } from './Dialog';
import { useInfo } from './Infos';
import { Pixel, warenbild } from './Pixel';
import type { Steuerung } from './steuerung';
import { tageText, vorrat, zahl } from './texte';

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
        const b = tagesbilanz(s, inhalte, art, zustand.minute);
        return (
          <button key={art} className={v.tage < inhalte.regeln.warnungTage[art] ? 'knapp' : ''} onClick={() => setOffen(art)} aria-label={`${NAMEN[art]}: ${vorrat(v.vorrat)}, reicht ${tageText(v.tage)}`}>
            <Pixel bild={art} /><strong>{vorrat(v.vorrat)}{EINHEIT[art]}</strong><Aenderung n={b.gewinn - b.verbrauch} /><small>{tageText(v.tage)}</small>
          </button>
        );
      })}
      <button onClick={() => setOffen('strom')} aria-label="Strom">
        <Pixel bild="energie" /><strong>{vorrat(menge(s, 'strom'))}</strong><Aenderung n={0} /><small>kWh</small>
      </button>
      {offen && (
        <Dialog titel={NAMEN[offen]} bild={<Pixel bild={offen === 'strom' ? 'energie' : offen} />} farbe={offen === 'strom' ? 'gelb' : offen === 'wasser' ? 'blau' : 'orange'} schliessen={() => setOffen(null)}>
          {offen === 'strom' ? (
            <>
              <Kennzahlen bestand={menge(s, 'strom')} gewinn={0} verbrauch={0} einheit=" kWh" />
              <p className="leise">Noch erzeugt und verbraucht hier niemand Strom. Generatoren und Stromspeicher kommen später.</p>
            </>
          ) : <Uebersicht steuerung={steuerung} zustand={zustand} art={offen} v={stand[offen]} />}
        </Dialog>
      )}
    </div>
  );
}

function Kennzahlen({ bestand, gewinn, verbrauch, einheit }: { bestand: number; gewinn: number; verbrauch: number; einheit: string }) {
  return (
    <div className="kennzahlen">
      <div><small>Bestand</small><strong>{vorrat(bestand)}{einheit}</strong></div>
      <div><small>Gewinn am Tag</small><strong><Aenderung n={gewinn} einheit={einheit} /></strong></div>
      <div><small>Verbrauch am Tag</small><strong><Aenderung n={-verbrauch} einheit={einheit} /></strong></div>
    </div>
  );
}

function Uebersicht({ steuerung, zustand, art, v }: { steuerung: Steuerung; zustand: Zustand; art: 'nahrung' | 'wasser'; v: Versorgung }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const b = tagesbilanz(zustand.siedlung, inhalte, art, zustand.minute);
  const ernte = art === 'nahrung' ? naechsteErnte(zustand.siedlung, inhalte, zustand.minute) : null;
  const aenderung = (id: string) => proTag(zustand.siedlung, inhalte, zustand.minute, id);
  return (
    <>
      <Kennzahlen bestand={v.vorrat} gewinn={b.gewinn} verbrauch={b.verbrauch} einheit={EINHEIT[art]} />
      <table className="tabelle">
        <thead><tr><th>Art</th><th>Anzahl</th><th>{art === 'nahrung' ? 'Nahrungswert' : 'Wasserwert'}</th></tr></thead>
        <tbody>
          {v.posten.map((p) => (
            <tr key={p.id} onClick={() => zeige({ art: 'item', id: p.id })}>
              <td><button className="textknopf mitbild"><Pixel bild={warenbild(item(inhalte, p.id))} />{item(inhalte, p.id).name}</button></td>
              <td>{vorrat(p.menge)} (<Aenderung n={aenderung(p.id)} />)</td>
              <td>{vorrat(p.fuellt)} (<Aenderung n={aenderung(p.id) * b.waren[p.id]!} />)</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td>Zusammen</td><td /><td>{vorrat(v.vorrat)} (<Aenderung n={b.gewinn - b.verbrauch} />)</td></tr></tfoot>
      </table>
      {ernte && <p>Nächste Ernte in etwa <strong>{tageText(ernte.tage)}</strong>: {zahl(ernte.menge)} Rohnahrung.{ernte.tage > v.tage && <span className="fehler"> So lange reicht der Vorrat nicht.</span>}</p>}
      <p>Ohne Nachschub reicht es für <strong>{tageText(v.tage)}</strong> bei {zahl(v.bedarfProTag)}{EINHEIT[art]} Bedarf am Tag.</p>
      <Klappe titel="Im Einzelnen" bild="bilanz" farbe="gruen">
        <Bilanz steuerung={steuerung} zustand={zustand} einheit={EINHEIT[art]} waren={b.waren} />
        <small>Angaben als {art === 'nahrung' ? 'Nahrungswert' : 'Wasserwert'}. Bei der Herstellung sind die Zutaten schon abgezogen.</small>
      </Klappe>
      <Klappe titel="Wie wird gerechnet?" bild="buch" farbe="grau">
        <small>Alle Änderungen gelten pro Tag: Das Spiel rechnet einen Tag voraus, als würdest du nichts ändern. Stellst du Arbeit, Aufträge oder Essensregeln um, ändert sich die Zahl sofort.
          {art === 'nahrung' ? ' Ernten sind auf die Wachstumstage verteilt. Kochen zählt als Gewinn, weil ein Gericht mehr satt macht als seine Zutaten.' : ' Der Gewinn ist gefiltertes Wasser. Es wird nur so viel gefiltert, wie du am Brunnen vorhalten willst.'}</small>
      </Klappe>
    </>
  );
}
