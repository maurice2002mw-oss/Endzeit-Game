import { useState } from 'react';
import type { Eintrag } from '../content/schema';
import { anforderung, arbeitsplaetze, arbeitstempo, freiePlaetze, gebaeudeHindernis } from '../engine/arbeit';
import { setzeAutomatik, setzeHoechstens, setzePrioritaet, setzeSchicht, teileEin, weiseZu } from '../engine/befehle';
import { arbeitsbilanz, prognose } from '../engine/prognose';
import { gebaeude, inSpanne, schicht, type Person } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Auswahl, Klappe, Wahl } from './Bausteine';
import { Dialog, type Rahmen } from './Dialog';
import { InfoKnopf, Tagesmengen, useInfo } from './Infos';
import { Gesicht, Personenzeile, Tempowert } from './Personenzeile';
import { faehigkeitsbild, Pixel, taetigkeitsbild, taetigkeitsfarbe } from './Pixel';
import { quellen, Quellenkarte } from './Quelle';
import type { Steuerung } from './steuerung';
import { Legende, Schichtband, stundenText, Stundenskala, Tagesband } from './Tagesband';
import { faehigkeitName, hindernisText, taetigkeitName } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
type Taetigkeit = Eintrag<'taetigkeiten'>;
const PRIORITAETEN = [[0, 'Aus'], [1, 'Niedrig'], [2, 'Normal'], [3, 'Hoch']] as const;

/** Uhrzeiten einer Schicht, z. B. `8–12, 13–17 Uhr` */
export const uhrzeiten = (spannen: [number, number][]) => `${spannen.map(([a, b]) => `${a}–${b}`).join(', ')} Uhr`;
const kurzname = (name: string) => name.replace(/schicht$/, '');

export function Schichtwahl({ steuerung, p, kurz = false }: { steuerung: Steuerung; p: Person; kurz?: boolean }) {
  return (
    <Auswahl name={`Schicht von ${p.name}`} wert={p.schicht} werte={steuerung.inhalte.schichten.map((x) => [x.id, kurz ? kurzname(x.name) : x.name] as const)}
      waehle={(w) => steuerung.befehl((z, i) => setzeSchicht(z, i, p.id, w))} />
  );
}

function Automatik({ steuerung, zustand }: Props) {
  const { automatik } = zustand.siedlung;
  return (
    <Abschnitt titel="Automatisch verteilen" bild="regler" farbe="gruen" rechts={<InfoKnopf id="prioritaet" name="Automatische Verteilung" />}>
      <Wahl name="Automatisch verteilen" wert={automatik ? 1 : 0} werte={[[1, 'An'], [0, 'Aus']]} waehle={(n) => steuerung.befehl((z) => setzeAutomatik(z, n === 1))} />
      <small className="block">{automatik ? 'Freie Leute füllen offene Plätze.' : 'Es arbeitet nur, wer fest eingeteilt ist.'}</small>
    </Abschnitt>
  );
}

/** Reiter „Schichten“ im Bereich „Einwohner“: der Tag aller Leute */
export function Schichten({ steuerung, zustand }: Props) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { plan } = prognose(s, inhalte, zustand.minute);
  return (
    <>
      <Abschnitt titel="Schichten aller Leute" bild="uhr" farbe="blau" rechts={<InfoKnopf id="schicht" name="Schichten" />}>
        <div className="skala"><Stundenskala /></div>
        {s.personen.map((p) => (
          <div className="schichtzeile" key={p.id}>
            <button className="textknopf" aria-label={`${p.name} ansehen`} onClick={() => zeige({ art: 'person', id: p.id })}><Gesicht p={p} inhalte={inhalte} /></button>
            <div>
              <span className="zeile"><span><strong>{p.name}</strong><small className="block">{p.fest ? `fest: ${taetigkeitName(p.fest, inhalte)}` : 'entscheidet selbst'}</small></span><Schichtwahl kurz steuerung={steuerung} p={p} /></span>
              <Tagesband plan={plan[p.id]!} minute={zustand.minute} inhalte={inhalte} />
            </div>
          </div>
        ))}
        <Legende plaene={Object.values(plan)} inhalte={inhalte} />
      </Abschnitt>
      <Automatik steuerung={steuerung} zustand={zustand} />
    </>
  );
}

