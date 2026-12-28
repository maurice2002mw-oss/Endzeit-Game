import type { Eintrag, Inhalte } from '../content/schema';
import { arbeitstempo } from '../engine/arbeit';
import { weiseZu } from '../engine/befehle';
import { prognose } from '../engine/prognose';
import { betten, jahreszeitregeln, schicht, type Person } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Schichtwahl, uhrzeiten } from './Arbeit';
import { Abschnitt, Auswahl, Balken, Klappe, type Farbe } from './Bausteine';
import { Dialog, type Rahmen } from './Dialog';
import { Essensregeln } from './Essensregeln';
import { InfoKnopf, useInfo, Waren } from './Infos';
import { moralfarbe, stimmungsText } from './Moral';
import { faehigkeitsbild, Pixel, Portraet, taetigkeitsbild, type Bildname } from './Pixel';
import type { Steuerung } from './steuerung';
import { Legende, Stundenskala, Tagesband } from './Tagesband';
import { besteFaehigkeiten, faehigkeitName, taetigkeitName, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
export const FAEHIGKEITEN = ['kraft', 'ausdauer', 'geschick', 'nahkampf', 'fernkampf', 'erkundung', 'umgang', 'bau', 'handwerk', 'technik', 'landwirtschaft', 'kochen', 'medizin', 'forschung'];
const HOECHSTSTUFE = 20;

export const steckbrief = (p: Person, inhalte: Inhalte): Eintrag<'startleute'> | undefined => inhalte.startleute.find((x) => x.id === p.id);

export const werte = (p: Person): { id: string; name: string; n: number; grenze: number; bild: Bildname; farbe: Farbe }[] => [
  { id: 'gesundheit', name: 'Gesundheit', n: p.gesundheit, grenze: 50, bild: 'gesundheit', farbe: 'rot' },
  { id: 'nahrung_wert', name: 'Nahrung', n: p.nahrung, grenze: 40, bild: 'nahrung', farbe: 'orange' },
  { id: 'wasser_wert', name: 'Wasser', n: p.wasser, grenze: 40, bild: 'wasser', farbe: 'blau' },
  { id: 'energie', name: 'Energie', n: p.energie, grenze: 20, bild: 'energie', farbe: 'gelb' },
  { id: 'moral', name: 'Moral', n: p.moral, grenze: 40, bild: 'moral', farbe: moralfarbe(p.moral) },
];

/** Rang nach Konzept 5.1 */
const rang = (stufe: number) => (stufe >= 18 ? 'Meister' : stufe >= 12 ? 'Fachkraft' : stufe >= 6 ? 'Geselle' : 'Lehrling');

/** Steckbrief: wer das ist, wie es geht, was jemand kann und tut. */
export function PersonDialog({ steuerung, zustand, p, rahmen }: Props & { p: Person; rahmen: Rahmen }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const { bedarf } = inhalte.regeln;
  const s = zustand.siedlung;
  const x = schicht(inhalte, p.schicht);
  const gegessen = (m: Person['gegessen']) => {
    const teile = Object.entries(m).filter(([, n]) => n >= 0.05);
    return teile.length > 0 ? <Waren mengen={Object.fromEntries(teile)} inhalte={inhalte} /> : <span className="leise">nichts</span>;
  };
  const jetzt = inhalte.taetigkeiten.find((t) => t.id === p.taetigkeit);
  const { energie, gesundheit } = inhalte.regeln;
  /** Genaue Zahlen hinter jedem Wert */
  const zeilen: Record<string, (readonly [string, string])[]> = {
    gesundheit: [['Erholung am Tag', `+${zahl(bedarf.heilungProTag)}`], ['Ohne Nahrung am Tag', `−${zahl(100 / bedarf.tageBisTod.nahrung)}`], ['Ohne Wasser am Tag', `−${zahl(100 / bedarf.tageBisTod.wasser)}`],
      [`Langsamer unter ${gesundheit.schwachUnter}`, `${zahl(gesundheit.tempoSchwach * 100)} % Tempo`], ['Bettlägerig unter', zahl(gesundheit.bettlaegerigUnter)]],
    nahrung_wert: [['Sinkt am Tag in Ruhe', `−${zahl((100 / bedarf.tageBisLeer.nahrung) * p.verbrauch, 1)}`], ['Bei schwerer Arbeit', `× ${zahl(bedarf.belastung.schwer, 2)}`], ['Isst ab einem Wert von', zahl(bedarf.essenAb)]],
    wasser_wert: [['Sinkt am Tag in Ruhe', `−${zahl((100 / bedarf.tageBisLeer.wasser) * p.verbrauch * jahreszeitregeln(zustand.minute, inhalte).wasserbedarf, 1)}`], ['Bei schwerer Arbeit', `× ${zahl(bedarf.belastung.schwer, 2)}`], ['Trinkt ab einem Wert von', zahl(bedarf.essenAb)]],
    energie: [['Leichte Arbeit je Stunde', `−${energie.proArbeitsstunde.leicht}`], ['Mittlere Arbeit je Stunde', `−${energie.proArbeitsstunde.mittel}`], ['Schwere Arbeit je Stunde', `−${energie.proArbeitsstunde.schwer}`],
      ['Schlaf je Stunde', `+${zahl(energie.schlafProStunde * (s.personen.indexOf(p) < betten(s, inhalte) ? 1 : energie.faktorOhneBett), 1)}`], [`Langsamer unter ${energie.muedeUnter}`, `${zahl(energie.tempoMuede * 100)} % Tempo`]],
  };
  const brief = steckbrief(p, inhalte);
  const beste = besteFaehigkeiten(p, 1)[0];
  const { plan } = prognose(s, inhalte, zustand.minute);
  const taten = Object.keys(p.faehigkeiten).length > 0 ? inhalte.taetigkeiten.filter((t) => t.art !== 'feier' || s.feier) : [];
  return (
    <Dialog titel={p.name} bild={<Pixel bild="person" />} farbe="braun" {...rahmen}>
      <div className="steckbrief">
        <Portraet aussehen={brief?.aussehen ?? {}} gross />
        <dl>
          <dt>Alter</dt><dd>{p.alter} Jahre</dd>
          {brief && <><dt>Früher</dt><dd>{brief.frueher}</dd></>}
          <dt>Heute</dt><dd>{p.anfuehrer ? 'Führt die Siedlung an' : beste ? `${rang(beste[1])}, ${faehigkeitName(beste[0])}` : 'Hilft überall'}</dd>
          <dt>Gerade</dt><dd>{jetzt ? <button className="textknopf imtext" onClick={() => zeige({ art: 'taetigkeit', id: jetzt.id })}>{jetzt.name}</button> : p.taetigkeit === 'eigenarbeit' && s.eigenarbeit ? <button className="textknopf imtext" onClick={() => zeige({ art: 'platz', platz: s.eigenarbeit!.platz })}>{taetigkeitName(p.taetigkeit, inhalte)}</button> : taetigkeitName(p.taetigkeit, inhalte)}{p.ueberstunden && ' (Überstunden)'}</dd>
          <dt>Appetit</dt><dd>{p.verbrauch > 1 ? 'groß' : p.verbrauch < 1 ? 'klein' : 'normal'} ({zahl(p.verbrauch * 100)} %)</dd>
        </dl>
        {brief && <blockquote>„{brief.geschichte}“</blockquote>}
      </div>
      {p.ausfallBis !== null && <p className="fehler">Fällt noch {Math.ceil((p.ausfallBis - zustand.minute) / 1440)} Tage aus.</p>}
      <div className="wertknoepfe">
        {werte(p).map((w) => (
          <button key={w.id} onClick={() => zeige(w.id === 'moral' ? { art: 'moral', id: p.id } : { art: 'text', id: w.id, stand: `${zahl(w.n, 1)} von 100`, zeilen: zeilen[w.id] })}>
            <Pixel bild={w.bild} /><span><span className="zeile"><small>{w.name}{w.id === 'moral' && `: ${stimmungsText(p.moral)}`}</small><strong>{zahl(w.n)}</strong></span><Balken wert={w.n / 100} warn={w.n < w.grenze} name={w.name} farbe={w.farbe} /></span>
          </button>
        ))}
      </div>
      <Abschnitt titel="Fähigkeiten" bild="buch" farbe="lila">
        <div className="faehigkeiten">
          {FAEHIGKEITEN.map((f) => {
            const n = p.faehigkeiten[f] ?? 0;
            return (
              <button key={f} className={n > 0 ? '' : 'null'} onClick={() => zeige({ art: 'text', id: f, stand: `Stufe ${zahl(n, 2)} von ${HOECHSTSTUFE}, ${rang(n)}` })}>
                <Pixel bild={faehigkeitsbild(f)} /><span><span className="zeile"><small>{faehigkeitName(f)}</small><strong>{zahl(n, 2)}</strong></span><Balken wert={n / HOECHSTSTUFE} name={faehigkeitName(f)} /></span>
              </button>
            );
          })}
        </div>
      </Abschnitt>
      <Klappe titel="Arbeitstempo" bild="tempo" farbe="gruen" offen>
        <div className="kacheln">
          {taten.map((t) => <button key={t.id} className="kachel" onClick={() => zeige({ art: 'tempo', id: p.id, taetigkeit: t.id })}><Pixel bild={taetigkeitsbild(t.id)} /><span>{t.name}<strong>{zahl(arbeitstempo(p, t, inhalte) * 100)} %</strong></span></button>)}
        </div>
      </Klappe>
      <Klappe titel="Arbeit und Schicht" bild="uhr" farbe="blau" offen>
        <Stundenskala />
        <Tagesband plan={plan[p.id]!} minute={zustand.minute} inhalte={inhalte} />
        <Legende plaene={[plan[p.id]!]} inhalte={inhalte} />
        <div className="zweispaltig">
          <div>
            <div className="titelzeile"><h3>Feste Aufgabe</h3><InfoKnopf id="feste_aufgabe" name="Feste Aufgabe" /></div>
            <Auswahl name="Feste Aufgabe" wert={p.fest ?? ''} waehle={(w) => steuerung.befehl((z, i) => weiseZu(z, i, p.id, w || null))}
              werte={[['', 'Entscheidet selbst'], ...inhalte.taetigkeiten.map((t) => [t.id, `${t.name} (${zahl(arbeitstempo(p, t, inhalte) * 100)} %)`] as const)]} />
          </div>
          <div>
            <div className="titelzeile"><h3>Schicht</h3><InfoKnopf id="schicht" name="Schichten" /></div>
            <Schichtwahl steuerung={steuerung} p={p} />
          </div>
        </div>
        <small>Arbeit {uhrzeiten(x.arbeit)}, Schlaf {uhrzeiten(x.schlaf)}</small>
      </Klappe>
      <Klappe titel={p.regel ? 'Essen und Trinken (eigene Regeln)' : 'Essen und Trinken'} bild="gericht" farbe="orange">
        <h3>Heute</h3>{gegessen(p.gegessen)}
        <h3>Gestern</h3>{gegessen(p.gestern)}
        <small>Braucht am Tag etwa {zahl(bedarf.nahrungProTag * p.verbrauch, 1)} Nahrung und {zahl(bedarf.wasserProTag * p.verbrauch, 1)} l Wasser, bei schwerer Arbeit mehr.</small>
        <Essensregeln steuerung={steuerung} zustand={zustand} p={p} />
      </Klappe>
    </Dialog>
  );
}
