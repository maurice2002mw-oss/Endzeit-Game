import { useState } from 'react';
import type { Eintrag } from '../content/schema';
import { auftragHindernis } from '../engine/arbeit';
import { baueZuerst, gibAuftrag, loescheAuftrag, ziehAuftragVor } from '../engine/befehle';
import { prognose } from '../engine/prognose';
import { gebaeude, item, menge, rezept, type Auftrag, type Bauwerk } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Balken, Reiter, Stufenregler, Wahl } from './Bausteine';
import { Dialog } from './Dialog';
import { InfoKnopf, RezeptInfo, useInfo } from './Infos';
import { Pixel, taetigkeitsbild, warenbild } from './Pixel';
import { quellen, Quellenkarte } from './Quelle';
import type { Steuerung } from './steuerung';
import { hindernisText, mengenText, rezeptName, vorrat, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
const ARTEN = [['vorrat', 'Vorrat halten'], ['menge', 'Einmal'], ['dauer', 'Dauernd']] as const;

export function Betrieb({ steuerung, zustand }: Props) {
  const [reiter, setReiter] = useState<'herstellung' | 'welt' | 'projekte'>('herstellung');
  const s = zustand.siedlung;
  const projekte = s.bauplaetze.flatMap((b, i) => (b?.bau ? [{ b, i, nr: b.bau.nr }] : [])).sort((x, y) => x.nr - y.nr);
  return (
    <>
      <Reiter name="Betrieb" wert={reiter} waehle={setReiter} werte={[['herstellung', 'Herstellung'], ['welt', 'Welt'], ['projekte', `Projekte${projekte.length > 0 ? ` (${projekte.length})` : ''}`]]} />
      {reiter === 'herstellung' && <Herstellung steuerung={steuerung} zustand={zustand} />}
      {reiter === 'welt' && <p className="leer">Hier siehst du später alles, was draußen läuft: Erkundungen, Durchsuchungen, Kämpfe und Transporte. Das kommt mit der Karte.</p>}
      {reiter === 'projekte' && <Projekte steuerung={steuerung} zustand={zustand} liste={projekte} />}
    </>
  );
}

/** Aufträge einer Station. Steht im Bereich „Betrieb“ und im Fenster des Gebäudes. */
export function Auftraege({ steuerung, zustand, station }: Props & { station: string }) {
  const [neu, setNeu] = useState(false);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const auftraege = s.auftraege.filter((a) => rezept(inhalte, a.rezept).station === station);
  return (
    <>
      {auftraege.length === 0 && s.bauplaetze.some((b) => b?.art === station && b.stufe > 0) && <p className="fehler">Kein Auftrag. Hier wird nichts hergestellt.</p>}
      {auftraege.map((a, i) => <Zeile key={a.nr} steuerung={steuerung} zustand={zustand} a={a} erster={i === 0} />)}
      <button className="breit" onClick={() => setNeu(true)}>Neuer Auftrag</button>
      {neu && <AuftragDialog steuerung={steuerung} zustand={zustand} station={station} zu={() => setNeu(false)} />}
    </>
  );
}

/** Nur was in diesem Moment läuft. Alles andere steht bei den Gebäuden und Aufträgen. */
function Herstellung({ steuerung, zustand }: Props) {
  const [auftraege, setAuftraege] = useState(false);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const herstellend = inhalte.taetigkeiten.filter((t) => t.art !== 'bauen');
  const laufend = herstellend.flatMap((t) => quellen(t, steuerung, zustand)).filter((q) => q.leute.length > 0);
  const stationen = herstellend.flatMap((t) => (t.gebaeude && inhalte.rezepte.some((r) => r.station === t.gebaeude) ? [{ t, station: t.gebaeude }] : []));
  return (
    <>
      <button className="kachel breit" onClick={() => setAuftraege(true)}><Pixel bild="zettel" /><span>Aufträge<small>{s.auftraege.length === 0 ? 'noch keine' : `${s.auftraege.length} für ${stationen.map((x) => gebaeude(inhalte, x.station).name).join(' und ')}`}</small></span></button>
      {laufend.length === 0 && <p className="leise">{naechste(steuerung, zustand)}</p>}
      <div className="quellen">{laufend.map((q) => <Quellenkarte key={`${q.t.id}${q.platz ?? ''}`} steuerung={steuerung} zustand={zustand} quelle={q} />)}</div>
      {auftraege && (
        <Dialog titel="Aufträge" bild={<Pixel bild="zettel" />} farbe="orange" schliessen={() => setAuftraege(false)}>
          {stationen.map(({ t, station }) => (
            <Abschnitt key={station} titel={gebaeude(inhalte, station).name} bild={taetigkeitsbild(t.id)} farbe={t.id === 'kueche' ? 'orange' : 'lila'}>
              {!s.bauplaetze.some((b) => b?.art === station && b.stufe > 0) && <p className="leise">Steht noch nicht. Aufträge kannst du schon geben.</p>}
              <Auftraege steuerung={steuerung} zustand={zustand} station={station} />
            </Abschnitt>
          ))}
        </Dialog>
      )}
    </>
  );
}

/** Wann und womit die Arbeit weitergeht. */
function naechste({ inhalte }: Steuerung, z: Zustand): string {
  const { plan } = prognose(z.siedlung, inhalte, z.minute);
  const jetzt = Math.floor((z.minute % 1440) / 60);
  for (let n = 1; n <= 24; n++) {
    const h = (jetzt + n) % 24;
    const was = inhalte.taetigkeiten.filter((t) => t.art !== 'bauen' && Object.values(plan).some((p) => p[h] === t.id)).map((t) => t.name);
    if (was.length > 0) return `Gerade läuft nichts. Um ${h} Uhr geht es weiter: ${was.join(', ')}.`;
  }
  return 'Gerade läuft nichts, und für heute ist nichts geplant.';
}

function Projekte({ steuerung, zustand, liste }: Props & { liste: { b: Bauwerk; i: number }[] }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const leute = zustand.siedlung.personen.filter((p) => inhalte.taetigkeiten.some((t) => t.art === 'bauen' && t.id === p.taetigkeit)).map((p) => p.name);
  return (
    <>
      <div className="titelzeile"><span className="leise">{liste.length > 0 ? 'Von oben nach unten' : 'Gerade wird nichts gebaut oder ausgebaut.'}</span><InfoKnopf id="bauen" name="Bauen" /></div>
      <ul className="karten">
        {liste.map(({ b, i }, n) => {
          const stunden = inhalte.regeln.bau.stufen[b.stufe]!.arbeitsstunden;
          return (
            <li key={i}>
              <button className="karte" onClick={() => zeige({ art: 'platz', platz: i })}>
                <span className="zeile"><strong>{gebaeude(inhalte, b.art).name}</strong><small>{b.stufe === 0 ? 'Neubau' : `Ausbau auf Stufe ${b.stufe + 1}`}</small></span>
                <Balken wert={b.bau!.erledigt / stunden} name="Baufortschritt" />
                <small>Noch {zahl(Math.max(1, Math.ceil(stunden - b.bau!.erledigt)))} Arbeitsstunden. {n > 0 ? 'Wartet.' : leute.length > 0 ? `Am Bau: ${leute.join(', ')}.` : 'Gerade baut niemand.'}</small>
              </button>
              {n > 0 && <button className="breit" onClick={() => steuerung.befehl((z) => baueZuerst(z, i))}>Zuerst bauen</button>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Zeile({ steuerung, zustand, a, erster }: Props & { a: Auftrag; erster: boolean }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const r = rezept(inhalte, a.rezept);
  const werk = s.bauplaetze.find((b) => b?.werk?.auftrag === a.nr)?.werk;
  const h = auftragHindernis(a, s, inhalte);
  const name = rezeptName(a.rezept, inhalte);
  const ziel = a.art === 'dauer' ? 'dauernd' : a.art === 'menge' ? `${a.erledigt} von ${a.menge} fertig` : `${vorrat(menge(s, r.ergebnis))} von ${a.menge} auf Lager`;
  return (
    <div className="platz">
      <Pixel bild={warenbild(item(inhalte, r.ergebnis))} />
      <button className="textknopf" onClick={() => zeige({ art: 'rezept', id: a.rezept })}>
        <strong>{name}</strong>
        <small>{ziel}</small>
        {werk ? <Balken wert={1 - werk.rest / r.arbeitsstunden} name="Fortschritt" />
          : <small className={h && h.art !== 'erfuellt' ? 'fehler' : ''}>{h ? hindernisText(h, inhalte) : 'Wartet auf eine freie Person.'}</small>}
      </button>
      {!erster && <button aria-label={`${name} vorziehen`} onClick={() => steuerung.befehl((z, i) => ziehAuftragVor(z, i, a.nr))}>↑</button>}
      <button aria-label={`${name} löschen`} onClick={() => steuerung.befehl((z) => loescheAuftrag(z, a.nr))}>✕</button>
    </div>
  );
}

function AuftragDialog({ steuerung, zustand, station, zu }: Props & { station: string; zu: () => void }) {
  const [r, setR] = useState<Eintrag<'rezepte'> | null>(null);
  const [art, setArt] = useState<Auftrag['art']>('vorrat');
  const [anzahl, setAnzahl] = useState(0);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const stufe = Math.max(1, ...s.bauplaetze.map((b) => (b?.art === station ? b.stufe : 0)));

  if (r) {
    return (
      <Dialog titel={rezeptName(r.id, inhalte)} bild={<Pixel bild={warenbild(item(inhalte, r.ergebnis))} />} farbe="orange" schliessen={() => setR(null)} ganzZu={zu}>
        <RezeptInfo steuerung={steuerung} zustand={zustand} id={r.id} />
        <Wahl name="Art des Auftrags" wert={art} werte={ARTEN} waehle={setArt} />
        {art !== 'dauer' && <Stufenregler name="Menge" wert={anzahl} schritt={Math.max(r.menge, 5)} min={r.menge} setze={setAnzahl} />}
        <small>{art === 'vorrat' ? 'Es wird nachproduziert, sobald weniger auf Lager ist.' : art === 'menge' ? 'Danach endet der Auftrag.' : 'Läuft, solange Zutaten da sind.'}</small>
        <button className="haupt" onClick={() => { zu(); steuerung.befehl((z, i) => gibAuftrag(z, i, r.id, art, anzahl)); }}>Auftrag geben</button>
      </Dialog>
    );
  }
  return (
    <Dialog titel="Was soll hergestellt werden?" bild={<Pixel bild="zettel" />} farbe="orange" schliessen={zu}>
      {inhalte.rezepte.filter((x) => x.station === station && !x.forschung && x.groesse <= inhalte.regeln.bau.maxStufe).map((x) => (
        <button key={x.id} className="sorte rezept" disabled={x.groesse > stufe} onClick={() => { setR(x); setAnzahl(Math.max(x.menge, 10)); }}>
          <Pixel bild={warenbild(item(inhalte, x.ergebnis))} />
          <span>{rezeptName(x.id, inhalte)}<small>{mengenText(x.zutaten, inhalte)} → {mengenText({ [x.ergebnis]: x.menge }, inhalte)}{x.groesse > stufe && `, braucht Stufe ${x.groesse}`}</small></span>
        </button>
      ))}
    </Dialog>
  );
}