/** Kachel einer Arbeit, an der gerade niemand ist. */
export function Ruhekachel({ steuerung, zustand, t }: Props & { t: Taetigkeit }) {
  const zeige = useInfo();
  const prio = zustand.siedlung.prioritaeten[t.id] ?? 0;
  return (
    <button className="kachel ruht" onClick={() => zeige({ art: 'taetigkeit', id: t.id })}>
      <Pixel bild={taetigkeitsbild(t.id)} />
      <span>
        {t.name}<small>{lage(t, steuerung, zustand).split('. ')[0]}</small>
        <span className="prio" role="img" aria-label={`Wichtigkeit: ${PRIORITAETEN[prio]![1]}`}>{[1, 2, 3].map((n) => <i key={n} className={n <= prio ? 'an' : ''} />)}</span>
      </span>
    </button>
  );
}

/** Warum hier gerade niemand arbeitet. */
function lage(t: Taetigkeit, { inhalte }: Steuerung, z: Zustand): string {
  if (freiePlaetze(t, z.siedlung, inhalte, z.minute) > 0) return 'Arbeit vorhanden, niemand da';
  if (t.art === 'bauen') return 'Keine Baustelle';
  if (t.art === 'feier') return z.siedlung.feier ? 'Alles ist vorbereitet' : 'Kein Fest geplant';
  if (t.art === 'sammeln') return 'Das Lager ist zu voll zum Sammeln';
  const haeuser = z.siedlung.bauplaetze.filter((b) => b?.art === t.gebaeude);
  const b = haeuser.find((x) => x!.stufe > 0);
  if (!b) return haeuser.length > 0 ? 'Wird noch gebaut' : `${gebaeude(inhalte, t.gebaeude!).name} fehlt noch`;
  const h = gebaeudeHindernis(b, z.siedlung, inhalte, z.minute);
  return h ? hindernisText(h, inhalte) : 'Nichts zu tun';
}

/** Stunden, in denen mehr Leute fest eingeteilt sind, als Platz haben. */
function ueberbelegt(t: Taetigkeit, z: Zustand, { inhalte }: Steuerung, plaetze: number): boolean {
  const fest = z.siedlung.personen.filter((p) => p.fest === t.id);
  return Array.from({ length: 24 }, (_, h) => fest.filter((p) => inSpanne(h, schicht(inhalte, p.schicht).arbeit)).length).some((n) => n > plaetze);
}

