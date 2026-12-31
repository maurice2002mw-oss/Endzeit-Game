import type { Eintrag } from '../content/schema';
import type { Farbe } from './Bausteine';

/** Farben der Pixelbilder. `.` ist durchsichtig. */
const FARBEN: Record<string, string> = {
  k: '#1d1a17', w: '#efe9d8', g: '#a3a39a', d: '#62665f', b: '#7a4f2c', t: '#c59a5f', r: '#cf4a34', o: '#e08a33', y: '#f0cf5a',
  n: '#5f9a3f', l: '#a6cf62', u: '#3f7fc0', c: '#8fd0e8', p: '#8a5fb0', s: '#e2b48c', m: '#a5502f',
};

// Jede Zeile ist eine Pixelreihe, `/` trennt die Reihen.
const BILDER = {
  pinsel: '.......rr./......rrrr/.....grrr./....gggr../...tgg..../..tbt...../.tbt....../tbt......./bt........',
  // Werte
  gesundheit: '.rr...rr./rrrr.rrrr/rwrrrrrrr/rwrrrrrrr/rrrrrrrrr/.rrrrrrr./..rrrrr../...rrr.../....r....',
  nahrung: '.....n.../....nn.../.rrrbrrr./rrrrrrrrr/rwrrrrrrr/rwrrrrrrr/rrrrrrrrr/.rrrrrrr./..rr.rr..',
  wasser: '....u..../...uuu.../...ucu.../..uucuu../.uucuuuu./.ucuuuuu./.ucuuuuu./.uuuuuuu./..uuuuu..',
  energie: '....yyyy/...yyyy./..yyyy../.yyyyyy./...yyyy./...yyy../..yyy.../..yy..../..y.....',
  // Fähigkeiten
  kraft: '.dd.....dd./ddd.....ddd/ddd.....ddd/dddgggggddd/dddgggggddd/ddd.....ddd/ddd.....ddd/.dd.....dd.',
  ausdauer: '..mmmm..../..mmmm..../..mwmm..../..mmmm..../..mwmmm.../..mmmmmmm./.mmmmmmmmm/.kkkkkkkkk',
  geschick: '...s.s.s../.s.s.s.s../.s.s.s.s../.s.s.s.s../.sssssss.s/.sssssssss/.ssssssss./..ssssss../...ssss...',
  nahkampf: '........gw/.......gwg/......gwg./.....gwg../....gwg.../.b.gwg..../..bgg...../..bb....../.b..b...../b.........',
  fernkampf: '....r..../..rrrrr../.r..r..r./.r.....r./rrr.w.rrr/.r.....r./.r..r..r./..rrrrr../....r....',
  erkundung: '...ttttt.../..twwwwwt../.twwwwrwwt./.twwwrrwwt./.twwrkkwwt./.twwkkwwwt./.twwkwwwwt./..twwwwwt../...ttttt...',
  umgang: '.wwwwwwww./wwwwwwwwww/wwkwwkwwkw/wwwwwwwwww/wwwwwwwwww/.wwwwwwww./...www..../...ww...../...w......',
  bau: '...yyyyy.../..yyywyyy../.yyyywyyyy./.yyyywyyyy./.yyyywyyyy./yyyyyyyyyyy/ooooooooooo',
  handwerk: '.gggggg../gggggggg./gggggggg./.d.bb..d./...bb..../...bb..../...bb..../...bb..../...bb....',
  technik: '...gg.gg.../.g.ggggg.g./.ggggggggg./..ggdddgg../ggggd.dgggg/ggggd.dgggg/..ggdddgg../.ggggggggg./.g.ggggg.g./...gg.gg...',
  landwirtschaft: '....y..../..y.y.y../..yyyyy../...yyy.../..y.y.y../..yyyyy../...yyy.../....l..../..l.l..../...ll..../....l....',
  kochen: '...w..w.../..w..w..../...w..w.../.dddddddd./dddddddddd/.dggddddd./.dgdddddd./.dddddddd./..dddddd../..o.oo.o..',
  medizin: 'wwwwwwwww/wwwrrrwww/wwwrrrwww/wrrrrrrrw/wrrrrrrrw/wrrrrrrrw/wwwrrrwww/wwwrrrwww/wwwwwwwww',
  forschung: '..ggggg../...g.g.../...g.g.../...g.g.../..g...g../..gpppg../.gppwppg./gppppppwg/gpwpppppg/.ggggggg.',
  // Tätigkeiten und Zustände
  eimer: '..ggggg../.g.....g./g.......g/ddddddddd/duucuuucd/.duuuuud./.ddddddd./.ddddddd./..ddddd..',
  holz: '......bbb./....bbbtt./..bbbbttyt/bbbbbbtytt/ttbbbbbtt./tytbbbbb../ttytbbb.../.ttt......',
  stein: '...ggg...../..ggwgg..../.ggwgggggg./.gggggggwgg/ggggdggggdg/gggddggggdd/.dddddddddd',
  schlaf: '...ccc...ccc/..cc......c./.cc......c../.cc.....ccc./.cc........./.ccc....c.../..cccccc..../...cccc.....',
  frei: '..w..w..../...w..w.../.wwwwwwww./.wwwwwwwww/.wwwwwww.w/.wwwwwwwww/.wwwwwww../..wwwww.../.tttttttt.',
  bett: 'b........./b........./bww......./bwwuuuuuu./bwwuuuuuub/bbbbbbbbbb/b........b/b........b',
  moral: '..yyyyy../.yyyyyyy./yykyyykyy/yykyyykyy/yyyyyyyyy/ykyyyyyky/yykkkkkyy/.yyyyyyy./..yyyyy..',
  feier: 'b.........b/.bb.....bb./rrubbbbbygg/rr.uu.yy.gg/r..uu.yy..g/...u...y.../.....o...../....oyo..../...oyyyo.../...oywyo.../..bboyobb..',
  stern: '....y..../....y..../...yyy.../yyyywyyyy/.yyywyyy./..yyyyy../..yyyyy../.yyy.yyy./.yy...yy.',
  tresor: 'dddddddddd/dggggggggd/dgddddddgd/dgdyyddkgd/dgyddydkgd/dgdyyddkgd/dgddddddgd/dggggggggd/dddddddddd/.dd....dd.',
  // Waren
  rohnahrung: '.....n.n../....n.nn../.....nn.../...oooo.../..ooowoo../..oooooo../..owooo.../...oooo.../...ooo..../....o.....',
  brot: '..tttttt../.tttttttt./ttwttwttwt/tttttttttt/tttttttttt/.bbbbbbbb.',
  gericht: '..w..w..w./...w..w.../wwwwwwwwww/worolnorow/uuuuuuuuuu/.uuuuuuuu./..uuuuuu../...uuuu...',
  futter: '...tt.tt../...tttt.../....rr..../...tttt.../..tttttt../.ttylyttt./.ttlyltyt./.tttttttt./..tttttt..',
  flasche: '...uu.../...cc.../..cccc../.cccccc./.cuuuuc./.cwuuuc./.cwuuuc./.cuuuuc./.cuuuuc./.cccccc.',
  dose: '..ggggg../.ggggggg./.rrrrrrr./.rwrrrrr./.rwwwwwr./.rwrrrrr./.rwrrrrr./.ggggggg./..ggggg..',
  schmutzwasser: '....b..../...bbb.../...btb.../..bbtbb../.bbtbbbb./.btbbkbb./.btbbbbb./.bbbkbbb./..bbbbb..',
  kanister: '...ddd.kk/..d...dk./.rrrrrrr./.rrrrrrr./.rwrrrwr./.rrwrwrr./.rrrwrrr./.rrwrwrr./.rwrrrwr./.rrrrrrr.',
  bretter: '.tttttttttt/.tbtttttbtt/tttttttttt./.........../.tttttttttt/.tttbttttbt/tttttttttt./.........../.tttttttttt/tttttbtttt.',
  erz: '....ddd..../..dddoddd../.dyddddddd./.dddddodddd/ddodddddydd/dddddyddddd/.ddddddddd.',
  bauteil: '..gggg..../.gg..gg.../.g....g.../.gg..gg.../..gggggg../....gg.gg./.....gggg./......ggg.',
  munition: '.y..y..y./yyyyyyyyy/ooooooooo/ooooooooo/ooooooooo/ooooooooo/ooooooooo/mmmmmmmmm',
  gewehr: '........ddd/dddddddddd./dddddddddd./.bbbd....../bbb.d....../bb........./b..........',
  bombe: '......oy./.....d.o./...ddd.../..ddddd../.ddwdddd./.dwddddd./.ddddddd./..ddddd..',
  helm: '...nnnn.../..nnnnnn../.nnwnnnnn./.nwnnnnnn./nnnnnnnnnn/nnnnnnnnnn/n........n',
  weste: '.nn....nn./.nnn..nnn./.nnnnnnnn./..nnnnnn../..nllnll../..nnnnnn../..nllnll../..nnnnnn..',
  zelt: '.....b...../....ttt..../....tkt..../...ttktt.../..ttkkktt../.tttkkkttt./.ttkkkkktt./tttkkkkkttt',
  rucksack: '...bbb..../..mmmmm.../.mmmmmmm../.mttttttm./.mmmtmmmm./.mtttttmm./.mtmmmtmm./.mtttttmm./..mmmmm...',
  rad: '...dddd.../..dkkkkd../.dkggggkd./.dkg.ggkd./.dkgg.gkd./.dkggggkd./..dkkkkd../...dddd...',
  kiste: 'bbbbbbbbbb/bttttttttb/bbbbbbbbbb/btbttttbtb/bttbttbttb/btttbbtttb/bttbttbttb/btbttttbtb/bbbbbbbbbb',
  lasche: '..ggggg../.gg...gg./.g.....g./.gg...gg./..ggggg../.ggwgggg./.gg.k.gg./.ggggggg./..ggggg..',
  // Bedienung
  person: '...ssss.../...ssss.../...ssss.../....ss..../..uuuuuu../.uuuuuuuu./.s.uuuu.s./...uuuu.../...d..d.../...d..d...',
  haus: '....mm..../...mmmm.../..mmmmmm../.mmmmmmmm./mmmmmmmmmm/.tttttttt./.tyytbbtt./.tyytbbtt./.ttttbbtt.',
  uhr: '..ggggg../.gwwkwwg./gwwwkwwwg/gwwwkwwwg/gwwwkkkwg/gwwwwwwwg/gwwwwwwwg/.gwwwwwg./..ggggg..',
  tempo: 'l...l..../ll..ll.../lll.lll../llllllll./lll.lll../ll..ll.../l...l....',
  bilanz: '......nn./......nn./...yy.nn./...yy.nn./rr.yy.nn./rr.yy.nn./rr.yy.nn./ddddddddd',
  zettel: '....rr..../.yyyrryyy./.yyyyyyyy./.ybbbbbyy./.yyyyyyyy./.ybbbbbby./.yyyyyyyy./.ybbbyyyy./.yyyyyyyy.',
  buch: '.uuuuuuu./uuuuuuuuw/uuyyyyuuw/uuuuuuuuw/uuyyyuuuw/uuuuuuuuw/uuuuuuuuw/uwwwwwwww/.uuuuuuu.',
  regler: '..g..g..g./..g..y..g./..g..y..g./..y..g..g./..y..g..g./..g..g..y./..g..g..y./..g..g..g.',
} as const;
export type Bildname = keyof typeof BILDER;

