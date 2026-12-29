import { useState } from 'react';
import type { Eintrag } from '../content/schema';
import { legeAb, nimmAn } from '../engine/befehle';
import { pinnwand, type Zettel } from '../engine/pinnwand';
import { betten } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Schichten } from './Arbeit';
import { Abschnitt, Balken, Reiter } from './Bausteine';
import { Ereignisse } from './Ereignisse';
import { Dialog } from './Dialog';
import { Essensregeln } from './Essensregeln';
import { InfoKnopf, useInfo } from './Infos';
import { FAEHIGKEITEN, steckbrief, werte } from './Person';
import { faehigkeitsbild, Pixel, Portraet, taetigkeitsbild } from './Pixel';
import type { Steuerung } from './steuerung';
import { faehigkeitName, meldungText, taetigkeitName, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
export type Bereich = Eintrag<'pinnwand'>['bereich'];

/** Alles, was die Leute betrifft. Was sie herstellen und bauen, steht unter „Betrieb“. */
export function Einwohner({ steuerung, zustand, gehe }: Props & { gehe: (b: Bereich) => void }) {
  const [reiter, setReiter] = useState<'uebersicht' | 'schichten' | 'pinnwand' | 'ereignisse'>('uebersicht');
  const [essen, setEssen] = useState(false);
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const zettel = pinnwand(zustand, inhalte);
  const neu = zettel.filter((x) => !x.angenommen).length;
  return (
    <>
      <Reiter name="Einwohner" wert={reiter} waehle={setReiter} werte={[['uebersicht', 'Übersicht'], ['schichten', 'Schichten'], ['pinnwand', 'Pinnwand', neu], ['ereignisse', 'Ereignisse', s.belohnung ? 1 : 0]]} />
      {reiter === 'uebersicht' && (
        <>
          <div className="kopfkacheln">
            <span className="kachel"><Pixel bild="person" /><span>{s.personen.length} Leute<small>{betten(s, inhalte)} Betten</small></span></span>
            <button className="kachel" onClick={() => setEssen(true)}><Pixel bild="gericht" /><span>Essensregeln<small>für alle</small></span></button>
          </div>
          <ul className="karten">
            {s.personen.map((p) => (
              <li key={p.id}>
                <button className="karte person" onClick={() => zeige({ art: 'person', id: p.id })}>
                  <Portraet aussehen={steckbrief(p, inhalte)?.aussehen ?? {}} />
                  <span className="person-text">
                    <span className="zeile"><strong>{p.name}{p.anfuehrer && ' ★'}</strong><span className="mitbild"><Pixel bild={taetigkeitsbild(p.taetigkeit)} />{taetigkeitName(p.taetigkeit, inhalte)}</span></span>
                    <span className="werte">{werte(p).map((w) => <span key={w.id}><Pixel bild={w.bild} /><Balken wert={w.n / 100} warn={w.n < w.grenze} name={w.name} farbe={w.farbe} /></span>)}</span>
                  </span>
                  <span className="faehigkeitszahlen">
                    {FAEHIGKEITEN.map((f) => <span key={f} className={p.faehigkeiten[f] ? '' : 'null'} role="img" aria-label={`${faehigkeitName(f)} ${zahl(p.faehigkeiten[f] ?? 0, 1)}`}><Pixel bild={faehigkeitsbild(f)} />{Math.floor(p.faehigkeiten[f] ?? 0)}</span>)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {reiter === 'ereignisse' && <Ereignisse steuerung={steuerung} zustand={zustand} />}
      {reiter === 'schichten' && <Schichten steuerung={steuerung} zustand={zustand} />}
      {reiter === 'pinnwand' && <Pinnwand steuerung={steuerung} zustand={zustand} zettel={zettel} gehe={(b) => (b === 'einwohner' ? setReiter('schichten') : gehe(b))} />}
      {essen && (
        <Dialog titel="Essensregeln für alle" bild={<Pixel bild="gericht" />} farbe="orange" schliessen={() => setEssen(false)}>
          <Essensregeln steuerung={steuerung} zustand={zustand} p={null} />
          {s.personen.some((p) => p.regel) && <small>Eigene Regeln haben: {s.personen.filter((p) => p.regel).map((p) => p.name).join(', ')}.</small>}
        </Dialog>
      )}
    </>
  );
}

const ZIEL: Record<Bereich, string> = { basis: 'Zur Basis', einwohner: 'Zu den Schichten', stationen: 'Zu den Stationen', lager: 'Zum Lager' };
const her = (wort: 'vor' | 'seit', minuten: number) => {
  const tage = Math.floor(minuten / 1440);
  return tage < 1 ? (wort === 'seit' ? 'seit heute' : 'heute') : `${wort} ${tage} ${tage === 1 ? 'Tag' : 'Tagen'}`;
};
const schluessel = (x: Zettel) => `${x.eintrag.id}:${x.person?.id ?? ''}`;

function Pinnwand({ steuerung, zustand, zettel, gehe }: Props & { zettel: Zettel[]; gehe: (b: Bereich) => void }) {
  const [offenId, setOffen] = useState<string | null>(null);
  const zeige = useInfo();
  const offen = zettel.find((x) => schluessel(x) === offenId);
  const zu = () => setOffen(null);
  const liste = (teil: Zettel[], leer: string) => (teil.length === 0 ? <p className="leise">{leer}</p> : (
    <div className="zettel">
      {teil.map((x) => (
        <button key={schluessel(x)} className={x.eintrag.art} onClick={() => setOffen(schluessel(x))}>
          {x.eintrag.titel}
          <small>{x.person ? x.person.name : 'Aufgabe'}{x.angenommen && `, ${her('seit', zustand.minute - x.angenommen.seit)}`}</small>
        </button>
      ))}
    </div>
  ));
  const wer = offen?.person?.id ?? null;
  const erledigt = zustand.meldungen.filter((m) => m.art === 'zettel_erledigt').slice(-5).reverse();
  return (
    <>
      <Abschnitt titel="Angenommen" bild="zettel" farbe="gruen" rechts={<InfoKnopf id="pinnwand" name="Pinnwand" />}>
        {liste(zettel.filter((x) => x.angenommen), 'Du hast gerade nichts angenommen.')}
      </Abschnitt>
      <Abschnitt titel="Neue Aufgaben" bild="bau" farbe="orange">
        {liste(zettel.filter((x) => !x.angenommen && !x.person), 'Keine neuen Aufgaben.')}
      </Abschnitt>
      <Abschnitt titel="Neue Wünsche" bild="umgang" farbe="blau">
        {liste(zettel.filter((x) => !x.angenommen && x.person), 'Niemand hat gerade einen neuen Wunsch.')}
      </Abschnitt>
      {erledigt.length > 0 && (
        <Abschnitt titel="Zuletzt erledigt" bild="gesundheit" farbe="grau">
          <ul className="erledigt">{erledigt.map((m) => <li key={`${m.minute}${m.id}${m.werte.name ?? ''}`}>✓ {meldungText(m, steuerung.inhalte)} <small>{her('vor', zustand.minute - m.minute)}</small></li>)}</ul>
        </Abschnitt>
      )}
      {offen && (
        <Dialog titel={offen.person ? `Wunsch von ${offen.person.name}` : offen.eintrag.titel} bild={<Pixel bild="zettel" />} farbe={offen.angenommen ? 'gruen' : 'orange'} schliessen={zu}>
          {offen.person && <p>„{offen.eintrag.titel}“</p>}
          <p>{offen.eintrag.text}</p>
          {offen.angenommen
            ? <p className="plus">Angenommen. {offen.person ? `Erfüllst du den Wunsch, steigt die Moral von ${offen.person.name}.` : 'Schaffst du das, steigt die Moral von allen etwas.'} Sobald es erledigt ist, steht es unten auf der Pinnwand.</p>
            : <button className="haupt" onClick={() => { zu(); steuerung.befehl((z, i) => nimmAn(z, i, offen.eintrag.id, wer)); }}>Annehmen</button>}
          {offen.person && <button onClick={() => { zu(); zeige({ art: 'person', id: offen.person!.id }); }}>{offen.person.name} ansehen</button>}
          {!(offen.person && offen.eintrag.bereich === 'einwohner') && <button onClick={() => { zu(); gehe(offen.eintrag.bereich); }}>{ZIEL[offen.eintrag.bereich]}</button>}
          {offen.angenommen && <button onClick={() => { zu(); steuerung.befehl((z) => legeAb(z, offen.eintrag.id, wer)); }}>Doch nicht annehmen</button>}
        </Dialog>
      )}
    </>
  );
}
