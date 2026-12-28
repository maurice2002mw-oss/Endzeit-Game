import { aendereEssensregel, loescheEssensregel, nachVorn } from '../engine/befehle';
import { fuellwert, item, type Essensregel, type Person } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Auswahl, Wahl } from './Bausteine';
import { InfoKnopf, useInfo } from './Infos';
import { Pixel, warenbild } from './Pixel';
import type { Steuerung } from './steuerung';
import { zahl } from './texte';

const GRENZEN = [0, 1, 2, 3, 5, 10, 20];

/** Regeln für alle (`p` = null) oder für eine Person. */
export function Essensregeln({ steuerung, zustand, p }: { steuerung: Steuerung; zustand: Zustand; p: Person | null }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const r = p?.regel ?? zustand.siedlung.regel;
  const aendere = (teil: Partial<Essensregel>) => steuerung.befehl((z) => aendereEssensregel(z, p?.id ?? null, teil));
  const rationen = inhalte.regeln.rationen.map((n) => [n, n === 1 ? 'Satt' : `${zahl(n * 100)} %`] as const);
  const nie = r.essen.every((id) => r.grenzen[id] === 0) || r.trinken.every((id) => r.grenzen[id] === 0);

  const grenze = (id: string, n: number | null) => {
    const { [id]: _, ...rest } = r.grenzen;
    aendere({ grenzen: n === null ? rest : { ...rest, [id]: n } });
  };
  const reihenfolge = (art: 'nahrung' | 'wasser') => {
    const feld = art === 'nahrung' ? 'essen' : 'trinken';
    return r[feld].map((id, n) => (
      <div className="platz" key={id}>
        <button className="textknopf" onClick={() => zeige({ art: 'item', id })}><span className="mitbild"><Pixel bild={warenbild(item(inhalte, id))} />{n + 1}. {item(inhalte, id).name}</span><small>füllt {zahl(fuellwert(inhalte, id, art), 1)}</small></button>
        <Auswahl name={`Höchstmenge ${item(inhalte, id).name}`} wert={String(r.grenzen[id] ?? '')} waehle={(w) => grenze(id, w === '' ? null : Number(w))}
          werte={[['', 'beliebig'], ...GRENZEN.map((g) => [String(g), g === 0 ? 'nie' : `max. ${g}`] as const)]} />
        <button disabled={n === 0} aria-label={`${item(inhalte, id).name} früher`} onClick={() => aendere({ [feld]: nachVorn(r[feld], id) })}>↑</button>
      </div>
    ));
  };
  if (p && !p.regel) {
    return (
      <>
        <p>{p.name} isst nach den Regeln für alle.</p>
        <button className="breit" onClick={() => aendere({})}>Eigene Regeln festlegen</button>
      </>
    );
  }
  return (
    <>
      <div className="titelzeile"><h3>Essen</h3><InfoKnopf id="essensregeln" name="Essensregeln" /></div>
      <Wahl name="Ration Essen" wert={r.rationNahrung} werte={rationen} waehle={(n) => aendere({ rationNahrung: n })} />
      {reihenfolge('nahrung')}
      <h3>Trinken</h3>
      <Wahl name="Ration Trinken" wert={r.rationWasser} werte={rationen} waehle={(n) => aendere({ rationWasser: n })} />
      {reihenfolge('wasser')}
      {nie && <p className="fehler">Achtung: Hier ist alles auf „nie“ gestellt. Das ist auf Dauer tödlich.</p>}
      {p && <button className="breit" onClick={() => steuerung.befehl((z) => loescheEssensregel(z, p.id))}>Wieder wie alle anderen</button>}
    </>
  );
}
