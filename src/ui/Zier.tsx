import { useEffect, useRef } from 'react';
import type { Eintrag, Inhalte } from '../content/schema';
import { schoenheit, schoenheitsbonus, zierstufe, type Zier } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { ausbaufaehig, gelaende, verschoenere, zierhindernis, zieroptionen, zierVon } from '../engine/zier';
import { Abschnitt } from './Bausteine';
import { Baustelle } from './Baustelle';
import { Dialog, type Rahmen } from './Dialog';
import { Beschreibung, InfoKnopf, useInfo, Waren } from './Infos';
import { Pixel } from './Pixel';
import type { Steuerung } from './steuerung';
import { bauhindernisText, zahl, zierName } from './texte';
import { r, streu } from './zeichnen';
import { maleVorschau } from './zierbilder';

type Props = { steuerung: Steuerung; zustand: Zustand };
const SOMMER = { tag: { laub: '#5f8a3c' }, belaubt: 1 };

function Zierbildchen({ art, fertig }: { art: string; fertig: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stand = fertig.join();
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    r(c, '#6b7345', 0, 0, 48, 50);
    for (let k = 0; k < 90; k++) r(c, k % 2 ? '#7a8350' : '#5c643a', streu(k, 1, 91) * 48, streu(k, 2, 91) * 50, 2, 1);
    maleVorschau(c, { id: '', art, fertig: stand ? stand.split(',') : [], imBau: false }, SOMMER);
  }, [art, stand]);
  return <canvas ref={ref} className="bauwerk" width={48} height={50} aria-hidden="true" />;
}

const hoechsteStufe = (x: Zier, inhalte: Inhalte) => Math.max(...inhalte.zierstufen.filter((e) => e.zier === x.art).map((e) => e.stufe));
/** Zustand in Worten. Fertiges mit eigenem Namen steht mit diesem da. */
function standText(x: Zier, inhalte: Inhalte): string {
  if (x.bau) return `Im Bau: ${zierstufe(inhalte, x.bau.ziel).name}`;
  const letzte = x.fertig.at(-1);
  if (letzte && inhalte.beschreibungen.some((b) => b.id === letzte)) return zierstufe(inhalte, letzte).name;
  return `Stufe ${x.fertig.length} von ${hoechsteStufe(x, inhalte)}`;
}

function wirkung(e: Eintrag<'zierstufen'>): string {
  const w = (name: string) => Number(e.werte[name] ?? 0);
  return [
    `Schönheit +${zahl(e.schoenheit)}`, w('lager_kg') > 0 && `Lagerplatz +${zahl(w('lager_kg'))} kg`, w('betten') > 0 && `${zahl(w('betten'))} Betten`, w('tank_l') > 0 && `Tank +${zahl(w('tank_l'))} l`,
  ].filter(Boolean).join(', ');
}

/** Ein Ort zum Verschönern: Stand, nächste Stufe oder Auswahl. */
export function ZierDialog({ steuerung, zustand, id, rahmen }: Props & { id: string; rahmen: Rahmen }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const ort = gelaende(inhalte, zustand.gebiet).zier.find((o) => o.id === id)!;
  const x = zierVon(s, id, ort.art);
  const optionen = zieroptionen(x, inhalte);
  const weiter = ausbaufaehig(x, inhalte);
  const letzte = x.fertig.at(-1);
  const eigenes = inhalte.beschreibungen.some((b) => b.id === letzte);
  return (
    <Dialog titel={eigenes ? zierstufe(inhalte, letzte!).name : zierName(id, inhalte)} bild={<Pixel bild="pinsel" />} farbe="gruen" {...rahmen}>
      <div className="hausbild"><Zierbildchen art={x.art} fertig={x.fertig} /></div>
      <Beschreibung inhalte={inhalte} id={eigenes ? letzte! : x.art} />
      <p>{inhalte.zier.find((e) => e.id === x.art)!.text}. Stufe {x.fertig.length} von {hoechsteStufe(x, inhalte)}.</p>
      {x.fertig.map((e) => <p key={e} className="zeile"><span>{zierstufe(inhalte, e).name}</span><small className="plus">{wirkung(zierstufe(inhalte, e))}</small></p>)}
      {x.bau && <Baustelle steuerung={steuerung} zustand={zustand} ort={id} zu={rahmen.schliessen} />}
      {!x.bau && optionen.length > 0 && <h3>{!weiter ? 'Umgestalten' : optionen.length > 1 ? 'Auswahl' : 'Nächste Stufe'}</h3>}
      {!x.bau && !weiter && optionen.length > 0 && <small>Ersetzt die bisherige Gestaltung nach Fertigstellung.</small>}
      {!x.bau && optionen.map((e) => {
        const h = zierhindernis(s, inhalte, x, e.id);
        return (
          <div key={e.id} className="karte bauwahl">
            <Zierbildchen art={x.art} fertig={[...x.fertig.slice(0, e.stufe - 1), e.id]} />
            <div><strong>{e.name}</strong><p>{wirkung(e)}</p><small>{e.stunden} Arbeitsstunden</small>{h && <small className="fehler">{bauhindernisText(h, inhalte)}</small>}</div>
            {Object.keys(e.material).length > 0 && <Waren mengen={e.material} inhalte={inhalte} lager={s.lager} />}
            {Object.keys(e.ertrag).length > 0 && <div className="ertrag"><small>Ertrag:</small> <Waren mengen={e.ertrag} inhalte={inhalte} /></div>}
            <button className="haupt" disabled={h !== null} onClick={() => steuerung.befehl((z, i) => verschoenere(z, i, id, e.id))}>{e.name}</button>
          </div>
        );
      })}
    </Dialog>
  );
}

/** Alle Orte auf einen Blick, unter „Baustellen“. */
export function Zieruebersicht({ steuerung, zustand }: Props) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const bonus = schoenheitsbonus(s, inhalte);
  const { moralMax } = inhalte.regeln.verschoenerung;
  return (
    <Abschnitt titel="Verschönern" bild="pinsel" farbe="gruen" rechts={<InfoKnopf id="verschoenern" name="Verschönern" />}>
      <div className="kennzahlen">
        <div><small>Schönheit</small><strong>{zahl(schoenheit(s, inhalte))}</strong></div>
        <div><small>Moral</small><strong>+{zahl(bonus.moral, 1)}/{zahl(moralMax)}</strong></div>
        <div><small>Festpunkte</small><strong>+{zahl(bonus.fest, 1)}</strong></div>
      </div>
      <div className="kacheln zierkacheln">
        {gelaende(inhalte, zustand.gebiet).zier.map((o) => {
          const x = zierVon(s, o.id, o.art);
          return <button key={o.id} className="kachel" onClick={() => zeige({ art: 'zier', id: o.id })}><Zierbildchen art={x.art} fertig={x.fertig} /><span>{zierName(o.id, inhalte)}<small>{standText(x, inhalte)}</small></span></button>;
        })}
      </div>
    </Abschnitt>
  );
}
