import { useState } from 'react';
import type { Eintrag, Inhalte } from '../content/schema';
import { feierstunden } from '../engine/arbeit';
import * as feste from '../engine/feste';
import type { Feier } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Balken, Wahl } from './Bausteine';
import { Dialog } from './Dialog';
import { InfoKnopf, useInfo, Waren } from './Infos';
import { Wochenberichte } from './Moral';
import { FAEHIGKEITEN } from './Person';
import { faehigkeitsbild, Pixel, type Bildname } from './Pixel';
import type { Steuerung } from './steuerung';
import { faehigkeitName, mengenText, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };

const TERMINE: Record<feste.Termin['art'], { bild: Bildname; name: (w: feste.Termin['wert'], i: Inhalte) => string }> = {
  fest: { bild: 'feier', name: (w, i) => i.anlaesse.find((a) => a.id === w)?.name ?? 'Fest' },
  ruhetag: { bild: 'frei', name: () => 'Ruhetag' },
  wochenbericht: { bild: 'moral', name: () => 'Wochenbericht' },
  jahreszeit: { bild: 'uhr', name: (w) => `Beginn: ${w}` },
  ernte: { bild: 'landwirtschaft', name: (w) => `Ernte, etwa ${zahl(Number(w))} Rohnahrung` },
};
const AKTIONSBILD: Record<Eintrag<'aktionen'>['art'], Bildname> = { essen: 'gericht', ruhetag: 'frei', lernen: 'buch' };
const BELOHNUNGSBILD: Record<Eintrag<'belohnungen'>['art'], Bildname> = { faehigkeit: 'buch', schwung: 'tempo', laschen: 'lasche', waren: 'kiste' };
const inTagen = (n: number) => (n <= 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`);

/** Reiter „Ereignisse“ im Bereich „Einwohner“: Kalender, Feste, gemeinsame Aktionen und Wochenberichte */
export function Ereignisse({ steuerung, zustand }: Props) {
  const [planen, setPlanen] = useState(false);
  const [aktion, setAktion] = useState<string | null>(null);
  const [lohn, setLohn] = useState(false);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const heute = Math.floor(zustand.minute / 1440);
  const a = inhalte.aktionen.find((x) => x.id === aktion);
  return (
    <>
      {s.belohnung && <button className="haupt breit" onClick={() => setLohn(true)}>Belohnung vom Fest wählen</button>}
      <Abschnitt titel="Fest" bild="feier" farbe="orange" rechts={<InfoKnopf id="feste" name="Feste" />}>
        {s.feier ? <Geplant steuerung={steuerung} zustand={zustand} f={s.feier} /> : (
          <><p className="leise">Gerade ist kein Fest geplant.</p><button className="haupt breit" onClick={() => setPlanen(true)}>Fest planen</button></>
        )}
      </Abschnitt>
      <Abschnitt titel="Gemeinsam etwas tun" bild="umgang" farbe="blau">
        <div className="kacheln">
          {inhalte.aktionen.map((x) => {
            const h = feste.aktionshindernis(zustand, x);
            return <button key={x.id} className={h ? 'kachel ruht' : 'kachel'} onClick={() => setAktion(x.id)}><Pixel bild={AKTIONSBILD[x.art]} /><span>{x.name}<small>{h ? aktionshindernisText(h, inhalte) : 'möglich'}</small></span></button>;
          })}
        </div>
      </Abschnitt>
      <Abschnitt titel="Kalender" bild="uhr" farbe="gelb">
        <ul className="termine">
          {feste.termine(zustand, inhalte).map((t) => <li key={t.art}><Pixel bild={TERMINE[t.art].bild} /><span>{TERMINE[t.art].name(t.wert, inhalte)}</span><small>{inTagen(t.tag - heute)}</small></li>)}
        </ul>
      </Abschnitt>
      <Abschnitt titel="Wochenbericht" bild="moral" farbe="rot" rechts={<InfoKnopf id="moral" name="Moral" />}><Wochenberichte steuerung={steuerung} zustand={zustand} /></Abschnitt>
      {planen && <Planung steuerung={steuerung} zustand={zustand} zu={() => setPlanen(false)} />}
      {a && <Aktion steuerung={steuerung} zustand={zustand} a={a} zu={() => setAktion(null)} />}
      {lohn && s.belohnung && <Belohnung steuerung={steuerung} zustand={zustand} faktor={s.belohnung.faktor} zu={() => setLohn(false)} />}
    </>
  );
}

function Geplant({ steuerung, zustand, f }: Props & { f: Feier }) {
  const zeige = useInfo();
  const [absage, setAbsage] = useState(false);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const stunden = feierstunden(f, inhalte);
  const speisen = feste.festessen(s, inhalte, f);
  const arbeit = Math.min(1, f.erledigt / stunden);
  const jetzt = feste.festnote(inhalte, f, arbeit, feste.gedeckt(s, speisen));
  const best = feste.festnote(inhalte, f);
  const vorbereitung = inhalte.taetigkeiten.find((t) => t.art === 'feier');
  return (
    <>
      <p><strong>{TERMINE.fest.name(f.anlass, inhalte)}</strong> {inTagen(f.tag - Math.floor(zustand.minute / 1440))}, {inhalte.regeln.feier.stunde} Uhr</p>
      <div className="zeile"><span>Vorbereitung</span><small>{zahl(Math.min(f.erledigt, stunden), 1)} von {zahl(stunden, 1)} Arbeitsstunden</small></div>
      <Balken wert={arbeit} name="Vorbereitung" />
      <h3>Essen und Getränke am Festtag</h3>
      <Waren mengen={speisen} inhalte={inhalte} lager={Object.fromEntries(Object.keys(speisen).map((id) => [id, (s.lager[id] ?? 0) + (s.privat[id] ?? 0)]))} />
      <small>Kommt aus dem Lager, der Rest aus deinem privaten Abteil. Tipp: Lege Speisen vorher dort hinein, dann isst sie bis zum Fest niemand weg.</small>
      <p>Stand jetzt: <strong>{jetzt.note.name}</strong>. Möglich: <strong>{best.note.name}</strong>.</p>
      <div className="reihe">
        {vorbereitung && <button onClick={() => zeige({ art: 'taetigkeit', id: vorbereitung.id })}>Arbeit regeln</button>}
        <button onClick={() => setAbsage(true)}>Absagen</button>
      </div>
      {absage && (
        <Dialog titel="Fest absagen?" bild={<Pixel bild="feier" />} farbe="orange" schliessen={() => setAbsage(false)} abbrechen="Doch feiern">
          <p>{f.erledigt === 0 ? 'Du bekommst das Material zurück.' : 'Das Material ist schon verarbeitet und verloren.'}</p>
          <button className="haupt" onClick={() => { setAbsage(false); steuerung.befehl((z, i) => feste.sageFestAb(z, i)); }}>Absagen</button>
        </Dialog>
      )}
    </>
  );
}

function Planung({ steuerung, zustand, zu }: Props & { zu: () => void }) {
  const { inhalte } = steuerung;
  const { feier } = inhalte.regeln;
  const [plan, setPlan] = useState<feste.Plan>({ anlass: inhalte.anlaesse[0]!.id, aufwand: inhalte.aufwand[0]!.id, vorbereitung: feier.vorbereitung[0]!.tage });
  const anlass = inhalte.anlaesse.find((a) => a.id === plan.anlass)!;
  const aufwand = inhalte.aufwand.find((a) => a.id === plan.aufwand)!;
  const h = feste.festhindernis(zustand, inhalte, plan);
  const { note, moral } = feste.festnote(inhalte, plan);
  const s = zustand.siedlung;
  return (
    <Dialog titel="Fest planen" bild={<Pixel bild="feier" />} farbe="orange" schliessen={zu}>
      <h3>Anlass</h3>
      {inhalte.anlaesse.map((a) => (
        <button key={a.id} className={a.id === plan.anlass ? 'sorte gewaehlt' : 'sorte'} aria-pressed={a.id === plan.anlass} onClick={() => setPlan({ ...plan, anlass: a.id })}>
          {a.name}<small>{a.jahreszeit > 0 ? `Nur im ${inhalte.zeit.jahreszeiten[a.jahreszeit - 1]}, +${a.moral} Moral extra` : 'Immer möglich'}</small>
        </button>
      ))}
      <p className="leise">{anlass.text}</p>
      <h3>Aufwand</h3>
      <Wahl name="Aufwand" wert={plan.aufwand} werte={inhalte.aufwand.map((a) => [a.id, a.name] as const)} waehle={(w) => setPlan({ ...plan, aufwand: w })} />
      <h3>Vorbereitung</h3>
      <Wahl name="Vorbereitung" wert={plan.vorbereitung} werte={feier.vorbereitung.map((v) => [v.tage, `${v.tage} Tage`] as const)} waehle={(w) => setPlan({ ...plan, vorbereitung: w })} />
      <Abschnitt titel="Das kostet es" bild="kiste" farbe="braun">
        <small>Sofort</small><Waren mengen={aufwand.material} inhalte={inhalte} lager={s.lager} />
        <small>Am Festtag</small><Waren mengen={feste.festessen(s, inhalte, plan)} inhalte={inhalte} lager={s.lager} />
        <small>{zahl(feierstunden({ ...plan }, inhalte), 1)} Arbeitsstunden Vorbereitung. Am Festtag ruht die Arbeit.</small>
      </Abschnitt>
      <Abschnitt titel="Das kann es werden" bild="moral" farbe="gruen">
        <p><strong>{note.name}</strong>: <span className="plus">+{moral} Moral</span> im nächsten Wochenbericht{note.belohnung > 0 ? ` und eine Belohnung nach Wahl${note.belohnung !== 1 ? ` (× ${zahl(note.belohnung, 1)})` : ''}` : ''}.</p>
        {note.belohnung === 0 && <small>Eine Belohnung gibt es ab „{feier.noten.find((n) => n.belohnung > 0)?.name}“. Dafür brauchst du mehr Aufwand oder Vorbereitung.</small>}
      </Abschnitt>
      {h && <p className="fehler">{festhindernisText(h, inhalte)}</p>}
      <button className="haupt" disabled={h !== null} onClick={() => { zu(); steuerung.befehl((z, i) => feste.planeFest(z, i, plan)); }}>Fest ansetzen</button>
    </Dialog>
  );
}

function Lernwahl({ zustand, wert, waehle, nurMitLehrer }: { zustand: Zustand; wert: string | null; waehle: (f: string) => void; nurMitLehrer: boolean }) {
  return (
    <div className="faehigkeiten">
      {FAEHIGKEITEN.map((f) => {
        const l = feste.lehrer(zustand.siedlung, f);
        return (
          <button key={f} aria-pressed={wert === f} className={wert === f ? 'gewaehlt' : ''} disabled={nurMitLehrer && (l?.faehigkeiten[f] ?? 0) <= 1} onClick={() => waehle(f)}>
            <Pixel bild={faehigkeitsbild(f)} /><span><small>{faehigkeitName(f)}</small><small className="block leise">{l ? `${l.name} ${zahl(l.faehigkeiten[f]!, 2)}` : 'niemand'}</small></span>
          </button>
        );
      })}
    </div>
  );
}

function Aktion({ steuerung, zustand, a, zu }: Props & { a: Eintrag<'aktionen'>; zu: () => void }) {
  const [f, setF] = useState<string | null>(null);
  const { inhalte } = steuerung;
  const h = feste.aktionshindernis(zustand, a);
  const kosten = feste.aktionskosten(zustand.siedlung, a);
  return (
    <Dialog titel={a.name} bild={<Pixel bild={AKTIONSBILD[a.art]} />} farbe="blau" schliessen={zu}>
      <p>{a.text}</p>
      <table className="tabelle"><tbody>
        <tr><td>Moral für alle</td><td className="plus">+{a.moral}</td></tr>
        {a.energie > 0 && <tr><td>Energie für alle</td><td className="minus">−{a.energie}</td></tr>}
        {a.art === 'lernen' && <tr><td>Gewählte Fähigkeit</td><td className="plus">+{zahl(a.wert, 2)}</td></tr>}
        <tr><td>Wieder möglich nach</td><td>{a.abstand_tage} Tagen</td></tr>
      </tbody></table>
      {Object.keys(kosten).length > 0 && <Waren mengen={kosten} inhalte={inhalte} lager={zustand.siedlung.lager} />}
      {a.art === 'lernen' && <><h3>Was soll geübt werden?</h3><small>Unterrichtet, wer es am besten kann. Die anderen lernen bis eine Stufe darunter.</small><Lernwahl zustand={zustand} wert={f} waehle={setF} nurMitLehrer /></>}
      {h && <p className="fehler">{aktionshindernisText(h, inhalte)}</p>}
      <button className="haupt" disabled={h !== null || (a.art === 'lernen' && !f)} onClick={() => { zu(); steuerung.befehl((z, i) => feste.fuehreAktionAus(z, i, a.id, f)); }}>{a.art === 'ruhetag' ? 'Morgen freigeben' : 'Los geht’s'}</button>
    </Dialog>
  );
}

function Belohnung({ steuerung, zustand, faktor, zu }: Props & { faktor: number; zu: () => void }) {
  const { inhalte } = steuerung;
  const [id, setId] = useState(inhalte.belohnungen[0]!.id);
  const [f, setF] = useState<string | null>(null);
  const b = inhalte.belohnungen.find((x) => x.id === id)!;
  const wert = (x: typeof b) => {
    const n = x.wert * faktor;
    switch (x.art) {
      case 'faehigkeit': return `+${zahl(n, 1)} für alle`;
      case 'schwung': return `${Math.round(n)} Tage lang ${zahl((inhalte.regeln.moral.schwungTempo - 1) * 100)} % schneller`;
      case 'laschen': return `${Math.round(n)} Laschen`;
      case 'waren': return mengenText(Object.fromEntries(Object.entries(x.waren).map(([w, m]) => [w, Math.round(m * n)])), inhalte);
    }
  };
  return (
    <Dialog titel="Was bleibt vom Fest?" bild={<Pixel bild="feier" />} farbe="orange" schliessen={zu}>
      {inhalte.belohnungen.map((x) => (
        <button key={x.id} className={x.id === id ? 'sorte rezept gewaehlt' : 'sorte rezept'} aria-pressed={x.id === id} onClick={() => setId(x.id)}>
          <Pixel bild={BELOHNUNGSBILD[x.art]} /><span>{x.name}: {wert(x)}<small>{x.text}</small></span>
        </button>
      ))}
      {b.art === 'faehigkeit' && <Lernwahl zustand={zustand} wert={f} waehle={setF} nurMitLehrer={false} />}
      <button className="haupt" disabled={b.art === 'faehigkeit' && !f} onClick={() => { zu(); steuerung.befehl((z, i) => feste.waehleBelohnung(z, i, id, f)); }}>Auswählen</button>
    </Dialog>
  );
}

function festhindernisText(h: feste.Festhindernis, inhalte: Inhalte): string {
  switch (h.art) {
    case 'geplant': return 'Es ist schon ein Fest geplant.';
    case 'belohnung': return 'Wähle zuerst die Belohnung vom letzten Fest.';
    case 'jahreszeit': return 'Der Festtag läge nicht in der passenden Jahreszeit.';
    case 'abstand': return `Zu kurz nach dem letzten Fest. Noch ${h.tage} ${h.tage === 1 ? 'Tag' : 'Tage'} warten oder länger vorbereiten.`;
    case 'gebaeude': return `Dafür brauchst du: ${inhalte.gebaeude.find((g) => g.id === h.fehlt)?.name}. Das kommt in einer späteren Etappe.`;
    case 'material': return `Es fehlen: ${mengenText(h.fehlt, inhalte)}.`;
  }
}
function aktionshindernisText(h: feste.Aktionshindernis, inhalte: Inhalte): string {
  switch (h.art) {
    case 'abstand': return `wieder ${inTagen(h.tage)}`;
    case 'festtag': return 'Morgen ist schon Festtag';
    case 'material': return `Es fehlen: ${mengenText(h.fehlt, inhalte)}`;
  }
}