/** Eine Station: im Mittelpunkt steht, wer in welcher Schicht arbeitet. */
export function TaetigkeitDialog({ steuerung, zustand, t, rahmen }: Props & { t: Taetigkeit; rahmen: Rahmen }) {
  const zeige = useInfo();
  const [waehlt, setWaehlt] = useState<string | null>(null);
  const [einstellen, setEinstellen] = useState(false);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const farbe = taetigkeitsfarbe(t.id);
  const { haupt, neben } = anforderung(t, inhalte);
  const orte = quellen(t, steuerung, zustand);
  const { plan } = prognose(s, inhalte, zustand.minute);
  const plaetze = arbeitsplaetze(t, s, inhalte);
  const stunde = (zustand.minute % 1440) / 60;
  const dabei = s.personen.filter((p) => p.fest === t.id || p.taetigkeit === t.id || plan[p.id]!.includes(t.id));
  const weitere = t.art === 'bauen' ? s.bauplaetze.flatMap((b, i) => (b?.bau && !orte.some((o) => o.platz === i) ? [{ b, i }] : [])) : [];
  const stehtStill = !orte.some((o) => o.leute.length > 0) && freiePlaetze(t, s, inhalte, zustand.minute) === 0;
  return (
    <Dialog titel={t.name} bild={<Pixel bild={taetigkeitsbild(t.id)} />} farbe={farbe} {...rahmen}>
      {stehtStill && <p className="leise">{lage(t, steuerung, zustand)}</p>}
      <Abschnitt titel="Schichtplan" bild="uhr" farbe="blau" rechts={<InfoKnopf id="schicht" name="Schichten" />}>
        <Stundenskala />
        {[...inhalte.schichten].sort((a, b) => a.arbeit[0]![0] - b.arbeit[0]![0]).map((x) => {
          const leute = dabei.filter((p) => p.schicht === x.id).sort((a, b) => Number(b.fest === t.id) - Number(a.fest === t.id));
          const jetzt = inSpanne(stunde, x.arbeit);
          return (
            <div key={x.id} className={jetzt ? 'schicht jetzt' : 'schicht'}>
              <span className="zeile"><strong>{kurzname(x.name)}</strong><small>{jetzt && 'läuft gerade, '}{uhrzeiten(x.arbeit)}</small></span>
              <Schichtband arbeit={x.arbeit} minute={zustand.minute} farbe={farbe} />
              <div className="schichtplaetze">
                {leute.map((p) => (
                  <button key={p.id} className={p.fest === t.id ? 'schichtplatz' : 'schichtplatz auto'} onClick={() => setWaehlt(x.id)}>
                    <Gesicht p={p} inhalte={inhalte} /><span><strong>{p.name}</strong><small>{p.fest === t.id ? 'fest' : 'automatisch'}</small></span>
                  </button>
                ))}
                {leute.length < Math.max(1, plaetze) && <button className="schichtplatz frei" aria-label={`${x.name} einteilen`} onClick={() => setWaehlt(x.id)}><b>+</b><span>Einteilen</span></button>}
              </div>
            </div>
          );
        })}
        {ueberbelegt(t, zustand, steuerung, plaetze) && <small className="block fehler">Zeitweise sind mehr Leute eingeteilt, als hier Platz ist ({plaetze}). Wer übrig bleibt, hilft woanders.</small>}
      </Abschnitt>
      <Abschnitt titel="Eingeteilt" bild="person" farbe="gelb">
        {dabei.length === 0 && <p className="leise">In den nächsten 24 Stunden arbeitet hier niemand.</p>}
        {dabei.map((p) => (
          <Personenzeile key={p.id} p={p} inhalte={inhalte} tippe={() => zeige({ art: 'person', id: p.id })} rechts={<Tempowert n={arbeitstempo(p, t, inhalte)} />}
            text={p.taetigkeit === t.id ? `gerade hier${p.ueberstunden ? ', macht Überstunden' : ''}` : stundenText(plan[p.id]!, (y) => y === t.id) || 'wird gerade nicht gebraucht'} />
        ))}
      </Abschnitt>
      <div className="nuetzlich">
        <small>Hilfreich:</small>
        {[haupt, ...neben].flatMap((f) => (f ? [<button key={f} className="textknopf" onClick={() => zeige({ art: 'text', id: f })}><Pixel bild={faehigkeitsbild(f)} />{faehigkeitName(f)}</button>] : []))}
      </div>
      <button className="breit" onClick={() => setEinstellen(true)}><Pixel bild="regler" /> Einteilung einstellen</button>
      <Klappe titel={orte.some((o) => o.leute.length > 0) ? 'Läuft gerade' : 'Läuft gerade: nichts'} bild="bilanz" farbe={farbe} offen={t.art === 'bauen'}>
        {orte.length === 0 && <p className="leise">{lage(t, steuerung, zustand)}</p>}
        {orte.map((o) => <Quellenkarte key={o.platz ?? t.id} steuerung={steuerung} zustand={zustand} quelle={o} />)}
        {weitere.map(({ b, i }) => <button key={i} onClick={() => zeige({ art: 'platz', platz: i })}>Wartet: {gebaeude(inhalte, b.art).name}, Bauplatz {i + 1}</button>)}
        {t.art !== 'bauen' && t.art !== 'feier' && orte.length > 1 && <><h3>Insgesamt pro Tag</h3><Tagesmengen mengen={arbeitsbilanz(s, inhalte, zustand.minute, t)} inhalte={inhalte} /></>}
      </Klappe>
      {waehlt && <Einteilen steuerung={steuerung} zustand={zustand} t={t} schichtId={waehlt} zu={() => setWaehlt(null)} />}
      {einstellen && <Einstellen steuerung={steuerung} zustand={zustand} t={t} zu={() => setEinstellen(false)} />}
    </Dialog>
  );
}

