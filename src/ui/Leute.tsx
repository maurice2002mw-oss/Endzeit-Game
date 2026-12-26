import { useState } from 'react';
import type { Eintrag } from '../content/schema';
import { anforderung, arbeitstempo, freiePlaetze, gebaeudeHindernis } from '../engine/arbeit';
import { setzeAutomatik, setzeHoechstens, setzePrioritaet, setzeSchicht, weiseZu } from '../engine/befehle';
import { pinnwand, type Zettel } from '../engine/pinnwand';
import { betten, gebaeude, inSpanne, item, schicht, type Person } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Auswahl, Balken, Klappe, Reiter, Wahl } from './Bausteine';
import { Dialog } from './Dialog';
import { Essensregeln } from './Essensregeln';
import { InfoKnopf, useInfo } from './Infos';
import type { Steuerung } from './steuerung';
import { besteFaehigkeiten, faehigkeitName, hindernisText, taetigkeitName, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
export type Bereich = Eintrag<'pinnwand'>['bereich'];
type Fenster = { art: 'person' | 'taetigkeit'; id: string } | { art: 'essen' } | null;
const PRIORITAETEN = [[0, 'Aus'], [1, 'Niedrig'], [2, 'Normal'], [3, 'Hoch']] as const;

export function Leute({ steuerung, zustand, gehe }: Props & { gehe: (b: Bereich) => void }) {
  const [reiter, setReiter] = useState<'einwohner' | 'arbeit' | 'pinnwand'>('einwohner');
  const [offen, setOffen] = useState<Fenster>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const zettel = pinnwand(zustand, inhalte);
  const person = offen?.art === 'person' && s.personen.find((p) => p.id === offen.id);
  const taetigkeit = offen?.art === 'taetigkeit' && inhalte.taetigkeiten.find((t) => t.id === offen.id);
  const zu = () => setOffen(null);
  return (
    <>
      <Reiter name="Leute" wert={reiter} waehle={setReiter} werte={[['einwohner', 'Einwohner'], ['arbeit', 'Arbeit'], ['pinnwand', `Pinnwand${zettel.length > 0 ? ` (${zettel.length})` : ''}`]]} />
      {reiter === 'einwohner' && (
        <>
          <p className="leise">{s.personen.length} Leute, {betten(s, inhalte)} Betten</p>
          <button className="breit" onClick={() => setOffen({ art: 'essen' })}>Essensregeln für alle</button>
          <ul className="karten">
            {s.personen.map((p) => (
              <li key={p.id}>
                <button className="karte person" onClick={() => setOffen({ art: 'person', id: p.id })}>
                  <span className="zeile"><strong>{p.name}{p.anfuehrer && ' ★'}</strong><span>{taetigkeitName(p.taetigkeit, inhalte)}{p.fest && ' (fest)'}</span></span>
                  <span className="werte">{werte(p).map((w) => <span key={w.id}><small>{w.name}</small><Balken wert={w.n / 100} warn={w.n < w.grenze} name={w.name} /></span>)}</span>
                  <small>{besteFaehigkeiten(p, 3).map(([f, n]) => `${faehigkeitName(f)} ${n}`).join(' · ')}</small>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {reiter === 'arbeit' && <Arbeit steuerung={steuerung} zustand={zustand} oeffne={setOffen} />}
      {reiter === 'pinnwand' && (
        <Pinnwand zettel={zettel} zeigePerson={(id) => setOffen({ art: 'person', id })} gehe={(b) => (b === 'leute' ? setReiter('arbeit') : gehe(b))} />
      )}
      {person && <PersonDialog key={person.id} steuerung={steuerung} zustand={zustand} p={person} zu={zu} />}
      {taetigkeit && <TaetigkeitDialog steuerung={steuerung} zustand={zustand} t={taetigkeit} zu={zu} />}
      {offen?.art === 'essen' && (
        <Dialog titel="Essensregeln für alle" schliessen={zu} abbrechen="Schließen">
          <Essensregeln steuerung={steuerung} zustand={zustand} p={null} />
          {s.personen.some((p) => p.regel) && <small>Eigene Regeln haben: {s.personen.filter((p) => p.regel).map((p) => p.name).join(', ')}.</small>}
        </Dialog>
      )}
    </>
  );
}

const werte = (p: Person) => [
  { id: 'gesundheit', name: 'Gesundheit', n: p.gesundheit, grenze: 50 },
  { id: 'nahrung_wert', name: 'Nahrung', n: p.nahrung, grenze: 40 },
  { id: 'wasser_wert', name: 'Wasser', n: p.wasser, grenze: 40 },
  { id: 'energie', name: 'Energie', n: p.energie, grenze: 20 },
];

/** Uhrzeiten einer Schicht, z. B. `8–12 und 13–17 Uhr` */
const uhrzeiten = (spannen: [number, number][]) => `${spannen.map(([a, b]) => `${a}–${b}`).join(' und ')} Uhr`;

function Schichtwahl({ steuerung, p, kurz = false }: { steuerung: Steuerung; p: Person; kurz?: boolean }) {
  return (
    <Auswahl name={`Schicht von ${p.name}`} wert={p.schicht} werte={steuerung.inhalte.schichten.map((x) => [x.id, kurz ? x.name.replace(/schicht$/, '') : x.name] as const)}
      waehle={(w) => steuerung.befehl((z, i) => setzeSchicht(z, i, p.id, w))} />
  );
}

function Arbeit({ steuerung, zustand, oeffne }: Props & { oeffne: (f: Fenster) => void }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const jetzt = (zustand.minute % 1440) / 14.4;
  return (
    <>
      <div className="titelzeile"><h2>Automatisch verteilen</h2><InfoKnopf id="prioritaet" name="Automatische Verteilung" /></div>
      <Wahl name="Automatisch verteilen" wert={s.automatik ? 1 : 0} werte={[[1, 'An'], [0, 'Aus']]} waehle={(n) => steuerung.befehl((z) => setzeAutomatik(z, n === 1))} />
      {!s.automatik && <p className="leise">Es arbeitet nur, wer eine feste Aufgabe hat.</p>}
      <h2 className="abstand">Stationen und Aufgaben</h2>
      <ul className="karten eng">
        {inhalte.taetigkeiten.map((t) => {
          const hier = s.personen.filter((p) => p.taetigkeit === t.id);
          const fest = s.personen.filter((p) => p.fest === t.id && p.taetigkeit !== t.id);
          return (
            <li key={t.id}>
              <button className="karte" onClick={() => oeffne({ art: 'taetigkeit', id: t.id })}>
                <span className="zeile"><strong>{t.name}</strong><small>{PRIORITAETEN[s.prioritaeten[t.id] ?? 0]![1]}</small></span>
                <small>{hier.length > 0 ? `Gerade: ${hier.map((p) => p.name).join(', ')}` : lage(t, steuerung, zustand)}{fest.length > 0 && ` · Fest: ${fest.map((p) => p.name).join(', ')}`}</small>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="titelzeile"><h2>Schichtplan</h2><InfoKnopf id="schicht" name="Schichten" /></div>
      <div className="schichtplan">
        <span /><span className="stunden" aria-hidden="true"><i>0</i><i>6</i><i>12</i><i>18</i><i>24</i></span><span />
        {s.personen.map((p) => {
          const x = schicht(inhalte, p.schicht);
          return [
            <button key={`${p.id}n`} className="textknopf" onClick={() => oeffne({ art: 'person', id: p.id })}>{p.name}</button>,
            <span key={`${p.id}b`} className="tagesband" role="img" aria-label={`Arbeit ${uhrzeiten(x.arbeit)}, Schlaf ${uhrzeiten(x.schlaf)}`}>
              {Array.from({ length: 24 }, (_, h) => <i key={h} className={inSpanne(h, x.arbeit) ? 'arbeit' : inSpanne(h, x.schlaf) ? 'schlaf' : ''} />)}
              <b style={{ left: `${jetzt}%` }} />
            </span>,
            <Schichtwahl key={`${p.id}s`} kurz steuerung={steuerung} p={p} />,
          ];
        })}
      </div>
      <p className="legende"><i className="arbeit" /> Arbeit <i className="schlaf" /> Schlaf <i /> frei</p>
    </>
  );
}

/** Warum hier gerade niemand arbeitet. */
function lage(t: Eintrag<'taetigkeiten'>, { inhalte }: Steuerung, z: Zustand): string {
  if (freiePlaetze(t, z.siedlung, inhalte, z.minute) > 0) return 'Arbeit vorhanden, niemand da';
  if (t.art === 'bauen') return 'Keine Baustelle';
  if (t.art === 'sammeln') return 'Das Lager ist zu voll zum Sammeln';
  const haeuser = z.siedlung.bauplaetze.filter((b) => b?.art === t.gebaeude);
  const b = haeuser.find((x) => x!.stufe > 0);
  if (!b) return haeuser.length > 0 ? 'Wird noch gebaut' : `${gebaeude(inhalte, t.gebaeude!).name} fehlt noch`;
  const h = gebaeudeHindernis(b, z.siedlung, inhalte, z.minute);
  return h ? hindernisText(h, inhalte) : 'Nichts zu tun';
}

function TaetigkeitDialog({ steuerung, zustand, t, zu }: Props & { t: Eintrag<'taetigkeiten'>; zu: () => void }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { haupt, neben } = anforderung(t, inhalte);
  const max = s.hoechstens[t.id];
  const leute = [...s.personen].sort((a, b) => arbeitstempo(b, t, inhalte) - arbeitstempo(a, t, inhalte));
  return (
    <Dialog titel={t.name} schliessen={zu} abbrechen="Schließen">
      <p>
        {s.personen.some((p) => p.taetigkeit === t.id) ? `Gerade hier: ${s.personen.filter((p) => p.taetigkeit === t.id).map((p) => p.name).join(', ')}.` : `${lage(t, steuerung, zustand).replace(/\.$/, '')}.`}
        {' '}Die Arbeit ist {t.belastung === 'mittel' ? 'mittelschwer' : t.belastung}{t.draussen && ' und im Freien'}.
      </p>
      <span className="waren">
        {[haupt, ...neben].flatMap((f) => (f ? [<button key={f} onClick={() => zeige({ art: 'text', id: f })}>{faehigkeitName(f)}{f === haupt && ' (wichtigste)'}</button>] : []))}
      </span>
      <div className="titelzeile"><h3>Wie wichtig?</h3><InfoKnopf id="prioritaet" name="Automatische Verteilung" /></div>
      <Wahl name={`Priorität ${t.name}`} wert={s.prioritaeten[t.id] ?? 0} werte={PRIORITAETEN} waehle={(n) => steuerung.befehl((z, i) => setzePrioritaet(z, i, t.id, n))} />
      <div className="titelzeile"><h3>Höchstens</h3><InfoKnopf id="hoechstens" name="Höchstzahl" /></div>
      <Auswahl name="Höchstzahl" wert={String(max ?? '')} waehle={(w) => steuerung.befehl((z, i) => setzeHoechstens(z, i, t.id, w === '' ? null : Number(w)))}
        werte={[['', 'So viele wie möglich'], ...[1, 2, 3, 4, 5, 6, 8, 10].map((n) => [String(n), n === 1 ? '1 Person' : `${n} Personen`] as const)]} />
      <div className="titelzeile"><h3>Fest einteilen</h3><InfoKnopf id="feste_aufgabe" name="Feste Aufgabe" /></div>
      {leute.map((p) => (
        <button key={p.id} className={p.fest === t.id ? 'sorte gewaehlt' : 'sorte'} aria-pressed={p.fest === t.id} onClick={() => steuerung.befehl((z, i) => weiseZu(z, i, p.id, p.fest === t.id ? null : t.id))}>
          {p.name}<small>Tempo {zahl(arbeitstempo(p, t, inhalte) * 100)} %, {schicht(inhalte, p.schicht).name}{p.fest && p.fest !== t.id && `, fest bei: ${taetigkeitName(p.fest, inhalte)}`}</small>
        </button>
      ))}
    </Dialog>
  );
}

function PersonDialog({ steuerung, zustand, p, zu }: Props & { p: Person; zu: () => void }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const { bedarf } = inhalte.regeln;
  const x = schicht(inhalte, p.schicht);
  const gegessen = (m: Person['gegessen']) => Object.entries(m).filter(([, n]) => n >= 0.05).map(([id, n]) => `${zahl(n, 1)} ${item(inhalte, id).name}`).join(', ') || 'nichts';
  return (
    <Dialog titel={p.name} schliessen={zu} abbrechen="Schließen">
      <p>{p.anfuehrer ? 'Anführer, ' : ''}{p.alter} Jahre, {taetigkeitName(p.taetigkeit, inhalte)}</p>
      {p.ausfallBis !== null && <p className="fehler">Fällt noch {Math.ceil((p.ausfallBis - zustand.minute) / 1440)} Tage aus.</p>}
      <div className="wertknoepfe">
        {werte(p).map((w) => (
          <button key={w.id} onClick={() => zeige({ art: 'text', id: w.id, stand: `${zahl(w.n)} von 100` })}>
            <span className="zeile"><small>{w.name}</small><strong>{zahl(w.n)}</strong></span><Balken wert={w.n / 100} warn={w.n < w.grenze} name={w.name} />
          </button>
        ))}
      </div>
      <Klappe titel="Arbeit und Schicht" offen>
        <div className="titelzeile"><h3>Feste Aufgabe</h3><InfoKnopf id="feste_aufgabe" name="Feste Aufgabe" /></div>
        <Auswahl name="Feste Aufgabe" wert={p.fest ?? ''} waehle={(w) => steuerung.befehl((z, i) => weiseZu(z, i, p.id, w || null))}
          werte={[['', 'Entscheidet selbst'], ...inhalte.taetigkeiten.map((t) => [t.id, `${t.name} (${zahl(arbeitstempo(p, t, inhalte) * 100)} %)`] as const)]} />
        <div className="titelzeile"><h3>Schicht</h3><InfoKnopf id="schicht" name="Schichten" /></div>
        <Schichtwahl steuerung={steuerung} p={p} />
        <small>Arbeit {uhrzeiten(x.arbeit)}, Schlaf {uhrzeiten(x.schlaf)}</small>
      </Klappe>
      <Klappe titel="Fähigkeiten">
        <span className="waren">{besteFaehigkeiten(p, 14).map(([f, n]) => <button key={f} onClick={() => zeige({ art: 'text', id: f, stand: `Stufe ${n}` })}>{faehigkeitName(f)} {n}</button>)}</span>
      </Klappe>
      <Klappe titel={p.regel ? 'Essen und Trinken (eigene Regeln)' : 'Essen und Trinken'}>
        <p>Heute: {gegessen(p.gegessen)}<br />Gestern: {gegessen(p.gestern)}</p>
        <small>Braucht am Tag etwa {zahl(bedarf.nahrungProTag * p.verbrauch, 1)} Nahrung und {zahl(bedarf.wasserProTag * p.verbrauch, 1)} l Wasser, bei schwerer Arbeit mehr.</small>
        <Essensregeln steuerung={steuerung} zustand={zustand} p={p} />
      </Klappe>
    </Dialog>
  );
}

function Pinnwand({ zettel, zeigePerson, gehe }: { zettel: Zettel[]; zeigePerson: (id: string) => void; gehe: (b: Bereich) => void }) {
  const [offen, setOffen] = useState<Zettel | null>(null);
  const gruppe = (art: 'aufgabe' | 'wunsch', titel: string, leer: string) => {
    const liste = zettel.filter((x) => x.eintrag.art === art);
    return (
      <>
        <h2 className="abstand">{titel}</h2>
        {liste.length === 0 && <p className="leise">{leer}</p>}
        <div className="zettel">
          {liste.map((x) => (
            <button key={x.eintrag.id + (x.person?.id ?? '')} className={art} onClick={() => setOffen(x)}>{x.eintrag.titel}{x.person && <small>{x.person.name}</small>}</button>
          ))}
        </div>
      </>
    );
  };
  return (
    <>
      <div className="titelzeile"><span className="leise">Was gerade ansteht</span><InfoKnopf id="pinnwand" name="Pinnwand" /></div>
      {gruppe('aufgabe', 'Aufgaben', 'Alles Wichtige ist erledigt.')}
      {gruppe('wunsch', 'Wünsche', 'Niemand hat gerade einen Wunsch.')}
      {offen && (
        <Dialog titel={offen.person ? `Wunsch von ${offen.person.name}` : offen.eintrag.titel} schliessen={() => setOffen(null)} abbrechen="Schließen">
          {offen.person && <p>„{offen.eintrag.titel}“</p>}
          <p>{offen.eintrag.text}</p>
          {offen.person && <button className="haupt" onClick={() => { setOffen(null); zeigePerson(offen.person!.id); }}>{offen.person.name} ansehen</button>}
          {!(offen.person && offen.eintrag.bereich === 'leute') && <button className={offen.person ? '' : 'haupt'} onClick={() => { setOffen(null); gehe(offen.eintrag.bereich); }}>{ZIEL[offen.eintrag.bereich]}</button>}
        </Dialog>
      )}
    </>
  );
}
const ZIEL: Record<Bereich, string> = { basis: 'Zur Basis', leute: 'Zur Arbeitsverteilung', produktion: 'Zur Produktion', mehr: 'Zum Lager' };
