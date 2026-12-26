import { useState } from 'react';
import { baustelle, ernteMenge, gebaeudeHindernis, type Hindernis } from '../engine/arbeit';
import * as befehl from '../engine/befehle';
import { betten, gebaeude, gebaeudewert, menge, type Bauwerk } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Balken, Klappe, Stufenregler } from './Bausteine';
import { Bauwerkbild } from './Bauwerkbild';
import { Dialog } from './Dialog';
import { Waren } from './Infos';
import { Lager } from './Lager';
import type { Steuerung } from './steuerung';
import { bauhindernisText, hindernisText, mengenText, tageText, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };

/** Nur was der Spieler ändern sollte, bekommt ein Ausrufezeichen. */
export const istProblem = (h: Hindernis | null) => h !== null && h.art !== 'erfuellt' && h.art !== 'winter';

export function Basis({ steuerung, zustand }: Props) {
  const [offen, setOffen] = useState<number | null>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  return (
    <>
      <div className="bauplaetze">
        {s.bauplaetze.map((b, i) => {
          if (!b) return <button key={i} className="bauplatz leerer-platz" aria-label={`Freier Bauplatz ${i + 1}`} onClick={() => setOffen(i)}><span>+</span></button>;
          const name = gebaeude(inhalte, b.art).name.split(' und ')[0]!.replace(/(?<=.)gebäude/, '\u00ADgebäude'); // Trennstelle für schmale Handys
          const h = b.stufe > 0 && arbeitet(b, inhalte) ? gebaeudeHindernis(b, s, inhalte, zustand.minute) : null;
          const anteil = b.bau ? b.bau.erledigt / inhalte.regeln.bau.stufen[b.stufe]!.arbeitsstunden : b.anbau?.fortschritt;
          return (
            <button key={i} className="bauplatz" onClick={() => setOffen(i)}>
              <Bauwerkbild art={b.art} stufe={b.stufe} imBau={b.bau !== null} wachstum={b.anbau ? b.anbau.fortschritt : null} />
              {istProblem(h) && <b className="problem" aria-label="Problem">!</b>}
              <span className="schild">{name}{b.stufe > 1 && ` ${b.stufe}`}{anteil !== undefined && <Balken wert={anteil} name="Fortschritt" />}</span>
            </button>
          );
        })}
      </div>
      {offen !== null && (s.bauplaetze[offen]
        ? <BauwerkDialog steuerung={steuerung} zustand={zustand} platz={offen} b={s.bauplaetze[offen]} zu={() => setOffen(null)} />
        : <BauDialog steuerung={steuerung} zustand={zustand} platz={offen} zu={() => setOffen(null)} />)}
    </>
  );
}

const arbeitet = (b: Bauwerk, inhalte: Steuerung['inhalte']) => gebaeude(inhalte, b.art).arbeitsplaetze > 0;

