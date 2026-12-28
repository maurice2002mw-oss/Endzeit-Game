import { useCallback, useEffect, useRef, useState } from 'react';
import type { Meldung, Zustand } from '../engine/spiel';
import { ausText } from '../save/format';
import type { Platz } from '../save/speicher';
import { Dialog } from './Dialog';
import { useInfo, type Thema } from './Infos';
import { Lager } from './Lager';
import { Tagesbericht } from './Tagesbericht';
import type { PlatzInfo, Steuerung } from './steuerung';
import { datumText, meldungText, uhrzeit } from './texte';

const NAMEN: Record<Platz, string> = { auto: 'Automatisch', platz1: 'Platz 1', platz2: 'Platz 2', platz3: 'Platz 3' };
type Frage = { titel: string; text: string; ja: string; tun: () => void };

export function Mehr({ steuerung, zustand }: { steuerung: Steuerung; zustand: Zustand }) {
  const { inhalte } = steuerung;
  const [plaetze, setPlaetze] = useState<PlatzInfo[]>([]);
  const [frage, setFrage] = useState<Frage | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const datei = useRef<HTMLInputElement>(null);

  const aktualisiere = useCallback(() => steuerung.plaetze().then(setPlaetze), [steuerung]);
  useEffect(() => void aktualisiere(), [aktualisiere]);

  const speichere = (platz: Platz) => void steuerung.sichere(platz).then(aktualisiere);
  const ersetzt = 'Dein laufendes Spiel wird dadurch ersetzt. Speichere es vorher auf einem Platz, wenn du es behalten willst.';

  async function importiere(f: File) {
    setFehler(null);
    try {
      const stand = ausText(await f.text());
      setFrage({ titel: 'Datei laden?', text: ersetzt, ja: 'Laden', tun: () => steuerung.lade(stand) });
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <>
      <section><h2>Lager</h2><Lager steuerung={steuerung} zustand={zustand} /></section>
      <Tagesbericht steuerung={steuerung} zustand={zustand} />
      <section>
        <h2>Spielstände</h2>
        {plaetze.map(({ platz, stand, fehler: defekt }) => (
          <div className="platz" key={platz}>
            <div>
              <strong>{NAMEN[platz]}</strong>
              <small>
                {defekt ?? (stand
                  ? `${datumText(stand.zustand.minute, inhalte)}, ${uhrzeit(stand.zustand.minute, inhalte)} Uhr`
                  : 'leer')}
              </small>
            </div>
            {platz !== 'auto' && (
              <button
                onClick={() => stand || defekt
                  ? setFrage({ titel: `${NAMEN[platz]} überschreiben?`, text: 'Der dortige Spielstand geht verloren.', ja: 'Überschreiben', tun: () => speichere(platz) })
                  : speichere(platz)}
              >
                Speichern
              </button>
            )}
            {stand && platz !== 'auto' && (
              <button onClick={() => setFrage({ titel: `${NAMEN[platz]} laden?`, text: ersetzt, ja: 'Laden', tun: () => steuerung.lade(stand) })}>
                Laden
              </button>
            )}
          </div>
        ))}
        <div className="reihe">
          <button onClick={() => steuerung.exportiere()}>Als Datei sichern</button>
          <button onClick={() => datei.current!.click()}>Datei laden</button>
          <input
            ref={datei} type="file" accept=".json,application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importiere(f); }}
          />
        </div>
        {fehler && <p className="fehler" role="alert">{fehler}</p>}
        <button onClick={() => setFrage({ titel: 'Neues Spiel?', text: ersetzt, ja: 'Neu beginnen', tun: () => steuerung.neu() })}>
          Neues Spiel
        </button>
      </section>
      <section>
        <h2>Meldungen</h2>
        <ul className="meldungen">
          {zustand.meldungen.slice(-30).reverse().map((m, i) => (
            <li key={zustand.meldungen.length - i}>
              <small>{datumText(m.minute, inhalte)}, {uhrzeit(m.minute, inhalte)}</small>
              <Meldungstext m={m} steuerung={steuerung} zustand={zustand} />
            </li>
          ))}
        </ul>
      </section>
      {frage && (
        <Dialog titel={frage.titel} schliessen={() => setFrage(null)} abbrechen="Abbrechen">
          <p>{frage.text}</p>
          <button className="haupt" onClick={() => { setFrage(null); frage.tun(); }}>{frage.ja}</button>
        </Dialog>
      )}
    </>
  );
}

/** Führt von einer Meldung direkt zu dem, worum es geht. */
function Meldungstext({ m, steuerung, zustand }: { m: Meldung; steuerung: Steuerung; zustand: Zustand }) {
  const zeige = useInfo();
  const text = meldungText(m, steuerung.inhalte);
  const ziel = ((): Thema | null => {
    switch (m.art) {
      case 'ernte': return { art: 'item', id: 'nahrung' };
      case 'mangel': return { art: 'item', id: m.id };
      case 'zettel_erledigt': return null;
      case 'auftrag_fertig': return { art: 'rezept', id: m.id };
      case 'ausfall': case 'rueckkehr': return zustand.siedlung.personen.some((p) => p.id === m.id) ? { art: 'person', id: m.id } : null;
      case 'bau_fertig': {
        const platz = zustand.siedlung.bauplaetze.findIndex((b) => b?.art === m.id);
        return platz >= 0 ? { art: 'platz', platz } : null;
      }
      default: return null;
    }
  })();
  return ziel ? <button className="textknopf" onClick={() => zeige(ziel)}>{text}</button> : text;
}