type Weg = { farbe: string; d: string };
const wege = new Map<string, { breite: number; hoehe: number; wege: Weg[] }>();

/** Fasst gleiche Farben zu einem Pfad zusammen, damit auch viele Bilder schnell zeichnen. */
function zeichne(bild: string, farben: Record<string, string>) {
  const schluessel = bild + JSON.stringify(farben);
  const da = wege.get(schluessel);
  if (da) return da;
  const reihen = bild.split('/');
  const jeFarbe = new Map<string, string>();
  reihen.forEach((reihe, y) => {
    for (let x = 0; x < reihe.length; ) {
      let ende = x + 1;
      while (reihe[ende] === reihe[x]) ende++;
      const farbe = farben[reihe[x]!];
      if (farbe) jeFarbe.set(farbe, `${jeFarbe.get(farbe) ?? ''}M${x} ${y}h${ende - x}v1h${x - ende}z`);
      x = ende;
    }
  });
  const neu = { breite: Math.max(...reihen.map((r) => r.length)), hoehe: reihen.length, wege: [...jeFarbe].map(([farbe, d]) => ({ farbe, d })) };
  wege.set(schluessel, neu);
  return neu;
}

/** Kleines Pixelbild, rein schmückend: Der Name steht immer daneben oder im Text. */
export function Pixel({ bild, gross = false }: { bild: Bildname; gross?: boolean }) {
  const { breite, hoehe, wege: teile } = zeichne(BILDER[bild], FARBEN);
  const feld = Math.max(breite, hoehe);
  return (
    <svg className={gross ? 'pixel gross-bild' : 'pixel'} viewBox={`${(breite - feld) / 2} ${(hoehe - feld) / 2} ${feld} ${feld}`} shapeRendering="crispEdges" aria-hidden="true">
      {teile.map((t) => <path key={t.farbe} fill={t.farbe} d={t.d} />)}
    </svg>
  );
}