/** Wer arbeitet in dieser Schicht? Die Besten stehen oben. */
function Einteilen({ steuerung, zustand, t, schichtId, zu }: Props & { t: Taetigkeit; schichtId: string; zu: () => void }) {
  const { inhalte } = steuerung;
  const x = schicht(inhalte, schichtId);
  const leute = [...zustand.siedlung.personen].sort((a, b) => arbeitstempo(b, t, inhalte) - arbeitstempo(a, t, inhalte));
  return (
    <Dialog titel={`${t.name}: ${x.name}`} bild={<Pixel bild={taetigkeitsbild(t.id)} />} farbe={taetigkeitsfarbe(t.id)} schliessen={zu}>
      <p className="leise">Arbeit {uhrzeiten(x.arbeit)}. Die Schnellsten stehen oben.</p>
      <div className="personenwahl">
        {leute.map((p) => {
          const hier = p.fest === t.id && p.schicht === schichtId;
          const bisher = p.ausfallBis !== null ? 'fällt gerade aus' : hier ? 'fest eingeteilt, antippen zum Freistellen' : `${p.fest ? taetigkeitName(p.fest, inhalte) : 'nicht fest eingeteilt'}, ${schicht(inhalte, p.schicht).name}`;
          return (
            <Personenzeile key={p.id} p={p} inhalte={inhalte} text={bisher} gewaehlt={hier} rechts={<Tempowert n={arbeitstempo(p, t, inhalte)} />}
              tippe={() => { zu(); steuerung.befehl((z, i) => (hier ? weiseZu(z, i, p.id, null) : teileEin(z, i, p.id, t.id, schichtId))); }} />
          );
        })}
      </div>
      <small>Jede Person hat eine Schicht und einen Arbeitsplatz. Wer woanders eingeteilt ist, wechselt hierher.</small>
    </Dialog>
  );
}

function Einstellen({ steuerung, zustand, t, zu }: Props & { t: Taetigkeit; zu: () => void }) {
  const s = zustand.siedlung;
  const max = s.hoechstens[t.id];
  return (
    <Dialog titel={`Einteilung: ${t.name}`} bild={<Pixel bild="regler" />} farbe="gruen" schliessen={zu}>
      <div className="titelzeile"><h3>Wie wichtig?</h3><InfoKnopf id="prioritaet" name="Automatische Verteilung" /></div>
      <Wahl name={`Priorität ${t.name}`} wert={s.prioritaeten[t.id] ?? 0} werte={PRIORITAETEN} waehle={(n) => steuerung.befehl((z, i) => setzePrioritaet(z, i, t.id, n))} />
      <div className="titelzeile"><h3>Höchstens</h3><InfoKnopf id="hoechstens" name="Höchstzahl" /></div>
      <Auswahl name="Höchstzahl" wert={String(max ?? '')} waehle={(w) => steuerung.befehl((z, i) => setzeHoechstens(z, i, t.id, w === '' ? null : Number(w)))}
        werte={[['', 'So viele wie möglich'], ...[1, 2, 3, 4, 5, 6, 8, 10].map((n) => [String(n), n === 1 ? '1 Person' : `${n} Personen`] as const)]} />
      <p className="leise">Die Arbeit ist {t.belastung === 'mittel' ? 'mittelschwer' : t.belastung}{t.draussen && ' und im Freien'}{t.wichtig && '. Dringende Aufträge ziehen hier niemanden ab'}.</p>
      <Automatik steuerung={steuerung} zustand={zustand} />
    </Dialog>
  );
}
