import type { Eintrag } from '../content/schema';
import { anforderung, arbeitstempo, freiePlaetze, gebaeudeHindernis } from '../engine/arbeit';
import { setzeAutomatik, setzeHoechstens, setzePrioritaet, setzeSchicht, weiseZu } from '../engine/befehle';
import { arbeitsbilanz, prognose } from '../engine/prognose';
import { gebaeude, schicht, type Person } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Auswahl, Klappe, Wahl } from './Bausteine';
import { Dialog, type Rahmen } from './Dialog';
import { InfoKnopf, Tagesmengen, useInfo } from './Infos';
import { faehigkeitsbild, Pixel, taetigkeitsbild } from './Pixel';
import { quellen, Quellenkarte } from './Quelle';
import type { Steuerung } from './steuerung';
import { Legende, stundenText, Stundenskala, Tagesband } from './Tagesband';
import { faehigkeitName, hindernisText, taetigkeitName, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
const PRIORITAETEN = [[0, 'Aus'], [1, 'Niedrig'], [2, 'Normal'], [3, 'Hoch']] as const;

/** Uhrzeiten einer Schicht, z. B. `8–12 und 13–17 Uhr` */
export const uhrzeiten = (spannen: [number, number][]) => `${spannen.map(([a, b]) => `${a}–${b}`).join(' und ')} Uhr`;

export function Schichtwahl({ steuerung, p, kurz = false }: { steuerung: Steuerung; p: Person; kurz?: boolean }) {
  return (
    <Auswahl name={`Schicht von ${p.name}`} wert={p.schicht} werte={steuerung.inhalte.schichten.map((x) => [x.id, kurz ? x.name.replace(/schicht$/, '') : x.name] as const)}
      waehle={(w) => steuerung.befehl((z, i) => setzeSchicht(z, i, p.id, w))} />
  );
}

/** Reiter „Arbeit“ im Bereich „Leute“ */
export function Arbeit({ steuerung, zustand }: Props) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { plan } = prognose(s, inhalte, zustand.minute);
  return (
    <>
      <Abschnitt titel="Stationen und Aufgaben" bild="bau" farbe="gelb">
        <div className="kacheln">
          {inhalte.taetigkeiten.map((t) => {
            const hier = s.personen.filter((p) => p.taetigkeit === t.id);
            const prio = s.prioritaeten[t.id] ?? 0;
            return (
              <button key={t.id} className={hier.length > 0 ? 'kachel' : 'kachel ruht'} onClick={() => zeige({ art: 'taetigkeit', id: t.id })}>
                <Pixel bild={taetigkeitsbild(t.id)} />
                <span>
                  {t.name}
                  <small>{hier.length > 0 ? hier.map((p) => p.name).join(', ') : lage(t, steuerung, zustand).split('. ')[0]}</small>
                  <span className="prio" role="img" aria-label={`Wichtigkeit: ${PRIORITAETEN[prio]![1]}`}>{[1, 2, 3].map((n) => <i key={n} className={n <= prio ? 'an' : ''} />)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Abschnitt>
      <Abschnitt titel="Automatisch verteilen" bild="regler" farbe="gruen" rechts={<InfoKnopf id="prioritaet" name="Automatische Verteilung" />}>
        <Wahl name="Automatisch verteilen" wert={s.automatik ? 1 : 0} werte={[[1, 'An'], [0, 'Aus']]} waehle={(n) => steuerung.befehl((z) => setzeAutomatik(z, n === 1))} />
        {!s.automatik && <p className="leise">Es arbeitet nur, wer eine feste Aufgabe hat.</p>}
      </Abschnitt>
      <Abschnitt titel="Schichtplan" bild="uhr" farbe="blau" rechts={<InfoKnopf id="schicht" name="Schichten" />}>
        <div className="schichtplan">
          <span /><Stundenskala /><span />
          {s.personen.map((p) => [
            <button key={`${p.id}n`} className="textknopf" onClick={() => zeige({ art: 'person', id: p.id })}>{p.name}</button>,
            <Tagesband key={`${p.id}b`} plan={plan[p.id]!} minute={zustand.minute} inhalte={inhalte} />,
            <Schichtwahl key={`${p.id}s`} kurz steuerung={steuerung} p={p} />,
          ])}
        </div>
        <Legende plaene={Object.values(plan)} inhalte={inhalte} />
      </Abschnitt>
    </>
  );
}

/** Warum hier gerade niemand arbeitet. */
function lage(t: Eintrag<'taetigkeiten'>, { inhalte }: Steuerung, z: Zustand): string {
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

/** Eine Aufgabe: was gerade läuft, wer wann wo daran arbeitet und was es am Tag bringt. */
export function TaetigkeitDialog({ steuerung, zustand, t, rahmen }: Props & { t: Eintrag<'taetigkeiten'>; rahmen: Rahmen }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { haupt, neben } = anforderung(t, inhalte);
  const max = s.hoechstens[t.id];
  const orte = quellen(t, steuerung, zustand);
  const { plan } = prognose(s, inhalte, zustand.minute);
  const dabei = s.personen.filter((p) => plan[p.id]!.includes(t.id) || p.taetigkeit === t.id);
  const gesamt = arbeitsbilanz(s, inhalte, zustand.minute, t);
  const leute = [...s.personen].sort((a, b) => arbeitstempo(b, t, inhalte) - arbeitstempo(a, t, inhalte));
  const ort = (p: Person) => orte.find((o) => o.leute.includes(p));
  return (
    <Dialog titel={t.name} bild={<Pixel bild={taetigkeitsbild(t.id)} />} farbe="gelb" {...rahmen}>
      <Abschnitt titel="Läuft gerade" bild={taetigkeitsbild(t.id)} farbe="orange">
        {orte.length === 0 && <p className="leise">{lage(t, steuerung, zustand)}</p>}
        {orte.map((o) => <Quellenkarte key={o.platz ?? t.id} steuerung={steuerung} zustand={zustand} quelle={o} />)}
        {t.art !== 'bauen' && t.art !== 'feier' && orte.length > 1 && <><h3>Insgesamt pro Tag</h3><Tagesmengen mengen={gesamt} inhalte={inhalte} /></>}
      </Abschnitt>
      <Abschnitt titel="Wer, wann und wo" bild="uhr" farbe="blau">
        {dabei.length === 0 && <p className="leise">In den nächsten 24 Stunden arbeitet hier niemand.</p>}
        {dabei.length > 0 && <div className="einsatz"><span /><Stundenskala /></div>}
        {dabei.map((p) => (
          <button key={p.id} className="einsatz" onClick={() => zeige({ art: 'person', id: p.id })}>
            <strong>{p.name}</strong>
            <span><Tagesband plan={plan[p.id]!} minute={zustand.minute} inhalte={inhalte} nur={t.id} />
              <small>{stundenText(plan[p.id]!, (x) => x === t.id)}{ort(p) && (ort(p)!.platz !== null ? `, jetzt auf Bauplatz ${ort(p)!.platz! + 1}` : ', jetzt bei der Arbeit')}</small></span>
          </button>
        ))}
      </Abschnitt>
      <Klappe titel="Einteilung ändern" bild="regler" farbe="gruen">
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
      </Klappe>
      <Klappe titel="Nützliche Fähigkeiten" bild="buch" farbe="lila">
        <p>Die Arbeit ist {t.belastung === 'mittel' ? 'mittelschwer' : t.belastung}{t.draussen && ' und im Freien'}.</p>
        <span className="waren">
          {[haupt, ...neben].flatMap((f) => (f ? [<button key={f} onClick={() => zeige({ art: 'text', id: f })}><Pixel bild={faehigkeitsbild(f)} />{faehigkeitName(f)}{f === haupt && ' (wichtigste)'}</button>] : []))}
        </span>
      </Klappe>
    </Dialog>
  );
}