const WAREN: Record<string, Bildname> = {
  nahrung: 'rohnahrung', verarbeitete_nahrung: 'brot', gericht: 'gericht', futter: 'futter', wasser: 'flasche', softdrink: 'dose',
  schmutzwasser: 'schmutzwasser', strom: 'energie', treibstoff: 'kanister', holz: 'holz', stein: 'stein', bretter: 'bretter', balken: 'bretter',
};
const KATEGORIEN: Record<string, Bildname> = {
  rohstoff: 'erz', zwischenprodukt: 'bauteil', munition: 'munition', waffe_nah: 'nahkampf', waffe_fern: 'gewehr', wurfwaffe: 'bombe', werkzeug: 'handwerk',
  medizin: 'medizin', einrichtung: 'bett', schutz_kopf: 'helm', schutz_koerper: 'weste', schutz_haende: 'geschick', schutz_fuesse: 'ausdauer',
  rucksack: 'rucksack', expedition: 'zelt', fahrzeug: 'rad',
};
export const kategoriebild = (kategorie: string): Bildname => KATEGORIEN[kategorie] ?? 'kiste';
export const warenbild = (i: Pick<Eintrag<'items'>, 'id' | 'kategorie'>): Bildname => WAREN[i.id] ?? kategoriebild(i.kategorie);

