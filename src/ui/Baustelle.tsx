import type { Inhalte } from '../content/schema';
import { arbeitstempo, baustelle } from '../engine/arbeit';
import * as befehl from '../engine/befehle';
import { fertigUm, prognose } from '../engine/prognose';
import { gebaeude, zierstufe, type Bauort, type Siedlung } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { brichZierAb } from '../engine/zier';
import { Abschnitt, Balken } from './Bausteine';
import { useInfo, type Thema } from './Infos';
import { Personenzeile, Tempowert } from './Personenzeile';
import type { Steuerung } from './steuerung';
import { stundenText } from './Tagesband';
import { uhrzeit, zahl, zierName } from './texte';

/** Was an einem Ort gerade entsteht, egal ob Gebäude oder Verschönerung. */
export function bauvorhaben(s: Siedlung, inhalte: Inhalte, ort: Bauort): { name: string; was: string; ort: string; erledigt: number; stunden: number; thema: Thema } | null {
  if (typeof ort === 'string') {
    const x = s.zier[ort];
    if (!x?.bau) return null;
    const ziel = zierstufe(inhalte, x.bau.ziel);
    return { name: zierName(ort, inhalte), was: ziel.name, ort: 'Verschönern', erledigt: x.bau.erledigt, stunden: ziel.stunden, thema: { art: 'zier', id: ort } };
  }
  const b = s.bauplaetze[ort];
  if (!b?.bau) return null;
  return {
    name: gebaeude(inhalte, b.art).name, was: b.stufe > 0 ? `Ausbau auf Stufe ${b.stufe + 1}` : 'Neubau', ort: `Bauplatz ${ort + 1}`,
    erledigt: b.bau.erledigt, stunden: inhalte.regeln.bau.stufen[b.stufe]!.arbeitsstunden, thema: { art: 'platz', platz: ort },
  };
}

/** Eine Baustelle: wie weit, bis wann und wer hier baut. */
export function Baustelle({ steuerung, zustand, ort, zu }: { steuerung: Steuerung; zustand: Zustand; ort: Bauort; zu: () => void }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const t = inhalte.taetigkeiten.find((x) => x.art === 'bauen')!;
  const v = bauvorhaben(s, inhalte, ort)!;
  const dran = baustelle(s) === ort;
  const ende = fertigUm(s, inhalte, zustand.minute, ort);
  const tage = ende === null ? 0 : Math.floor(ende / 1440) - Math.floor(zustand.minute / 1440);
  const { plan } = prognose(s, inhalte, zustand.minute);
  const leute = dran ? s.personen.filter((p) => p.taetigkeit === t.id || plan[p.id]!.includes(t.id)) : [];
  return (
    <>
      <div className="karte">
        <strong>{v.was}</strong>
        <Balken wert={v.erledigt / v.stunden} name="Baufortschritt" />
        <small>{zahl(v.erledigt)} von {v.stunden} Arbeitsstunden</small>
        <small>{ende === null ? 'Fertigstellung nicht absehbar.' : `Fertigstellung ${tage === 0 ? 'heute' : tage === 1 ? 'morgen' : `in ${tage} Tagen`} gegen ${uhrzeit(ende, inhalte)} Uhr`}</small>
      </div>
      <Abschnitt titel="Bautrupp" bild="bau" farbe="gelb">
        {!dran && <p className="leise">Wartend. Andere Baustelle hat Vorrang.</p>}
        {dran && leute.length === 0 && <p className="fehler">Nächste 24 Stunden: niemand.</p>}
        {leute.map((p) => <Personenzeile key={p.id} p={p} inhalte={inhalte} text={p.taetigkeit === t.id ? 'im Einsatz' : stundenText(plan[p.id]!, (x) => x === t.id)} rechts={<Tempowert n={arbeitstempo(p, t, inhalte)} />} tippe={() => zeige({ art: 'person', id: p.id })} />)}
        <button className="haupt breit" onClick={() => zeige({ art: 'taetigkeit', id: t.id })}>Schichtplan: Bauen</button>
      </Abschnitt>
      <div className="reihe">
        {!dran && <button onClick={() => steuerung.befehl((z) => befehl.baueZuerst(z, ort))}>Zuerst bauen</button>}
        <button onClick={() => {
          if (typeof ort === 'number' && s.bauplaetze[ort]!.stufe === 0) zu();
          steuerung.befehl((z, i) => (typeof ort === 'number' ? befehl.brichBauAb(z, i, ort) : brichZierAb(z, i, ort)));
        }}>Bau abbrechen</button>
      </div>
    </>
  );
}
