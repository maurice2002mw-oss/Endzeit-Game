import { useState } from 'react';
import { arbeitstempo, freiePlaetze } from '../engine/arbeit';
import { setzePrioritaet, weiseZu } from '../engine/befehle';
import { betten, type Person } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Balken, Wahl } from './Bausteine';
import { Dialog } from './Dialog';
import type { Steuerung } from './steuerung';
import { besteFaehigkeiten, faehigkeitName, taetigkeitName, zahl } from './texte';

const PRIORITAETEN = [[0, 'Aus'], [1, 'Niedrig'], [2, 'Normal'], [3, 'Hoch']] as const;

export function Leute({ steuerung, zustand }: { steuerung: Steuerung; zustand: Zustand }) {
  const [offen, setOffen] = useState<string | null>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const person = s.personen.find((p) => p.id === offen);
  const { arbeit } = inhalte.regeln.tagesablauf;
  return (
    <>
      <p className="leise">{s.personen.length} Leute, {betten(s, inhalte)} Betten. Gearbeitet wird {arbeit.map(([von, bis]) => `von ${von} bis ${bis}`).join(' und ')} Uhr.</p>
      <ul className="karten">
        {s.personen.map((p) => (
          <li key={p.id}>
            <button className="karte person" onClick={() => setOffen(p.id)}>
              <span className="zeile"><strong>{p.name}{p.anfuehrer && ' ★'}</strong><span>{taetigkeitName(p.taetigkeit, inhalte)}{p.fest && ' (fest)'}</span></span>
              <Werte p={p} />
              <small>{besteFaehigkeiten(p, 3).map(([f, n]) => `${faehigkeitName(f)} ${n}`).join(' · ')}</small>
            </button>
          </li>
        ))}
      </ul>
      <h2>Was ist wichtig?</h2>
      <p className="leise">Die Leute verteilen sich nach Können. Hohes wird zuerst besetzt.</p>
      {inhalte.taetigkeiten.map((t) => {
        const hier = s.personen.filter((p) => p.taetigkeit === t.id).length;
        const plaetze = freiePlaetze(t, s, inhalte, zustand.minute);
        return (
          <div className="prio" key={t.id}>
            <span className="zeile"><strong>{t.name}</strong><small>{hier > 0 ? `${hier} bei der Arbeit` : plaetze > 0 ? 'Arbeit vorhanden' : 'nichts zu tun'}</small></span>
            <Wahl name={`Priorität ${t.name}`} wert={s.prioritaeten[t.id] ?? 0} werte={PRIORITAETEN} waehle={(n) => steuerung.befehl((z, i) => setzePrioritaet(z, i, t.id, n))} />
          </div>
        );
      })}
      {person && <PersonDialog steuerung={steuerung} zustand={zustand} p={person} zu={() => setOffen(null)} />}
    </>
  );
}

function Werte({ p }: { p: Person }) {
  const werte = [['Gesundheit', p.gesundheit, 50], ['Nahrung', p.nahrung, 40], ['Wasser', p.wasser, 40], ['Energie', p.energie, 20]] as const;
  return (
    <span className="werte">
      {werte.map(([name, n, grenze]) => <span key={name}><small>{name}</small><Balken wert={n / 100} warn={n < grenze} name={name} /></span>)}
    </span>
  );
}

function PersonDialog({ steuerung, zustand, p, zu }: { steuerung: Steuerung; zustand: Zustand; p: Person; zu: () => void }) {
  const { inhalte } = steuerung;
  const { bedarf } = inhalte.regeln;
  return (
    <Dialog titel={p.name} schliessen={zu} abbrechen="Schließen">
      <p>{p.anfuehrer ? 'Anführer, ' : ''}{p.alter} Jahre, {taetigkeitName(p.taetigkeit, inhalte)}</p>
      {p.ausfallBis !== null && <p className="fehler">Fällt noch {Math.ceil((p.ausfallBis - zustand.minute) / 1440)} Tage aus.</p>}
      <Werte p={p} />
      <small>Braucht am Tag etwa {zahl(bedarf.nahrungProTag * p.verbrauch, 1)} Nahrung und {zahl(bedarf.wasserProTag * p.verbrauch, 1)} l Wasser, bei schwerer Arbeit mehr.</small>
      <h3>Fähigkeiten</h3>
      <p>{besteFaehigkeiten(p, 14).map(([f, n]) => `${faehigkeitName(f)} ${n}`).join(' · ')}</p>
      <h3>Feste Aufgabe</h3>
      <button className={p.fest === null ? 'sorte gewaehlt' : 'sorte'} aria-pressed={p.fest === null} onClick={() => steuerung.befehl((z, i) => weiseZu(z, i, p.id, null))}>Entscheidet selbst</button>
      {inhalte.taetigkeiten.map((t) => (
        <button key={t.id} className={p.fest === t.id ? 'sorte gewaehlt' : 'sorte'} aria-pressed={p.fest === t.id} onClick={() => steuerung.befehl((z, i) => weiseZu(z, i, p.id, t.id))}>
          {t.name}<small>Tempo {zahl(arbeitstempo(p, t, inhalte) * 100)} %</small>
        </button>
      ))}
      <small>Gibt es dort nichts zu tun, hilft {p.name} woanders.</small>
    </Dialog>
  );
}