const TAETIGKEITEN: Record<string, Bildname> = {
  brunnen: 'eimer', kueche: 'kochen', bauen: 'bau', feld: 'landwirtschaft', werkstatt: 'handwerk', holz: 'holz', stein: 'stein',
  schlaf: 'schlaf', frei: 'frei', bettlaegerig: 'bett', ausgefallen: 'bett', eigenarbeit: 'stern', feier: 'feier',
};
const FARBE: Record<string, Farbe> = {
  brunnen: 'blau', kueche: 'orange', bauen: 'gelb', feld: 'gruen', werkstatt: 'lila', holz: 'braun', stein: 'grau', feier: 'rot',
};
/** Jede Arbeit hat überall dieselbe Farbe, passend zum Tagesband. */
export const taetigkeitsfarbe = (id: string): Farbe => FARBE[id] ?? 'grau';
export const taetigkeitsbild = (id: string): Bildname => TAETIGKEITEN[id] ?? 'kiste';
export const faehigkeitsbild = (id: string): Bildname => (id in BILDER ? (id as Bildname) : 'buch');

// ---------- Porträts ----------

const GESICHT = '................/.....hhhhhh...../....hhhhhhhh..../...hhhhhhhhhh.../...hhhsssshhh.../...hsssssssss.../...ssesssseSs.../...ssesssseSs.../...ssssSSssss.../....ssssssss..../....ssmmmmss..../.....ssssss...../......SSSS....../....KkSSSSkK..../..kkkkkSSkkkkk../.kkKkkkkkkkkKkk.';
/** Pixel, die eine Frisur über das Gesicht legt: Reihe, Spalte, Text. */
const FRISUREN: Record<number, [number, number, string][]> = {
  2: [[4, 2, 'hh'], [5, 2, 'hh'], [6, 2, 'hh'], [7, 2, 'hh'], [8, 2, 'hh'], [9, 2, 'hh'], [10, 2, 'hh'], [11, 2, 'hh'], [4, 12, 'hh'], [5, 12, 'hh'], [6, 12, 'hh'], [7, 12, 'hh'], [8, 12, 'hh'], [9, 12, 'hh'], [10, 12, 'hh'], [11, 12, 'hh']],
  3: [[0, 6, 'hhhh'], [5, 3, 'h'], [5, 12, 'h'], [6, 3, 'h'], [6, 12, 'h']],
  4: [[1, 5, 'KKKKKK'], [2, 4, 'KkkkkkkK'], [3, 3, 'KkkkkkkkkK'], [4, 3, 'KKKKKKKKKK']],
};
export const HAAR = ['#8a8a84', '#2b211b', '#8a5a2e', '#a5452a', '#b9b6ad', '#d8b45c'];
export const HAUT = [['#e9bd97', '#cf9b72'], ['#e9bd97', '#cf9b72'], ['#b97f53', '#99633b'], ['#d3a072', '#b5804f'], ['#7d5033', '#643d25']];
export const KLEID = [['#6b7059', '#4f5442'], ['#4f6f8f', '#3a546e'], ['#b3563e', '#8c3f2c'], ['#c08a3e', '#96692b'], ['#5f8a4a', '#466a36'], ['#7a6a9a', '#5b4e77']];

