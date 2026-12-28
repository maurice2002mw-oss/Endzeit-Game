import { useState } from 'react';
import type { Eintrag } from '../content/schema';
import { auftragHindernis } from '../engine/arbeit';
import { aendereAuftrag, baueZuerst, gibAuftrag, loescheAuftrag, ziehAuftragVor } from '../engine/befehle';
import { prognose } from '../engine/prognose';
import { dringlichkeitsrang, gebaeude, item, menge, rezept, type Ablage, type Auftrag, type Bauwerk } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Balken, Klappe, Reiter, Stufenregler, Wahl, type Farbe } from './Bausteine';
import { Dialog } from './Dialog';
import { ABLAGEN, eigenarbeitText, Rezeptwahl } from './Eigenarbeit';
import { InfoKnopf, RezeptInfo, useInfo } from './Infos';
import { Pixel, taetigkeitsbild, warenbild } from './Pixel';
import { quellen, Quellenkarte } from './Quelle';
import type { Steuerung } from './steuerung';
import { hindernisText, rezeptName, vorrat, zahl } from './texte';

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
  const herstellend = inhalte.taetigkeiten.filter((t) => t.art !== 'bauen' && t.art !== 'feier');
  const laufend = herstellend.flatMap((t) => quellen(t, steuerung, zustand)).filter((q) => q.leute.length > 0);
  const stationen = herstellend.flatMap((t) => (t.gebaeude && inhalte.rezepte.some((r) => r.station === t.gebaeude) ? [{ t, station: t.gebaeude }] : []));
  return (
    <>
      <button className="kachel breit" onClick={() => setAuftraege(true)}><Pixel bild="zettel" /><span>Aufträge<small>{s.auftraege.length === 0 ? 'noch keine' : `${s.auftraege.length} für ${stationen.map((x) => gebaeude(inhalte, x.station).name).join(' und ')}`}</small></span></button>
      {laufend.length === 0 && !s.eigenarbeit && <p className="leise">{naechste(steuerung, zustand)}</p>}
      <div className="quellen"><Anfuehrerkarte steuerung={steuerung} zustand={zustand} />{laufend.map((q) => <Quellenkarte key={`${q.t.id}${q.platz ?? ''}`} steuerung={steuerung} zustand={zustand} quelle={q} />)}</div>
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
    const was = inhalte.taetigkeiten.filter((t) => t.art !== 'bauen' && t.art !== 'feier' && Object.values(plan).some((p) => p[h] === t.id)).map((t) => t.name);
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

/** Farbe der Dringlichkeit, von unten nach oben */
const RANGFARBEN: Farbe[] = ['grau', 'blau', 'gelb', 'rot'];

function Zeile({ steuerung, zustand, a, erster }: Props & { a: Auftrag; erster: boolean }) {
  const [offen, setOffen] = useState(false);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const r = rezept(inhalte, a.rezept);
  const werk = s.bauplaetze.find((b) => b?.werk?.auftrag === a.nr)?.werk;
  const h = auftragHindernis(a, s, inhalte);
  const name = rezeptName(a.rezept, inhalte);
  const vorhanden = a.ablage === 'privat' ? s.privat[r.ergebnis] ?? 0 : menge(s, r.ergebnis);
  const ziel = a.art === 'dauer' ? 'dauernd' : a.art === 'menge' ? `${a.erledigt} von ${a.menge} fertig` : `${vorrat(vorhanden)} von ${a.menge} auf Lager`;
  const rang = dringlichkeitsrang(inhalte, a.dringlichkeit);
  return (
    <>
      <button className="karte quelle auftrag" onClick={() => setOffen(true)}>
        <Pixel bild={warenbild(item(inhalte, r.ergebnis))} />
        <span className="quelle-text">
          <span className="zeile"><strong>{name}</strong><span className={`marke farbe-${RANGFARBEN[Math.min(rang, 3)]}`}>{inhalte.dringlichkeit[rang]!.name}</span></span>
          <small>{ziel}{a.ablage === 'privat' && <> · <Pixel bild="tresor" />privat</>}</small>
          {werk ? <Balken wert={1 - werk.rest / r.arbeitsstunden} name="Fortschritt" />
            : <small className={h && h.art !== 'erfuellt' ? 'fehler' : ''}>{h ? hindernisText(h, inhalte) : 'Wartet auf eine freie Person.'}</small>}
        </span>
      </button>
      {offen && (
        <Dialog titel={`Auftrag: ${name}`} bild={<Pixel bild={warenbild(item(inhalte, r.ergebnis))} />} farbe="orange" schliessen={() => setOffen(false)}>
          <p>{ziel}</p>
          <DringlichkeitWahl steuerung={steuerung} wert={a.dringlichkeit} waehle={(d) => steuerung.befehl((z, i) => aendereAuftrag(z, i, a.nr, { dringlichkeit: d }))} />
          <AblageWahl wert={a.ablage} waehle={(x) => steuerung.befehl((z, i) => aendereAuftrag(z, i, a.nr, { ablage: x }))} />
          <Klappe titel="Rezept" bild="buch" farbe="orange"><RezeptInfo steuerung={steuerung} zustand={zustand} id={a.rezept} /></Klappe>
          <div className="reihe">
            {!erster && <button onClick={() => { setOffen(false); steuerung.befehl((z, i) => ziehAuftragVor(z, i, a.nr)); }}>Vorziehen</button>}
            <button onClick={() => { setOffen(false); steuerung.befehl((z) => loescheAuftrag(z, a.nr)); }}>Auftrag löschen</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function DringlichkeitWahl({ steuerung, wert, waehle }: { steuerung: Steuerung; wert: string; waehle: (d: string) => void }) {
  const { dringlichkeit } = steuerung.inhalte;
  const d = dringlichkeit[dringlichkeitsrang(steuerung.inhalte, wert)]!;
  return (
    <>
      <div className="titelzeile"><h3>Wie dringend?</h3><InfoKnopf id="dringlichkeit" name="Dringlichkeit" /></div>
      <div className="wahl raster" role="group" aria-label="Dringlichkeit">
        {dringlichkeit.map((x, n) => <button key={x.id} className={`farbe-${RANGFARBEN[Math.min(n, 3)]}`} aria-pressed={x.id === d.id} onClick={() => waehle(x.id)}>{x.name}</button>)}
      </div>
      <small>{d.text}</small>
    </>
  );
}

function AblageWahl({ wert, waehle }: { wert: Ablage; waehle: (a: Ablage) => void }) {
  return (
    <>
      <div className="titelzeile"><h3>Wohin damit?</h3><InfoKnopf id="privat" name="Privates Abteil" /></div>
      <Wahl name="Ablage" wert={wert} werte={ABLAGEN} waehle={waehle} />
      <small>{wert === 'privat' ? 'Nur für dich. Die Leute essen und verbrauchen davon nichts.' : 'Alle dürfen sich bedienen.'}</small>
    </>
  );
}

function AuftragDialog({ steuerung, zustand, station, zu }: Props & { station: string; zu: () => void }) {
  const [r, setR] = useState<Eintrag<'rezepte'> | null>(null);
  const [art, setArt] = useState<Auftrag['art']>('vorrat');
  const [anzahl, setAnzahl] = useState(0);
  const [dringlichkeit, setDringlichkeit] = useState(steuerung.inhalte.dringlichkeit[0]!.id);
  const [gewaehlt, setAblage] = useState<Ablage | null>(null);
  // Einmalige Aufträge sind für dich, laufende versorgen die Siedlung.
  const ablage = gewaehlt ?? (art === 'menge' ? 'privat' : 'lager');
  const { inhalte } = steuerung;
  const stufe = Math.max(1, ...zustand.siedlung.bauplaetze.map((b) => (b?.art === station ? b.stufe : 0)));
  if (!r) return <Rezeptwahl steuerung={steuerung} station={station} stufe={stufe} zu={zu} waehle={(x) => { setR(x); setAnzahl(Math.max(x.menge, 10)); }} />;
  return (
    <Dialog titel={rezeptName(r.id, inhalte)} bild={<Pixel bild={warenbild(item(inhalte, r.ergebnis))} />} farbe="orange" schliessen={() => setR(null)} ganzZu={zu}>
      <RezeptInfo steuerung={steuerung} zustand={zustand} id={r.id} />
      <Wahl name="Art des Auftrags" wert={art} werte={ARTEN} waehle={setArt} />
      {art !== 'dauer' && <Stufenregler name="Menge" wert={anzahl} schritt={Math.max(r.menge, 5)} min={r.menge} setze={setAnzahl} />}
      <small>{art === 'vorrat' ? 'Es wird nachproduziert, sobald weniger auf Lager ist.' : art === 'menge' ? 'Danach endet der Auftrag.' : 'Läuft, solange Zutaten da sind.'}</small>
      <DringlichkeitWahl steuerung={steuerung} wert={dringlichkeit} waehle={setDringlichkeit} />
      <AblageWahl wert={ablage} waehle={setAblage} />
      <button className="haupt" onClick={() => { zu(); steuerung.befehl((z, i) => gibAuftrag(z, i, r.id, art, anzahl, dringlichkeit, ablage)); }}>Auftrag geben</button>
    </Dialog>
  );
}

/** Der Anführer an seinem eigenen Platz. */
function Anfuehrerkarte({ steuerung, zustand }: Props) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const e = zustand.siedlung.eigenarbeit;
  if (!e) return null;
  const r = rezept(inhalte, e.rezept);
  return (
    <button className="karte quelle" onClick={() => zeige({ art: 'platz', platz: e.platz })}>
      <Pixel bild="stern" />
      <span className="quelle-text">
        <span className="zeile"><strong>Anführerplatz</strong><small>Bauplatz {e.platz + 1}</small></span>
        <small>{rezeptName(r.id, inhalte)}, {e.menge > 0 ? `${zahl(e.erledigt)} von ${zahl(e.menge)} fertig` : `${zahl(e.erledigt)} fertig`}</small>
        <Balken wert={e.rest === null ? 0 : 1 - e.rest / r.arbeitsstunden} name="Fortschritt" />
        <small>{eigenarbeitText(steuerung, zustand)}</small>
      </span>
    </button>
  );
}
