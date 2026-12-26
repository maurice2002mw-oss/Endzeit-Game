import { createContext, useContext, useState, type ReactNode } from 'react';
import { baukosten, wirfWeg } from '../engine/befehle';
import { aenderung24h, fuellwert, gebaeude, gebaeudewert, item, menge, rezept, type Mengen } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Aenderung, Klappe, Stufenregler } from './Bausteine';
import { Dialog } from './Dialog';
import type { Steuerung } from './steuerung';
import { rezeptName, vorrat, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
export type Thema =
  | { art: 'text'; id: string; stand?: string }
  | { art: 'item'; id: string }
  | { art: 'rezept'; id: string };

const Kontext = createContext<(t: Thema) => void>(() => {});
/** Öffnet von überall ein Erklärfenster. */
export const useInfo = () => useContext(Kontext);

/** Erklärfenster liegen über allem anderen und lassen sich ineinander öffnen. */
export function InfoRahmen({ steuerung, zustand, children }: Props & { children: ReactNode }) {
  const [stapel, setStapel] = useState<Thema[]>([]);
  const thema = stapel.at(-1);
  const zu = () => setStapel((s) => s.slice(0, -1));
  const abbrechen = stapel.length > 1 ? 'Zurück' : 'Schließen';
  return (
    <Kontext value={(t) => setStapel((s) => [...s, t])}>
      {children}
      {thema && (
        <InfoFenster key={`${stapel.length}${thema.art}${thema.id}`} steuerung={steuerung} zustand={zustand} thema={thema} zu={zu} abbrechen={abbrechen} />
      )}
    </Kontext>
  );
}

function InfoFenster({ steuerung, zustand, thema, zu, abbrechen }: Props & { thema: Thema; zu: () => void; abbrechen: string }) {
  const { inhalte } = steuerung;
  if (thema.art === 'item') return <ItemInfo steuerung={steuerung} zustand={zustand} id={thema.id} zu={zu} abbrechen={abbrechen} />;
  if (thema.art === 'rezept') {
    return <Dialog titel={rezeptName(thema.id, inhalte)} schliessen={zu} abbrechen={abbrechen}><RezeptInfo steuerung={steuerung} zustand={zustand} id={thema.id} /></Dialog>;
  }
  const info = inhalte.infos.find((i) => i.id === thema.id);
  return (
    <Dialog titel={info?.name ?? 'Info'} schliessen={zu} abbrechen={abbrechen}>
      {thema.stand && <p className="gross">{thema.stand}</p>}
      <p>{info?.text ?? 'Dazu gibt es noch keine Erklärung.'}</p>
    </Dialog>
  );
}

/** Kleiner Knopf „i“ neben einer Überschrift. */
export function InfoKnopf({ id, name }: { id: string; name: string }) {
  const zeige = useInfo();
  return <button className="info" aria-label={`Erklärung: ${name}`} onClick={() => zeige({ art: 'text', id })}><i>i</i></button>;
}

/** Waren als antippbare Schilder. Mit `lager` steht dabei, ob genug da ist. */
export function Waren({ mengen, inhalte, lager }: { mengen: Mengen; inhalte: Steuerung['inhalte']; lager?: Mengen }) {
  const zeige = useInfo();
  return (
    <span className="waren">
      {Object.entries(mengen).map(([id, n]) => {
        const da = lager?.[id] ?? 0;
        return (
          <button key={id} className={lager && da < n ? 'fehlt' : ''} onClick={() => zeige({ art: 'item', id })}>
            {zahl(n, 1)} {item(inhalte, id).name}{lager && <small> (da: {vorrat(da)})</small>}
          </button>
        );
      })}
    </span>
  );
}

/** Zutaten, Ergebnis und Wirkung eines Rezepts. */
export function RezeptInfo({ steuerung, zustand, id }: Props & { id: string }) {
  const { inhalte } = steuerung;
  const r = rezept(inhalte, id);
  const roh = Object.entries(r.zutaten).reduce((n, [z, m]) => n + m * fuellwert(inhalte, z, 'nahrung'), 0);
  const fertig = r.menge * fuellwert(inhalte, r.ergebnis, 'nahrung');
  return (
    <>
      <h3>Zutaten</h3>
      <Waren mengen={r.zutaten} inhalte={inhalte} lager={zustand.siedlung.lager} />
      <h3>Ergibt</h3>
      <Waren mengen={{ [r.ergebnis]: r.menge }} inhalte={inhalte} />
      <p>
        {gebaeude(inhalte, r.station).name}{r.groesse > 1 && ` ab Stufe ${r.groesse}`}, {zahl(r.arbeitsstunden, 2)} Arbeitsstunden{r.wasser_l > 0 && `, ${zahl(r.wasser_l, 1)} l Schmutzwasser`}.
        {fertig > 0 && roh > 0 && ` Macht aus ${zahl(roh, 1)} Nahrungswert ${zahl(fertig, 1)}.`}
      </p>
    </>
  );
}

function ItemInfo({ steuerung, zustand, id, zu, abbrechen }: Props & { id: string; zu: () => void; abbrechen: string }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const { regeln } = inhalte;
  const s = zustand.siedlung;
  const i = item(inhalte, id);
  const da = Math.floor(menge(s, id) + 1e-6);
  const [n, setN] = useState(Math.min(10, da));
  const weg = Math.min(n, da);
  const fuellt = [
    fuellwert(inhalte, id, 'nahrung') > 0 && `${zahl(fuellwert(inhalte, id, 'nahrung'), 1)} Nahrung`,
    fuellwert(inhalte, id, 'wasser') > 0 && `${zahl(fuellwert(inhalte, id, 'wasser'), 1)} l Wasser`,
  ].filter(Boolean).join(' und ');
  const verderb = regeln.verderbProTag[id];
  const machbar = inhalte.rezepte.filter((r) => !r.forschung && r.groesse <= regeln.bau.maxStufe && regeln.bau.verfuegbar.includes(r.station));
  const herkunft = machbar.filter((r) => r.ergebnis === id);
  const nutzen = machbar.filter((r) => id in r.zutaten);
  const bauten = regeln.bau.verfuegbar.filter((art) => id in baukosten(inhalte, art, 1));
  const quellen = [
    ...inhalte.taetigkeiten.filter((t) => id in t.ertrag_h).map((t) => t.name),
    ...(id === 'nahrung' ? ['Ernte vom Feld'] : []),
    ...(id === 'schmutzwasser' ? ['Brunnen'] : []),
    ...(id === 'wasser' ? regeln.bau.verfuegbar.filter((g) => gebaeudewert(inhalte, g, 1, 'filter_tag') > 0).map((g) => `Filter im Gebäude „${gebaeude(inhalte, g).name}“`) : []),
  ];
  const wozu = [
    ...(id === 'schmutzwasser' ? ['Felder, Küche und als Vorstufe von Trinkwasser'] : []),
    ...(bauten.length > 0 ? [`Bauen: ${bauten.map((b) => gebaeude(inhalte, b).name).join(', ')}`] : []),
  ];
  const rezepte = (liste: typeof machbar) => (
    <span className="waren">{liste.map((r) => <button key={r.id} onClick={() => zeige({ art: 'rezept', id: r.id })}>{rezeptName(r.id, inhalte)}</button>)}</span>
  );
  return (
    <Dialog titel={i.name} schliessen={zu} abbrechen={abbrechen}>
      <div className="kennzahlen">
        <div><small>Auf Lager</small><strong>{zahl(da)}</strong></div>
        <div><small>24 Std.</small><strong><Aenderung n={aenderung24h(s, zustand.minute, id)} /></strong></div>
        <div><small>Gewicht</small><strong>{zahl(da * i.gewicht_kg, 1)} kg</strong></div>
      </div>
      {fuellt && <p>Ein Stück füllt <strong>{fuellt}</strong>.</p>}
      {verderb !== undefined && <p>Jeden Tag verderben {zahl(verderb * 100, 1)} %.</p>}
      {(quellen.length > 0 || herkunft.length > 0) && <h3>Woher?</h3>}
      {quellen.length > 0 && <p>{quellen.join(', ')}</p>}
      {herkunft.length > 0 && rezepte(herkunft)}
      {(wozu.length > 0 || nutzen.length > 0) && <h3>Wofür?</h3>}
      {wozu.map((w) => <p key={w}>{w}</p>)}
      {nutzen.length > 0 && rezepte(nutzen)}
      {!fuellt && wozu.length === 0 && nutzen.length === 0 && <p className="leise">Hat im Moment noch keinen Nutzen. Das ändert sich in späteren Etappen.</p>}
      {da > 0 && (
        <Klappe titel="Wegwerfen, um Platz zu schaffen">
          <Stufenregler name="Menge" wert={weg} schritt={10} min={0} setze={(x) => setN(Math.min(x, da))} />
          <button className="breit" disabled={weg <= 0} onClick={() => { zu(); steuerung.befehl((z) => wirfWeg(z, id, weg)); }}>Endgültig wegwerfen</button>
        </Klappe>
      )}
    </Dialog>
  );
}