export function Portraet({ aussehen, gross = false }: { aussehen: Record<string, number>; gross?: boolean }) {
  const reihen = GESICHT.split('/').map((r) => [...r]);
  const male = (y: number, x: number, t: string) => [...t].forEach((f, i) => (reihen[y]![x + i] = f));
  for (const [y, x, t] of FRISUREN[aussehen.frisur ?? 1] ?? []) male(y, x, t);
  if (aussehen.bart) { male(9, 4, 'hhsssshh'); male(10, 4, 'hhmmmmhh'); male(11, 5, 'hhhhhh'); }
  const wahl = <T,>(liste: T[], n = 0) => liste[n] ?? liste[0]!;
  const haut = wahl(HAUT, aussehen.haut);
  const kleid = wahl(KLEID, aussehen.kleid);
  const { wege: teile } = zeichne(reihen.map((r) => r.join('')).join('/'), {
    h: wahl(HAAR, aussehen.haar), s: haut[0]!, S: haut[1]!, e: '#1d1a17', m: '#8f4636', k: kleid[0]!, K: kleid[1]!,
  });
  return (
    <svg className={gross ? 'portraet gross-bild' : 'portraet'} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {teile.map((t) => <path key={t.farbe} fill={t.farbe} d={t.d} />)}
    </svg>
  );
}