function BauDialog({ steuerung, zustand, platz, zu }: Props & { platz: number; zu: () => void }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  return (
    <Dialog titel="Was soll hier gebaut werden?" schliessen={zu}>
      <ul className="karten">
        {inhalte.regeln.bau.verfuegbar.map((art) => {
          const h = befehl.bauhindernis(s, inhalte, art);
          const vorhanden = s.bauplaetze.filter((b) => b?.art === art).length;
          return (
            <li key={art} className="karte bauwahl">
              <Bauwerkbild art={art} stufe={1} imBau={false} wachstum={art === 'feld' ? 0.8 : null} />
              <div>
                <strong>{gebaeude(inhalte, art).name}</strong>{vorhanden > 0 && <small> ({vorhanden} vorhanden)</small>}
                <p>{nutzen(art, 1, inhalte)}</p>
                {h && <small className="fehler">{bauhindernisText(h, inhalte)}</small>}
              </div>
              <Waren mengen={befehl.baukosten(inhalte, art, 1)} inhalte={inhalte} lager={s.lager} />
              <button className="haupt" disabled={h !== null} onClick={() => { zu(); steuerung.befehl((z, i) => befehl.baue(z, i, platz, art)); }}>Bauen</button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

/** Was ein Gebäude auf einer Stufe leistet, aus den Inhaltsdaten abgeleitet. */
function nutzen(art: string, stufe: number, inhalte: Steuerung['inhalte']): string {
  const w = (name: string) => gebaeudewert(inhalte, art, stufe, name);
  const teile = [
    w('lager_kg') > 0 && `Lager für ${zahl(w('lager_kg'))} kg`,
    w('betten') > 0 && `${w('betten')} Betten`,
    w('flaeche_m2') > 0 && `${zahl(w('flaeche_m2'))} m² Anbaufläche`,
    w('wasser_tag') > 0 && `rund ${zahl(w('wasser_tag'))} l Schmutzwasser am Tag, filtert bis zu ${zahl(w('filter_tag'))} l`,
    art === inhalte.regeln.bau.hauptgebaeude && `${inhalte.regeln.bau.stufen[stufe - 1]!.bauplaetze} Bauplätze, andere Gebäude bis Stufe ${stufe}`,
  ].filter(Boolean);
  if (teile.length > 0) return `${teile.join(', ')}.`;
  return stufe === 1 ? `${gebaeude(inhalte, art).funktion}.` : `Arbeitet ${zahl((inhalte.regeln.bau.stufen[stufe - 1]!.leistung - 1) * 100)} % schneller.`;
}

export function BauwerkDialog({ steuerung, zustand, platz, b, zu }: Props & { platz: number; b: Bauwerk; zu: () => void }) {
  const [abriss, setAbriss] = useState(false);
  const { inhalte } = steuerung;
  const { bau } = inhalte.regeln;
  const s = zustand.siedlung;
  const g = gebaeude(inhalte, b.art);
  const leute = s.personen.filter((p) => inhalte.taetigkeiten.some((t) => t.id === p.taetigkeit && t.gebaeude === b.art));
  const h = b.stufe > 0 && arbeitet(b, inhalte) ? gebaeudeHindernis(b, s, inhalte, zustand.minute) : null;
  const ziel = b.stufe + 1;
  const ausbau = befehl.bauhindernis(s, inhalte, b.art, b);
  const zurueck = mengenText(befehl.abrissErtrag(s, inhalte, b), inhalte);

  if (abriss) {
    return (
      <Dialog titel={`${g.name} abreißen?`} schliessen={() => setAbriss(false)}>
        <p>Du bekommst zurück: {zurueck || 'nichts'}.</p>
        <button className="haupt" onClick={() => { zu(); steuerung.befehl((z, i) => befehl.reisseAb(z, i, platz)); }}>Abreißen</button>
      </Dialog>
    );
  }
  return (
    <Dialog titel={b.stufe > 0 ? `${g.name}, Stufe ${b.stufe}` : `${g.name} (Baustelle)`} schliessen={zu} abbrechen="Schließen">
      {b.stufe > 0 && <p>{nutzen(b.art, b.stufe, inhalte)}</p>}
      {leute.length > 0 && <p>Hier arbeiten gerade: {leute.map((p) => p.name).join(', ')}.</p>}
      {h && <p className={istProblem(h) ? 'fehler' : 'leise'}>{hindernisText(h, inhalte)}</p>}

      {b.bau && (
        <div className="karte">
          <strong>{b.stufe > 0 ? `Ausbau auf Stufe ${ziel}` : 'Wird gebaut'}</strong>
          <Balken wert={b.bau.erledigt / bau.stufen[b.stufe]!.arbeitsstunden} name="Baufortschritt" />
          <small>{zahl(b.bau.erledigt)} von {bau.stufen[b.stufe]!.arbeitsstunden} Arbeitsstunden{baustelle(s) !== b && ', wartet auf eine andere Baustelle'}</small>
          <button onClick={() => { if (b.stufe === 0) zu(); steuerung.befehl((z, i) => befehl.brichBauAb(z, i, platz)); }}>Bau abbrechen</button>
        </div>
      )}

      {b.anbau && b.stufe > 0 && (
        <>
          <h3>Anbau</h3>
          <p><Balken wert={b.anbau.fortschritt} name="Wachstum" /> {zahl(b.anbau.fortschritt * 100)} % gewachsen, Ernte: {zahl(ernteMenge(b, inhalte, zustand.minute))} Rohnahrung</p>
          {inhalte.anbau.map((a) => (
            <button key={a.id} aria-pressed={a.id === b.anbau!.sorte} className={a.id === b.anbau!.sorte ? 'sorte gewaehlt' : 'sorte'} onClick={() => steuerung.befehl((z, i) => befehl.waehleSorte(z, i, platz, a.id))}>
              {a.name}<small>{tageText(a.tage)}, {zahl(a.nahrung_m2, 1)} Rohnahrung und {a.wasser_m2} l je m²</small>
            </button>
          ))}
          <small>Beim Wechsel der Sorte geht das bisherige Wachstum verloren.</small>
        </>
      )}

      {gebaeudewert(inhalte, b.art, b.stufe, 'filter_tag') > 0 && (
        <>
          <h3>Trinkwasser vorhalten</h3>
          <Stufenregler name="Trinkwasser vorhalten" wert={s.trinkwasserZiel} schritt={25} min={0} einheit=" l" setze={(n) => steuerung.befehl((z) => befehl.setzeTrinkwasserZiel(z, n))} />
          <small>Im Lager: {zahl(menge(s, 'wasser'))} l Trinkwasser, {zahl(menge(s, 'schmutzwasser'))} l Schmutzwasser. Trinkwasser geht vor, der Rest ist für Felder und Produktion.</small>
        </>
      )}
      {gebaeudewert(inhalte, b.art, b.stufe, 'lager_kg') > 0 && <Klappe titel="Lager ansehen"><Lager steuerung={steuerung} zustand={zustand} /></Klappe>}
      {gebaeudewert(inhalte, b.art, b.stufe, 'betten') > 0 && <p>Betten in der Siedlung: {betten(s, inhalte)} für {s.personen.length} Leute.</p>}

      {!b.bau && ziel <= bau.maxStufe && (
        <div className="karte">
          <strong>Ausbau auf Stufe {ziel}</strong>
          <p>{nutzen(b.art, ziel, inhalte)}</p>
          <Waren mengen={befehl.baukosten(inhalte, b.art, ziel)} inhalte={inhalte} lager={s.lager} />
          <small>{bau.stufen[ziel - 1]!.arbeitsstunden} Arbeitsstunden. Währenddessen halbe Leistung.</small>
          {ausbau && <small className="fehler">{bauhindernisText(ausbau, inhalte)}</small>}
          <button className="haupt" disabled={ausbau !== null} onClick={() => steuerung.befehl((z, i) => befehl.baueAus(z, i, platz))}>Ausbauen</button>
        </div>
      )}
      {b.art !== bau.hauptgebaeude && b.stufe > 0 && <button onClick={() => setAbriss(true)}>Abreißen</button>}
    </Dialog>
  );
}
