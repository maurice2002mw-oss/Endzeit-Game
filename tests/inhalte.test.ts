import { describe, expect, it } from 'vitest';
import { bericht, inhalte, inhaltsDateien } from '../src/content';
import { baueInhalte } from '../src/content/laden';

const mit = (aenderung: Record<string, string>) => baueInhalte({ ...inhaltsDateien, ...aenderung }).bericht.fehler.join('\n');
const plus = (datei: string, zeile: string) => mit({ [datei]: `${inhaltsDateien[datei]!.trimEnd()}\n${zeile}\n` });

describe('Inhalte des Spiels', () => {
  it('sind fehlerfrei', () => {
    for (const h of bericht.hinweise) console.info(`Hinweis: ${h}`);
    expect(bericht.fehler).toEqual([]);
  });
  it('sind vollständig', () => {
    expect(inhalte!.items).toHaveLength(146);
    expect(inhalte!.rezepte).toHaveLength(133);
    expect(inhalte!.gebaeude).toHaveLength(26);
    expect(inhalte!.forschung).toHaveLength(38);
    expect(inhalte!.gegner).toHaveLength(22);
    expect(inhalte!.orte).toHaveLength(35);
    expect(inhalte!.ereignisse).toHaveLength(40);
    expect(inhalte!.skills_anfuehrer).toHaveLength(90);
  });
  it('kommen typisiert an', () => {
    expect(inhalte!.gebaeude.find((g) => g.id === 'kueche')).toMatchObject({
      kosten_stufe1: { holz: 10, bretter: 20, stein: 10 }, neben: ['landwirtschaft', 'geschick'], forschung: null,
    });
    expect(inhalte!.gegner.find((g) => g.id === 'wolf')!.gruppengroesse).toEqual({ min: 2, max: 6 });
  });
  it('lassen sich um ein Gebiet erweitern, nur mit einem neuen Ordner', () => {
    const neu = baueInhalte({
      ...inhaltsDateien,
      'gebiet-03/gebiet.json': '{"nr":3,"name":"Probe"}',
      'gebiet-03/items.csv': 'id;name;kategorie;gewicht_kg;gebiet;preis;werte\nprobe;Probe;rohstoff;1;3;1;\n',
    });
    expect(neu.bericht.fehler).toEqual([]);
    expect(neu.inhalte!.items.find((i) => i.id === 'probe')!.herkunft).toBe('gebiet-03');
  });
});

describe('Inhaltsprüfung findet', () => {
  it('doppelte Kennungen', () => expect(plus('gebiet-02/items.csv', 'holz;Holz;rohstoff;1;2;1;')).toContain('„holz“ ist doppelt'));
  it('fehlende Verweise', () =>
    expect(plus('basis/rezepte.csv', 'bretter;1;einhorn=1;saegewerk;1;1;0;0;;probe;')).toContain('Zutat „einhorn“ gibt es nicht'));
  it('Kreise in der Forschung', () =>
    expect(plus('basis/forschung.csv', 'a;A;bau;1;1;b;x\nb;B;bau;1;1;a;x')).toContain('Kreis a → b → a'));
  it('unerreichbare Forschung', () => expect(plus('basis/forschung.csv', 'a;A;bau;1;1;harz;x')).toContain('unerreichbar'));
  it('Orte mit gleicher Raumauswahl', () =>
    expect(plus('basis/orte.csv', 'a;A;1;1;Dorf;garten|schlafzimmer|wohnkueche')).toContain('gleiche Raumauswahl wie wohnhaus'));
  it('Ereignisse ohne Aktion', () => expect(plus('basis/ereignisse.csv', 'a;A;B;;;')).toContain('keine Aktion'));
  it('falsche Zahlen und Spalten', () => {
    expect(plus('basis/items.csv', 'a;A;rohstoff;schwer;1;1;')).toContain('gewicht_kg: ');
    expect(plus('basis/items.csv', 'a;A')).toContain('2 Spalten statt 7');
  });
  it('Einträge im falschen Gebietsordner', () => expect(plus('gebiet-02/items.csv', 'a;A;rohstoff;1;1;1;')).toContain('liegt aber im Ordner'));
  it('Ordner ohne gebiet.json', () => expect(mit({ 'gebiet-09/items.csv': 'id\n' })).toContain('gebiet-09: gebiet.json fehlt'));
});

it('jede Fähigkeit hat eine Erklärung', () => {
  const da = new Set(inhalte!.infos.map((i) => i.id));
  const faehigkeiten = [...inhalte!.startleute.flatMap((p) => Object.keys(p.faehigkeiten)), ...inhalte!.taetigkeiten.flatMap((t) => [t.haupt, ...t.neben])];
  expect([...new Set(faehigkeiten)].filter((f) => f && !da.has(f))).toEqual([]);
});

describe('Texte', () => {
  const texte = new Map(inhalte!.beschreibungen.map((b) => [b.id, b.text]));
  it('alles, was es im Spiel schon gibt, hat eine Beschreibung', () => {
    const { bau } = inhalte!.regeln;
    const rezepte = inhalte!.rezepte.filter((r) => !r.forschung && r.groesse <= bau.maxStufe && bau.verfuegbar.includes(r.station));
    const da = [bau.hauptgebaeude, ...bau.verfuegbar, 'schmutzwasser', ...Object.keys(inhalte!.start.vorrat), ...rezepte.flatMap((r) => [r.ergebnis, ...Object.keys(r.zutaten)])];
    const zier = inhalte!.zier.map((x) => x.id);
    const ergebnisse = inhalte!.zierstufen.filter((x) => x.stufe === Math.max(...inhalte!.zierstufen.filter((y) => y.zier === x.zier).map((y) => y.stufe)) && /ruine|flaeche/.test(x.zier)).map((x) => x.id);
    expect([...da, ...zier, ...ergebnisse].filter((id) => !texte.has(id))).toEqual([]);
  });
  it('sachliche Texte sprechen niemanden an und stellen keine Fragen', () => {
    const sachlich = [...inhalte!.infos, ...inhalte!.dringlichkeit, ...inhalte!.belohnungen, ...inhalte!.aktionen, ...inhalte!.pinnwand].map((x) => x.text);
    expect(sachlich.filter((t) => /\?|\b([Dd]u|[Dd]ein\w*|[Dd]ir|[Dd]ich)\b/.test(t))).toEqual([]);
  });
});
