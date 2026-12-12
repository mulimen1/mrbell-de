// BWL Max: runder Kopf mit blondem Mittelscheitel und dunkelgrünem Quarter-Zip-Kragen.
// Blinzelt, schaut dem Cursor nach. Zustände: idle, think, happy, sad, talk, smug, sleep.
// Kopf, Augen, Mund und Kragen sind Vektor (in jeder Größe scharf), die Haare ein hochaufgelöstes Bild.
// Der Kragen liegt hinter dem Kopf: Der Kopf bewegt sich wie immer, die Schultern gehen leicht mit.
import { ACCENTS, accentChoices } from './theme.js';
const NS = 'http://www.w3.org/2000/svg';
const faces = new Set();
// Köpfe außerhalb des Bildschirms rechnen nicht mit (spart beim Scrollen Arbeit, v. a. mit mehreren Figuren auf einer Seite)
const VIS = (() => { try { return new IntersectionObserver(es => es.forEach(e => { const f = e.target.__face; if (f) f.vis = e.isIntersecting; }), { rootMargin: '80px' }); } catch (e) { return null; } })();
// Haare einmal vorladen und dekodieren, damit jeder Kopf sofort mit Frisur erscheint
const HAIR_SRC = '/tutor/img/max-hair.webp?v=2';
const HAIR_IMG = new Image(); HAIR_IMG.src = HAIR_SRC;
const COLLAR_SRC = '/tutor/img/max-collar.webp?v=5';
const COLLAR_IMG = new Image(); COLLAR_IMG.src = COLLAR_SRC;
// Weihnachten: Max trägt vom 1. Dezember bis 6. Januar eine Weihnachtsmütze (danach automatisch wieder ohne)
export const XMAS = () => { try { if (/[?&]xmas=0/.test(location.search)) return false; if (/[?&]xmas=1/.test(location.search)) return true; } catch (e) {} const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); };
const HAT_SRC = '/tutor/img/max-xmas-hat.webp?v=1';
try { if (XMAS() && !('mxhead' in document.documentElement.dataset)) document.documentElement.dataset.mxhead = localStorage.getItem('tutor.look.off') === '1' ? 'none' : 'santa'; } catch (e) {}
const HAT = [240, -30, 560, -7];
// BWL Marie: gezeichnetes Bild (ChatGPT), Augen/Mund/Brauen kommen animiert aus dem Code. Vier Varianten: normal/Weihnachten, mit/ohne Kragen (ohne Kragen = mit Oberteil)
const MI = (cls, f) => `<image class="fz-mi ${cls}" href="/tutor/img/${f}.webp?v=2" x="13.3" y="2.9" width="999.6" height="999.6"/>`;
const MARIE_IMG = MI('fz-mi-b', 'marie-base') + MI('fz-mi-bn', 'marie-base-nc') + MI('fz-mi-x', 'marie-xmas') + MI('fz-mi-xn', 'marie-xmas-nc');
// Marie: Jackett als eigene Ebene, damit „Oberteil-Farbe“ auch bei ihr wirkt (wie Max' Kragen)
const MARIE_TOPIMG = '<g class="fz-collar fz-mcol">' + MI('fz-mi-b', 'marie-base-top') + MI('fz-mi-x', 'marie-xmas-top') + MI('fz-mi-bd', 'marie-body') + '</g>';
if (XMAS()) { const hi = new Image(); hi.src = HAT_SRC; }
// Max' Kleiderschrank (mit Ticket): Frisuren und Zubehör sind gezeichnete Bilder (ChatGPT, freigestellt) in tutor/img/wd/.
// Jedes Teil sitzt an festen Koordinaten im Kopf-Raster (viewBox 140 110 750 790; Kopf: Mitte 512/492, Radius 262).
// Bilder werden erst geladen, wenn ein Teil wirklich zu sehen ist (fillAcc) – sonst lädt keine Seite unnötig Grafiken.
const WD = '/tutor/img/wd/', WDV = '?v=6';
// [Datei, Breite, Höhe des Bildes (px), Mitte x, oben y, Breite im Raster]. Brillen: Glasmitten exakt auf den Augen (415/610, 518), Augen passen ganz ins Glas, Mund bleibt frei
const GEO = {
  style: { 'mlang': ['mlang', 1000, 1231, 508.9, -6.9, 900.0], 'mwellen': ['mwellen', 1000, 1113, 511.2, -8.1, 997.5], 'mlocken': ['mlocken', 1000, 1096, 511.2, -7.5, 1012.5], 'mzopf': ['mzopf', 1000, 1366, 566.2, -116.2, 887.5], 'mseitenzopf': ['mseitenzopf', 1000, 1474, 508.3, -13.8, 817.5], 'mzoepfe': ['mzoepfe', 1000, 1364, 511.9, -15.0, 825.0], 'mpony': ['mpony', 1000, 1227, 514.1, -16.2, 912.5], 'mdutt': ['mdutt', 1000, 1539, 512.4, -134.4, 802.5], locken: ['locken', 343, 214, 512, 112, 720], buzz: ['buzz', 293, 185, 512, 168, 600], tolle: ['tolle', 317, 216, 512, 96, 690], bun: ['bun', 285, 265, 512, 10, 610], surfer: ['surfer', 362, 238, 512, 120, 760], banker: ['banker', 297, 207, 512, 118, 680], iro: ['iro', 275, 237, 512, 40, 640], afro: ['afro', 376, 263, 512, 60, 820], seitenscheitel: ['x-h-seitenscheitel', 615, 428, 510, 14, 755], undercut: ['x-h-undercut', 594, 399, 515, 66, 696], lockenkurz: ['h-lockenkurz', 132, 107, 512, 115, 700], dreads: ['h-dreads', 129, 131, 512, 55, 760], pony: ['x-h-pony', 613, 420, 513, 28, 712], messy: ['h-messy', 137, 109, 512, 75, 720], fade: ['x-h-fade', 577, 418, 510, 99, 694], lang: ['h-lang', 152, 171, 512, 85, 820], wellen: ['h-wellen', 144, 176, 512, 85, 820], zopf: ['h-zopf', 127, 160, 512, -5, 760], dutt: ['h-dutt', 117, 147, 512, 5, 700], bob: ['h-bob', 138, 127, 512, 105, 760], ponylang: ['h-ponylang', 158, 180, 512, 95, 780], zoepfe: ['h-zoepfe', 108, 164, 512, 115, 760], lockenlang: ['h-lockenlang', 154, 187, 512, 95, 820], spacebuns: ['h-spacebuns', 153, 147, 512, 115, 700], pixie: ['h-pixie', 137, 113, 512, 30, 720], 'lang': ['z-lang', 1100, 1141, 512, -57, 960], 'wellen': ['z-wellen', 1100, 1127, 512, -60, 990], 'lockenlang': ['z-lockenlang', 1100, 1086, 512, -44, 1000], 'dreads': ['z-dreads', 1100, 1030, 512, -41, 950] },
  head: { 'krone': ['y-krone', 1100, 691, 512, -13, 520], 'kopfhoerer': ['y-kopfhoerer2', 1100, 689, 512, 74, 758, 560], 'muetze': ['y-muetze', 1100, 950, 512, -116, 590], 'cap': ['y-cap', 1100, 787, 512, -33, 600], 'capback': ['x-capback', 502, 353, 516, -100, 645], 'doktorhut': ['y-doktorhut', 1100, 686, 512, 31, 700], 'zylinder': ['y-zylinder', 1100, 753, 512, -96, 610], 'fischerhut': ['y-fischerhut', 1100, 660, 512, -2, 650], 'cowboy': ['y-cowboy', 1100, 589, 512, -48, 780], 'barett': ['y-barett', 1100, 659, 512, 22, 600], 'partyhut': ['x-partyhut', 422, 533, 535, -186, 393], 'stirnband': ['y-stirnband', 1100, 495, 512, 215, 560], 'heiligenschein': ['x-heiligenschein', 580, 264, 513, -16, 470], 'katze': ['y-katze', 1100, 688, 512, 60, 600], 'wikinger': ['y-wikinger', 1100, 715, 512, -16, 610], 'lorbeer': ['z-lorbeer', 1100, 612, 512, 101, 600], 'blumenkranz': ['z-blumenkranz', 1100, 630, 512, 91, 600], 'schleife': ['z-schleife', 1100, 890, 512, -50, 600], 'hase': ['z-hase', 1100, 869, 512, -39, 600], 'rentier': ['z-rentier', 1100, 818, 512, -11, 600], 'hibiskus': ['z-hibiskus', 1100, 755, 512, 23, 600], 'tiara': ['z-tiara', 1100, 804, 512, -4, 600], 'ohrenschuetzer': ['z-ohrenschuetzer2', 1100, 534, 512, 125, 986, 500] },
  eyes: { 'brille': ['x-brille', 596, 242, 512, 434, 403], 'rund': ['z-rund', 1100, 529, 512, 417, 430], 'sonnenbrille': ['x-sonnenbrille', 606, 275, 512, 435, 355], 'sonne': ['z-sonne', 1100, 457, 512, 436, 426], 'herz': ['z-herz', 1100, 550, 512, 421, 426], 'stern': ['x-stern', 613, 296, 512, 433, 343], 'ski': ['z-ski', 1100, 638, 512, 378, 488], 'monokel': ['x-monokel', 387, 455, 610, 459, 137], 'cateye': ['z-cateye', 1100, 486, 514, 437, 406], 'klar': ['z-klar', 1100, 476, 514, 436, 421], 'skiweiss': ['z-skiweiss', 1100, 624, 512, 376, 491], 'schlafmaske': ['z-schlafmaske', 1100, 679, 512, 355, 482], 'schnorchel': ['z-schnorchel', 1100, 994, 501, 299, 440] },
  neck: { 'fliege': ['x-fliege', 573, 328, 512, 730, 192], 'fliege-schwarz': ['x-fliege-schwarz', 571, 332, 512, 730, 194], 'fliege-punkte': ['x-fliege-punkte', 573, 325, 512, 730, 192], 'krawatte': ['x-krawatte', 261, 614, 512, 749, 93], 'krawatte-streifen': ['x-krawatte-streifen', 273, 586, 513, 749, 90], 'krawatte-schmal': ['x-krawatte-schmal', 164, 586, 511, 748, 74], 'kette': ['x-kette', 553, 462, 512, 720, 234], 'perlen': ['x-perlen', 568, 451, 511, 721, 242], 'halstuch': ['z-halstuch', 1100, 688, 512, 715, 300], 'schal': ['z-schal', 1100, 647, 512, 705, 330], 'medaille': ['x-medaille', 454, 588, 513, 712, 150] },
  beard: { 'bart': ['hd-bart', 572, 513, 512, 540, 480] },
  face: { 'opmaske': ['z-opmaske', 1100, 641, 512, 572, 380], 'katzenmaske': ['z-katzenmaske', 1100, 638, 512, 572, 380], 'bandana': ['z-bandana', 1100, 688, 512, 572, 400], 'creolen': ['z-creolen', 1941, 261, 512, 598, 523], 'perlenohr': ['z-perlenohr', 1941, 304, 512, 594, 523] },
  shirt: { 'hemd': ['x-t-hemd', 619, 345, 512, 589, 563], 'hemdkrawatte': ['x-t-hemdkrawatte', 619, 347, 512, 589, 564], 'rolli': ['x-t-rolli', 616, 393, 512, 587, 560], 'hoodie': ['x-t-hoodie', 616, 413, 512, 588, 566], 'strick': ['x-t-strick', 620, 350, 512, 588, 561], 'anzug': ['x-t-anzug', 619, 350, 511, 587, 564], 'polo': ['x-t-polo', 619, 350, 512, 587, 561], 'trikot': ['x-t-trikot', 622, 352, 514, 589, 565] }
};
// optional 7. Wert: eigene Höhe (z. B. Kopfhörer: Bügel liegt auf den Haaren, Muscheln auf den Ohren)
const img = ([f, w, hh, cx, y, W, H]) => `<image data-h="${WD}${f}.webp${WDV}" x="${cx - W / 2}" y="${y}" width="${W}" height="${H || Math.round(W * hh / w)}" preserveAspectRatio="none"/>`;
// Ben 12.12.: Marie-Frisuren saßen zu hoch (Haaransatz über dem Kopf, Kopf-Umriss oben sichtbar) – 18 Einheiten tiefer, vorn deckt das Haar den Oberkopf ab (siehe mFront)
for (const id of ['mlang', 'mwellen', 'mlocken', 'mzopf', 'mseitenzopf', 'mzoepfe', 'mpony', 'mdutt']) if (GEO.style[id]) GEO.style[id][4] += 18;
export const ACC = {};
// BWL Marie hat mehr Haarvolumen und eine andere Kinnlinie: eigene Koordinaten, wo nötig (sonst die von Max)
const GEO_M = {
  head: { 'kopfhoerer': ['y-kopfhoerer2', 1100, 689, 512, 7, 758, 640], 'partyhut': ['x-partyhut', 422, 533, 538, -310, 440], 'stirnband': ['y-stirnband', 1100, 495, 512, 190, 600], 'heiligenschein': ['x-heiligenschein', 580, 264, 513, -120, 526], 'katze': ['y-katze', 1100, 688, 512, 10, 640], 'lorbeer': ['z-lorbeer', 1100, 612, 512, 54, 640], 'blumenkranz': ['z-blumenkranz', 1100, 630, 512, 43, 640], 'schleife': ['z-schleife', 1100, 890, 512, -108, 640], 'hase': ['z-hase', 1100, 869, 512, -96, 640], 'rentier': ['z-rentier', 1100, 818, 512, -66, 640], 'hibiskus': ['z-hibiskus', 1100, 755, 512, -29, 640], 'tiara': ['z-tiara', 1100, 804, 512, -58, 640], 'ohrenschuetzer': ['z-ohrenschuetzer2', 1100, 534, 512, 82, 986, 554] },
  face: { 'creolen': ['z-creolen', 1941, 261, 512, 556, 558], 'perlenohr': ['z-perlenohr', 1941, 304, 512, 552, 558] },   // Ben 12.12.: hängen direkt am Ohrstecker, nicht darunter
  shirt: { 'hemd': ['x-t-hemd', 619, 345, 512, 629, 608], 'hemdkrawatte': ['x-t-hemdkrawatte', 619, 347, 512, 629, 609], 'rolli': ['x-t-rolli', 616, 393, 512, 627, 605], 'hoodie': ['x-t-hoodie', 616, 413, 512, 628, 611], 'strick': ['x-t-strick', 620, 350, 512, 628, 606], 'anzug': ['x-t-anzug', 619, 350, 511, 627, 609], 'polo': ['x-t-polo', 619, 350, 512, 627, 606], 'trikot': ['x-t-trikot', 622, 352, 514, 629, 610] },
  neck: { 'schal': ['z-schal', 1100, 647, 512, 700, 360], 'halstuch': ['z-halstuch', 1100, 688, 512, 715, 300] }
};
for (const [slot, o] of Object.entries(GEO)) { ACC[slot] = {}; for (const [id, g] of Object.entries(o)) ACC[slot][id] = (u, marie) => img((marie && GEO_M[slot]?.[id]) || g); }
export const _geo = (slot, id, v, marie) => { if (marie) (GEO_M[slot] = GEO_M[slot] || {})[id] = v; else GEO[slot][id] = v; const g = GEO[slot][id]; ACC[slot][id] = (u, m) => img((m && GEO_M[slot]?.[id]) || g); };
ACC.head = Object.assign({ santa: () => `<image data-h="${HAT_SRC}" x="${HAT[0]}" y="${HAT[1]}" width="${HAT[2]}" height="${HAT[2] * 514 / 800}" transform="rotate(${HAT[3]} 512 300)"/>` }, ACC.head);
// Hüte: Unterkante jedes Hutbilds (Anteil an Breite/Höhe, 0–1000). Haare über dieser Linie verschwinden unter dem Hut –
// so sitzt der Hut AUF dem Kopf statt oben auf der Frisur zu kleben (gilt für Max und Marie gleich)
const BRIM = {
  cap: '0,788 42,981 84,997 125,991 166,971 208,945 250,922 292,903 333,887 375,874 416,865 458,859 500,858 541,859 583,864 625,874 666,887 707,903 749,922 791,947 833,972 875,992 915,997 957,977 999,793',
  fischerhut: '1,915 43,980 84,995 125,995 167,980 209,961 251,942 292,927 334,915 375,905 416,898 458,892 500,891 542,892 584,897 625,903 666,914 708,926 749,941 791,959 833,980 875,995 916,997 957,979 999,911',
  krone: '0,369 42,512 84,986 125,981 166,942 208,918 250,900 292,886 333,876 375,868 416,863 458,860 500,860 541,860 583,863 625,868 666,876 707,886 749,900 791,919 833,944 875,986 915,981 957,499 999,368',
  muetze: '0,887 42,987 84,998 125,975 166,952 208,934 250,920 292,909 333,901 375,895 416,889 458,886 500,885 541,886 583,888 625,894 666,900 707,908 749,919 791,932 833,949 875,973 915,998 957,987 999,889',
  zylinder: '1,817 43,938 84,976 125,995 167,996 209,985 250,977 292,968 334,961 375,955 416,952 458,950 500,948 541,950 583,952 625,955 665,960 707,968 749,976 790,987 832,996 874,995 915,976 956,936 998,821',
  doktorhut: '55,357 92,439 129,465 165,488 203,634 240,687 277,688 315,665 352,646 389,631 425,622 463,617 500,615 537,618 575,622 611,633 648,647 685,666 723,690 760,682 797,614 835,465 871,465 908,439 945,357',
  cowboy: '1,652 43,864 84,946 125,990 167,981 209,886 251,852 292,837 334,829 375,830 416,844 458,854 500,857 542,856 584,846 625,832 666,829 708,837 749,852 791,886 833,983 875,990 916,946 957,861 999,625',
  barett: '0,783 42,938 84,982 125,997 166,992 208,964 249,920 291,882 333,848 375,821 416,797 457,777 499,762 541,751 582,742 624,737 665,736 707,741 749,748 790,760 832,780 874,807 915,737 956,622 998,470',
  wikinger: '0,372 42,586 84,660 125,996 166,969 208,934 250,910 292,895 333,883 375,871 416,864 458,860 500,860 541,860 583,866 625,873 666,883 707,894 749,910 791,934 833,968 875,996 915,662 957,587 999,378'
};
const brimPath = (id, marie) => {
  const b = BRIM[id], g = (marie && GEO_M.head?.[id]) || GEO.head[id]; if (!b || !g) return '';
  const [, w, hh, cx, y, W, H0] = g, H = H0 || Math.round(W * hh / w), x0 = cx - W / 2;
  const P = b.split(' ').map(t => t.split(',').map(Number)).map(([px, py]) => [Math.round(x0 + px * W / 1000), Math.round(y + py * H / 1000)]);
  const [l, r] = [P[0], P[P.length - 1]];
  // seitlich schräg nach oben auslaufen: Haare direkt neben dem Hut verschwinden mit, weiter außen bleiben sie
  return `M${l[0] - 260} ${l[1] - 260} L${P.map(p => p.join(' ')).join(' L')} L${r[0] + 260} ${r[1] - 260} L1500 ${r[1] - 260} L1500 1600 L-500 1600 L-500 ${l[1] - 260} Z`;
};
const HAT_CLIP = (u, marie) => Object.keys(BRIM).map(id => `<clipPath id="${u}-hc-${id}"><path d="${brimPath(id, marie)}"/></clipPath>`).join('');
const HAIR_SEL = '.fz-hair, .fz-a-style image:not(.fz-mear), .fz-body > image.fz-mi, .fz-mback, .fz-mfront';
// Hohe Frisuren/Hüte ragen über den Rahmen (oben y=110): dann den Bildausschnitt nach oben vergrößern, damit nie etwas abgeschnitten wird
// (unten bleibt alles gleich, die Figur wird nur so viel kleiner wie nötig)
function fitBox(el, src) {
  const svg = el.querySelector(':scope > svg'); if (!svg || el.classList.contains('fz-nofit') || el.closest('.wd-stage')) return;
  const marie = el.classList.contains('fz-marie'); let top = 110;
  const g1 = src.mxstyle && GEO.style[src.mxstyle]; if (g1) top = Math.min(top, g1[4]);
  const hd = src.mxhead; const g2 = hd && hd !== 'none' && hd !== 'santa' && ((marie && GEO_M.head?.[hd]) || GEO.head[hd]);
  if (g2) top = Math.min(top, g2[4]);
  // Weihnachtsmütze ohne eigene Frisur: Max' Mützenbild reicht bis y −48, Maries bis y 8 – Kreis so weit vergrößern, dass die Mütze ganz drin ist
  if (hd === 'santa' && !g1) top = Math.min(top, marie ? 2 : -54);
  top = top < 110 ? top - 6 : 110;
  const hh = 900 - top, w = hh * 750 / 790;
  svg.setAttribute('viewBox', top === 110 ? '140 110 750 790' : `${Math.round(515 - w / 2)} ${top} ${Math.round(w)} ${hh}`);
}
function hatClip(el, src) {
  const svg = el.querySelector(':scope > svg'), u = svg && svg.dataset.u; if (!u) return;
  const id = src.mxhead, hat = id && svg.querySelector(`.fz-a-head-${id}`);
  let on = !!(id && BRIM[id] && hat);
  // nur kürzen, wenn der Hut wirklich zu sehen ist – sonst bleiben die Haare ganz
  if (on) { try { on = getComputedStyle(hat).display !== 'none'; } catch (e) {} }
  svg.querySelectorAll(HAIR_SEL).forEach(n => { if (on) n.setAttribute('clip-path', `url(#${u}-hc-${id})`); else n.removeAttribute('clip-path'); });
}
// Persona: BWL Max oder BWL Marie (im Kleiderschrank umschaltbar, auf dem Gerät gespeichert)
// Standard ist immer BWL Max. Die Wahl gilt in allen Tabs gleich (localStorage): mit Konto dauerhaft, als Gast 12 Stunden (danach wieder Max)
const hasAcc = () => { try { return !!JSON.parse(localStorage.getItem('tutor.account') || 'null'); } catch (e) { return false; } };
const GAST_MS = 12 * 3600e3;
export const PERSONA = () => { try {
  try { if (sessionStorage.getItem('tutor.persona')) { if (!localStorage.getItem('tutor.persona') && sessionStorage.getItem('tutor.persona') === 'marie') { localStorage.setItem('tutor.persona', 'marie'); localStorage.setItem('tutor.persona.at', String(Date.now())); } sessionStorage.removeItem('tutor.persona'); } } catch (e) {}
  if (localStorage.getItem('tutor.persona') !== 'marie') return 'max';
  if (!hasAcc() && Date.now() - (+localStorage.getItem('tutor.persona.at') || 0) > GAST_MS) return 'max';
  return 'marie'; } catch (e) { return 'max'; } };
// Marie erst zeigen, wenn ihre Bilder da sind – sonst stehen kurz nur Augen und Mund im leeren Kreis
const MARIE_P = new Map();
const loadImg = u => { if (!MARIE_P.has(u)) { const im = new Image(); im.src = u; MARIE_P.set(u, (im.decode ? im.decode() : new Promise(r => { im.onload = im.onerror = r; })).catch(() => {}).then(() => { MARIE_P.set(u, true); })); } return MARIE_P.get(u); };
export const tutorFace = () => PERSONA() === 'marie' ? { src: '/tutor/img/marie-face2-164.png', srcset: '/tutor/img/marie-face2-328.png 2x' } : { src: '/tutor/img/max-face-logo.png', srcset: '/tutor/img/max-face-hd.webp?v=1 2x' };
export const preloadMarie = () => Promise.all(['marie-base', 'marie-base-nc', 'marie-xmas', 'marie-xmas-nc', 'marie-base-top', 'marie-xmas-top', 'marie-body'].map(f => loadImg(`/tutor/img/${f}.webp?v=2`)));
try { if (PERSONA() === 'marie') { document.documentElement.dataset.persona = 'marie'; preloadMarie(); } } catch (e) {}
// Freie Farben (Haare, Pulli): Farbfilter auf Abruf – hell/dunkel des Bildes bleibt, der Farbton wird zur gewählten Farbe
const cDone = new Set();
export function colorFx(hex) {
  hex = String(hex || '').toLowerCase().replace('#', ''); if (!/^[0-9a-f]{6}$/.test(hex) || cDone.has(hex)) return hex; cDone.add(hex);
  const n = parseInt(hex, 16), c = [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  const tv = k => [c[k] * .12, c[k] * .55, c[k], Math.min(1, c[k] * .55 + .5), Math.min(1, c[k] * .3 + .75)].map(v => v.toFixed(3)).join(' ');
  const f = `<filter id="fzc-${hex}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${tv(0)}"/><feFuncG type="table" tableValues="${tv(1)}"/><feFuncB type="table" tableValues="${tv(2)}"/></feComponentTransfer></filter>`;
  const ts = k => [c[k] * .1, c[k] * .45, c[k] * .85, c[k], Math.min(1, c[k] * .55 + .45)].map(v => v.toFixed(3)).join(' ');
  const f2 = `<filter id="fzs-${hex}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${ts(0)}"/><feFuncG type="table" tableValues="${ts(1)}"/><feFuncB type="table" tableValues="${ts(2)}"/></feComponentTransfer></filter>`;
  const put = () => { const d = document.querySelector('#fzo-defs defs'); if (!d) return setTimeout(put, 50); d.insertAdjacentHTML('beforeend', f + f2); };
  put();
  const id = 'c-' + hex, st = document.createElement('style');
  st.textContent = `html[data-mxhair="${id}"] .face:not(.wd-own):not(.fz-marie) :is(.fz-hair, .fz-a-style image:not(.fz-mear)), .face.wd-own:not(.fz-marie)[data-mxhair="${id}"] :is(.fz-hair, .fz-a-style image:not(.fz-mear)), html[data-mxhair="${id}"] .face.fz-marie:not(.wd-own) .fz-a-style image:not(.fz-mear), .face.fz-marie.wd-own[data-mxhair="${id}"] .fz-a-style image:not(.fz-mear) { filter: url(#fzc-${hex}); }
html[data-nv][data-outfit="${id}"] .face:not(.wd-own) .fz-collar image, html[data-nv] .face.wd-own[data-outfit="${id}"] .fz-collar image { filter: url(#fzc-${hex}) !important; }`;
  document.head.appendChild(st);
  return hex;
}
try { for (const k of ['mxhair', 'outfit']) { const v = document.documentElement.dataset[k]; if (v && v.startsWith('c-')) colorFx(v.slice(2)); } } catch (e) {}
export const wdSrc = (id, slot) => { if (id === 'santa') return HAT_SRC; if (id === 'creolen' || id === 'perlenohr') return WD + 'z-' + id + '-ico.webp' + WDV;   // Ohrringe: als Symbol ein einzelner Ohrring (das Paar-Bild ist zu breit)
  const g = slot ? GEO[slot]?.[id] : Object.values(GEO).map(o => o[id]).find(Boolean); return WD + (g ? g[0] : id) + '.webp' + WDV; };
export const accIds = slot => Object.keys(GEO[slot] || {});
// Bilder der gerade getragenen Teile laden (Kopf mit eigener Vorschau: .wd-own, sonst die Auswahl auf <html>)
// Oberteil (Hemd, Hoodie …) in der gewählten Pulli-Farbe einfärben
const outHex = id => { if (!id || id === 'auto') id = document.documentElement.dataset.accent || 'navy'; if (id.startsWith('c-')) return id.slice(2); const a = accentChoices().find(x => (x.id || 'std') === id) || accentChoices().find(x => x.id === 'navy'); return (a ? a.c : '#2a7fe8').slice(1); };
function tintShirt(el, src) { const im = el.querySelector(`.fz-a-shirt-${src.mxshirt} image`); if (!im) return; const hx = colorFx(outHex(el.classList.contains('wd-own') ? el.dataset.outfit : (document.documentElement.dataset.outfit || ''))); im.style.filter = `url(#fzs-${hx})`; }
export function fillAcc(el) {
  const src = el.classList.contains('wd-own') ? el.dataset : document.documentElement.dataset;
  hatClip(el, src);
  fitBox(el, src);
  if (src.mxshirt) setTimeout(() => tintShirt(el, src), 0);
  if (src.mxhead === 'santa') el.querySelectorAll('image.fz-xb[data-h]').forEach(im => { im.setAttribute('href', im.dataset.h); im.removeAttribute('data-h'); });
  for (const slot of Object.keys(ACC)) { const v = src['mx' + slot]; if (!v) continue; el.querySelectorAll(`.fz-a-${slot}-${v} image[data-h]`).forEach(im => { im.setAttribute('href', im.dataset.h); im.removeAttribute('data-h'); }); }
}
const fillAll = () => document.querySelectorAll('.face').forEach(fillAcc);
try { new MutationObserver(fillAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mxstyle', 'data-mxhead', 'data-mxeyes', 'data-mxbeard', 'data-mxneck', 'data-mxface', 'data-mxshirt', 'data-outfit'] }); } catch (e) {}
export function dressFace(el, id) {
  el.dataset.outfit = id || 'std'; if (el.dataset.outfit.startsWith('c-')) colorFx(el.dataset.outfit.slice(2));
  const C = outfitColors(id || 'std');
  el.querySelectorAll('.fz-collar [data-mz]').forEach(x => { const i = +x.dataset.mz - 1; x.style.setProperty(MZ_PROP[i], C[i]); });
}
export const HAIRS = { blond: null, braun: [-8, 1.45, .5, 0], schwarz: [0, .35, .24, 0], kupfer: [-20, 2.1, .82, 0], platin: [0, .12, 1.12, .07], pink: [-78, 2.2, .98, 0], blau: [188, 2.1, .78, 0], mint: [125, 1.8, .9, 0] };
// Halssachen bei Max nur innerhalb von Kragen/Oberteil zeigen – nichts hängt unten frei in der Luft (Krawatte, Schal, Medaille)
const NECK_PATH = 'M280 622 L301 652 L325 677 L321 681 L315 701 L302 750 L302 767 L309 783 L336 811 L367 834 L401 853 L439 868 L480 879 L542 879 L577 871 L623 852 L663 829 L687 810 L707 790 L719 773 L721 763 L719 742 L701 682 L697 676 L720 653 L743 622 L724 622 L707 648 L680 676 L658 694 L637 708 L616 719 L583 731 L561 737 L532 741 L492 741 L472 739 L441 731 L409 719 L376 701 L344 676 L317 648 L300 622 Z';
// Kinn vor den Halssachen: Krawatte, Schal, Kette … kommen unter dem Kinn hervor (wie echt am Hals), statt vorne übers Gesicht zu hängen
const CHIN_E = 'M298 655 A271 266 0 0 0 726 655 Z', CHIN_M = 'M296 654 339 699 389 733 442 755 501 766 554 763 612 745 639 731 673 709 728 654Z';
// Maries Frisuren: Haare liegen hinter Gesicht und Blazer, nur der Ansatz über der Stirn (bis zu dieser Höhe) liegt vorne
// Ausschnitt: über dem Gesicht (Ellipse wie das Gesicht, nach unten versetzt), unterhalb von y=640 liegt alles hinten (Blazer sichtbar)
// Marie-Frisuren (ChatGPT, Marie komplett gezeichnet): Haare hinten (hinter Oberteil und Gesicht) + Ohren ungefärbt, vorn nur der Teil, der über dem Gesicht liegt (Haaransatz, Pony)
const MST = ['mlang', 'mwellen', 'mlocken', 'mzopf', 'mseitenzopf', 'mzoepfe', 'mpony', 'mdutt'];
// Vorn: das ganze Haarbild, aber nur dort, wo es auf dem Kopf liegt (Oberkopf bis knapp über die Augen) – deckt den Kopf-Umriss oben sauber ab
const mFront = (u, id) => `<defs><clipPath id="${u}-mh"><path d="M240 492 A272 272 0 0 1 784 492 L784 540 L240 540 Z"/></clipPath></defs><g clip-path="url(#${u}-mh)">${img(GEO.style[id])}</g>`;
const mPart = (id, suf, cls) => { const g = GEO.style[id]; return img([g[0] + suf, ...g.slice(1)]).replace('<image', cls ? `<image class="${cls}"` : '<image'); };
const NECK_CLIP = (u, marie) => `<defs><clipPath id="${u}-ch"><path d="${CHIN_E}"/>${marie ? `<path d="${CHIN_M}"/>` : ''}</clipPath><clipPath id="${u}-nk">${marie ? '<rect x="-300" y="-300" width="1700" height="1700"/>' : `<path d="${NECK_PATH}"/><rect x="330" y="560" width="364" height="200"/>`}</clipPath></defs>`;
// Masken/Tücher sitzen auf dem Gesicht und bewegen sich mit Augen und Mund; Ohrringe hängen am Kopf und bleiben
const EARS = ['creolen', 'perlenohr'];
const ACC_SVG = (u, only, not, marie) => '<g class="fz-acc">' +
  Object.entries(ACC).filter(([slot]) => (!only || only.includes(slot)) && (!not || !not.includes(slot))).map(([slot, o]) => Object.entries(o).filter(([id]) => slot !== 'face' || (EARS.includes(id) === !(only && only.includes('face')))).map(([id, f]) => `<g class="fz-a fz-a-${slot} fz-a-${slot}-${id}"${slot === 'neck' ? ` clip-path="url(#${u}-nk)"` : ''}>${slot === 'style' && marie && MST.includes(id) ? (only ? f(u, marie) : mFront(u, id)) : f(u, marie)}</g>`).join('')).join('') + '</g>';
(function accCss() {
  if (typeof document === 'undefined') return;
  let c = '.face .fz-a { display: none; }\n';
  for (const [slot, o] of Object.entries(ACC)) for (const id of Object.keys(o)) c += `html[data-mx${slot}="${id}"] .face:not(.wd-own) .fz-a-${slot}-${id}, .face.wd-own[data-mx${slot}="${id}"] .fz-a-${slot}-${id} { display: inline; }\n`;
  for (const id of ['kobalt', 'aubergine', 'graphit', 'bordeaux', 'cognac', 'oliv', 'gruen', 'petrol', 'std']) c += `html[data-nv] .face.wd-own[data-outfit="${id}"] .fz-collar image { filter: url(#fzo-${id}) !important; }\n`;
  c += 'html[data-nv] .face.wd-own[data-outfit="navy"] .fz-collar image { filter: none !important; }\n';
  for (const id of Object.keys(HAIRS)) if (HAIRS[id]) c += `html[data-mxhair="${id}"] .face:not(.wd-own):not(.fz-marie) :is(.fz-hair, .fz-a-style image:not(.fz-mear)), .face.wd-own:not(.fz-marie)[data-mxhair="${id}"] :is(.fz-hair, .fz-a-style image:not(.fz-mear)) { filter: url(#fzh-${id}); }\n`;
  // Weihnachten ohne eigenes Outfit: Max sieht aus wie das gezeichnete Weihnachtsbild (Mütze, Haare, Kragen aus dem Bild),
  // Augen, Mund und Brauen bleiben aus dem Code – darum blinzelt und schaut er weiter
  const XM = 'html[data-mxhead="santa"]:not([data-mxstyle]):not([data-mxhair]) .face:not(.wd-own):not(.fz-marie)';
  const XW = '.face.wd-own[data-mxhead="santa"]:not([data-mxstyle])[data-mxhair="blond"]';
  c += '.face .fz-xb { display: none; }\n';
  c += `${XM} .fz-xb, ${XW} .fz-xb { display: inline; }\n`;
  for (const k of ['.fz-head', '.fz-hair', '.fz-a-head-santa']) c += `${XM} ${k}, ${XW} ${k} { display: none !important; }\n`;
  c += 'html[data-mxshirt] .face:not(.wd-own) .fz-collar, .face.wd-own[data-mxshirt] .fz-collar { display: none; }\n';
  // Marie: Bild-Modus (ohne eigene Frisur)
  const MG = (cond) => `html${cond} .face.fz-marie:not(.wd-own)`, MO = (cond) => `.face.fz-marie.wd-own${cond}`;
  const both = (cond, tail) => `${MG(cond)} ${tail}, ${MO(cond)} ${tail}`;
  c += '.face .fz-mi { display: none; }\n';
  c += both(':not([data-mxstyle]):not([data-mxhead="santa"]):not([data-mxshirt])', '.fz-mi-b') + ' { display: inline; }\n';
  c += both(':not([data-mxstyle]):not([data-mxhead="santa"])[data-mxshirt]', '.fz-mi-bn') + ' { display: inline; }\n';
  c += both(':not([data-mxstyle])[data-mxhead="santa"]:not([data-mxshirt])', '.fz-mi-x') + ' { display: inline; }\n';
  c += both(':not([data-mxstyle])[data-mxhead="santa"][data-mxshirt]', '.fz-mi-xn') + ' { display: inline; }\n';
  c += both(':not([data-mxstyle])', ':is(.fz-mtop, .fz-mback, .fz-mfront, .fz-head, .fz-a-head-santa)') + ' { display: none !important; }\n';
  // Marie hat mehr Haarvolumen als Max: Kopfteile sitzen bei ihr etwas höher und breiter
  c += '.face.fz-marie .fz-a-head-santa { transform-box: view-box; transform-origin: 512px 330px; transform: translateY(-62px) scale(1.12); }\n';
  // Marie mit eigener Frisur: Körper aus ihrem neuen Bild (blauer Blazer), nie die alte gezeichnete Version
  c += '.face .fz-mtop { display: none !important; }\n';
  c += both('[data-mxstyle]', '.fz-mcol .fz-mi-bd') + ' { display: inline !important; }\n';
  // Marie mit eigener Frisur: ihre gezeichneten Haare weg
  c += 'html[data-mxstyle] .face.fz-marie:not(.wd-own) :is(.fz-mfront, .fz-mback), .face.fz-marie.wd-own[data-mxstyle] :is(.fz-mfront, .fz-mback) { display: none; }\n';
  for (const id of Object.keys(HAIRS)) if (HAIRS[id]) c += `html[data-mxhair="${id}"] .face.fz-marie:not(.wd-own) .fz-a-style image:not(.fz-mear), .face.fz-marie.wd-own[data-mxhair="${id}"] .fz-a-style image:not(.fz-mear) { filter: url(#fzh-${id}); }\n`;
  // Andere Frisur: die Standard-Haare ausblenden
  c += 'html[data-mxstyle] .face:not(.wd-own):not(.fz-marie) .fz-hair, .face.wd-own:not(.fz-marie)[data-mxstyle] .fz-hair { display: none; }\n';
  const st = document.createElement('style'); st.textContent = c; document.head.appendChild(st);
})();
let UID = 0; const UIDP = Math.random().toString(36).slice(2, 6);   // eindeutige IDs, auch wenn face.js doppelt geladen ist
// Max zieht an, was du als Farbe wählst: Pullover-Töne aus Farbton/Sättigung der Akzentfarbe, Helligkeit wie beim grünen Original.
// Farben stehen direkt an den SVG-Elementen (keine CSS-Variablen – Safari malt Verläufe sonst nicht neu).
const GREEN = ['#356e52', '#285840', '#1f4834', '#2e6349', '#214a36', '#12291e', '#122c1f', '#4d916f', '#0c1f16'];
const OUT_L = [32, 25, 20, 28.5, 21, 11.6, 12, 43, 8.4];
const MZ_PROP = ['stop-color', 'stop-color', 'stop-color', 'stop-color', 'stop-color', 'stop-color', 'fill', 'stroke', 'stroke'];
function hsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  let hh = 0; if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(hh * 60 + 360) % 360, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0];
}
export function outfitColors(id) {
  if (!id || id === 'gruen') return GREEN;
  if (/^c-[0-9a-f]{6}$/.test(id)) { const [hu, sa] = hsl('#' + id.slice(2)); return OUT_L.map((l, i) => `hsl(${hu}, ${Math.round(Math.min(sa, 70) * (i === 7 ? .8 : 1))}%, ${l}%)`); }
  if (id === 'gelb') return OUT_L.map((l, i) => `hsl(56, ${i === 7 ? 70 : 88}%, ${Math.min(62, l + 18)}%)`);   // ekliges Gelb (Creator-Sketch)
  const a = ACCENTS.find(x => x[0] === (id === 'std' ? '' : id)); if (!a) return GREEN;
  let [hu, sa] = a[0] ? hsl(a[3]) : [220, 7];
  sa = Math.min(sa, 55);
  return OUT_L.map((l, i) => `hsl(${hu}, ${Math.round(sa * (i === 7 ? .8 : 1))}%, ${l}%)`);
}
const curOutfit = () => { const H = document.documentElement; return H.dataset.outfit || (H.dataset.accent || 'std'); };
// Umziehen: alle Max-Köpfe auf der Seite bekommen den neuen Pulli
export function setOutfit(id) {
  id = document.documentElement.dataset.mxtop || id || 'std'; if (id.startsWith('c-')) colorFx(id.slice(2)); document.documentElement.dataset.outfit = id;
  const C = outfitColors(id);
  document.querySelectorAll('.face:not(.wd-own) .fz-collar [data-mz]').forEach(el => { const i = +el.dataset.mz - 1; el.style.setProperty(MZ_PROP[i], C[i]); });
}
let HAIR_READY = false;
let pointer = null;
addEventListener('pointermove', e => { pointer = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
// Eine Minute gar nichts (keine Maus, keine Taste, kein Scrollen) – dann schläft Max ein. Jede Bewegung weckt ihn.
let lastInput = Date.now(), asleep = false;
export const isAsleep = () => asleep;
const wake = () => { lastInput = Date.now(); if (!asleep) return; asleep = false; faces.forEach(f => { if (f.sleepy && f.state === 'sleep') { f.set('idle'); f.blink(true); } }); };
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(ev, wake, { passive: true, capture: true });
setInterval(() => {
  if (asleep || document.hidden || Date.now() - lastInput < 60e3) return;
  asleep = true; faces.forEach(f => { if (f.sleepy && f.el.isConnected && f.state === 'idle') f.set('sleep'); });
}, 2000);

export function face(el, opts = {}) {
  const f = new Face(el, opts);
  f.opts = opts;
  faces.add(f);
  return f;
}
// Max ↔ Marie umschalten: alle Köpfe ohne feste Figur neu bauen (Podcast-Studio bleibt, wie es ist)
export function setPersona(p, save = true) {
  if (save) try { if (p === 'marie') { localStorage.setItem('tutor.persona', 'marie'); localStorage.setItem('tutor.persona.at', String(Date.now())); } else localStorage.removeItem('tutor.persona'); sessionStorage.removeItem('tutor.persona'); } catch (e) {}
  if (p === 'marie') document.documentElement.dataset.persona = 'marie'; else delete document.documentElement.dataset.persona;
  // auch Köpfe auf gerade versteckten Seiten (kommen beim Zurückwechseln wieder) neu bauen – sonst stehen kurz Max und Marie nebeneinander
  const rebuild = () => {
  // auch Köpfe, die gerade kurz nicht im Dokument hingen (z. B. Tutor-Knopf beim Aufbau) und deshalb aus der Liste gefallen sind
  const all = new Set([...faces, ...[...document.querySelectorAll('.face')].map(e => e.__face).filter(Boolean)]);
  [...all].forEach(f => { if (f.opts && f.opts.who) return; if (f.dead || (f.who || 'max') === p) return; f.dead = true; faces.delete(f); clearTimeout(f._bt); clearTimeout(f.flickT); f.el.classList.remove('fz-marie'); const n = face(f.el, f.opts || {}); if (f.state && f.state !== 'idle') n.set(f.state); });
  };
  if (p === 'marie') preloadMarie().then(rebuild); else rebuild();
  dispatchEvent(new CustomEvent('bm:persona', { detail: p }));
}
// In einem anderen Tab umgestellt: hier gleich mitziehen
addEventListener('storage', e => { if (e.key === 'tutor.persona') setPersona(e.newValue === 'marie' ? 'marie' : 'max', false); });

class Face {
  constructor(el, { follow = true, sleepy = false, who } = {}) {
    if (!who) who = PERSONA();   // ohne Vorgabe: die gewählte Persona (Max oder Marie)
    this.el = el; el.__face = this; this.follow = follow; this.state = 'idle'; this.sleepy = sleepy; this.who = who;
    el.classList.add('face'); if (who === 'marie') el.classList.add('fz-marie');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '140 110 750 790');
    const u = 'm' + UIDP + (++UID);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'width:100%;height:100%;overflow:visible;display:block';
    const marie = who === 'marie';
    svg.dataset.u = u;
    svg.innerHTML = NECK_CLIP(u, marie).replace('</defs>', HAT_CLIP(u, marie) + '</defs>') + (marie ? MARIE_TOP(u) + MARIE_BACK(u) : COLLAR(u)) + `
      <g class="fz-body">
        ${marie ? ACC_SVG(u, ['style'], null, marie).replace('class="fz-acc"', 'class="fz-acc fz-mhb"') : ''}
        ${ACC_SVG(u, ['shirt'], null, marie)}
        ${marie ? MARIE_IMG + MARIE_TOPIMG : ''}
        ${marie ? '' : '<image class="fz-xb" data-h="/tutor/img/max-xmas-base.webp?v=2" x="-1.6" y="-59.8" width="1041.3" height="1041.3"/>'}
        <ellipse class="fz-head" cx="512" cy="492" rx="262" ry="257"/>
        ${ACC_SVG(u, ['neck'], null, marie)}
        <g class="fz-chin" clip-path="url(#${u}-ch)">${marie ? MARIE_IMG : '<image class="fz-xb" data-h="/tutor/img/max-xmas-base.webp?v=2" x="-1.6" y="-59.8" width="1041.3" height="1041.3"/>'}<ellipse class="fz-head" cx="512" cy="492" rx="262" ry="257"/></g>
        <g class="fz-look">
          <g class="fz-brows"><path class="fz-brow l" d="M378 452 Q414 432 452 444"/><path class="fz-brow r" d="M574 444 Q612 432 648 452"/></g>
          <g class="fz-eyes">
            <rect class="fz-eye" x="388" y="474" width="55" height="89" rx="27.5"/>
            <rect class="fz-eye" x="583" y="474" width="55" height="89" rx="27.5"/>
            <path class="fz-happy" d="M388 528 Q415.5 482 443 528 M583 528 Q610.5 482 638 528"/>
            ${marie ? '<path class="fz-lash" d="M390 494 Q370 482 360 462 M396 482 Q386 464 384 446 M636 494 Q656 482 666 462 M630 482 Q640 464 642 446"/>' : ''}
          </g>
          <circle class="fz-cheek" cx="360" cy="600" r="24"/><circle class="fz-cheek" cx="666" cy="600" r="24"/>
          ${marie ? '<path class="fz-mbrow" d="M380 436 Q412 410 450 422 M576 422 Q614 410 646 436"/>' : ''}<path class="fz-mouth m-idle" d="M456 613 Q512 650 568 613"/>
          <path class="fz-mouth m-happy" d="M450 604 Q512 680 574 604 Z"/>
          <path class="fz-mouth m-sad" d="M466 632 Q512 606 558 632"/>
          <path class="fz-mouth m-think" d="M470 624 Q512 624 556 618"/>
          <ellipse class="fz-talk" cx="512" cy="622" rx="30" ry="18"/>
          ${ACC_SVG(u, ['eyes', 'face'], null, marie)}
        </g>
        ${marie ? MARIE_FRONT(u) : `<image class="fz-hair" href="${HAIR_SRC}" x="162" y="131" width="709" height="399" preserveAspectRatio="none"/>`}
        ${ACC_SVG(u, null, marie ? ['eyes', 'beard', 'shirt', 'neck'] : ['eyes', 'shirt', 'neck'], marie).replace('class="fz-acc"', 'class="fz-acc fz-acctop"')}
        <g class="fz-dots"><circle cx="812" cy="158" r="22"/><circle cx="858" cy="112" r="16"/><circle cx="894" cy="74" r="11"/></g>
      </g>` + (marie ? '' : '<circle class="fz-ring-t" cx="512" cy="505" r="400"/><circle class="fz-ring" cx="512" cy="505" r="400" pathLength="100"/>');
    el.replaceChildren(svg);
    // Marie: erst zeigen, wenn ihre sichtbaren Bilder wirklich gezeichnet sind – sonst erscheinen Augen/Brauen vor den Haaren
    if (marie) {
      svg.style.visibility = 'hidden'; let shown = false;
      const show = () => { if (shown) return; shown = true; requestAnimationFrame(() => requestAnimationFrame(() => { svg.style.visibility = ''; })); };
      const imgs = [...svg.querySelectorAll('image.fz-mi')];
      const vis = imgs.filter(im => { try { return getComputedStyle(im).display !== 'none'; } catch (e) { return true; } });
      const waitEl = im => new Promise(r => { if (im.__ok) return r(); im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
      Promise.all([...vis.map(waitEl), ...imgs.map(i => loadImg(i.getAttribute('href')))]).then(show);
      setTimeout(show, 3000);
    }
    fillAcc(el);
    this.look = svg.querySelector('.fz-look');
    this.eyes = svg.querySelector('.fz-eyes');
    this.body = svg.querySelector('.fz-body');
    this.hair = svg.querySelector('.fz-hair');
    // Alles, was auf dem Kopf sitzt (Haare, Frisuren, Hüte, Kränze, Ohren …), bewegt sich gemeinsam mit den Haaren
    this.moves = [this.hair, svg.querySelector('.fz-acctop'), svg.querySelector('.fz-mhb')].filter(Boolean);
    this.collar = svg.querySelector('.fz-collar');
    // Kopf erst zeigen, wenn die Haare da sind – nie ein kahler Max
    if (!HAIR_READY && HAIR_IMG.complete && HAIR_IMG.naturalWidth) HAIR_READY = true;
    if (!HAIR_READY && !marie) {
      svg.style.opacity = '0'; const t0 = performance.now();
      let shown = false;
      const show = () => { if (shown) return; shown = true; HAIR_READY = true; if (performance.now() - t0 > 60) svg.style.transition = 'opacity .18s ease'; svg.style.opacity = ''; };
      this.hair.addEventListener('load', show, { once: true });
      setTimeout(show, 1800);
    }
    el.dataset.state = 'idle';
    this.lx = 0; this.ly = 0; this.tx = 0; this.ty = 0;
    this.idleLook = { x: 0, y: 0, until: 0 };
    this.scheduleBlink();
    // Groß oder klein? Klein (Knopf, Seitenleiste): Augenbraue immer oben. Groß: nur in Momenten (flick)
    const sz = () => { const big = (el.offsetWidth || 0) >= 64; el.classList.toggle('fz-big', big); };
    // Beim Öffnen/Bereichswechsel keine Augenbraue – erst wenn Max schon eine Weile da ist
    el.classList.add('fz-calm'); setTimeout(() => el.classList.remove('fz-calm'), 4000);
    try { new ResizeObserver(sz).observe(el); } catch (e) {}
    requestAnimationFrame(sz);
    this.scheduleFlick();
    this.loop = this.loop.bind(this);
    this.vis = true; if (VIS) VIS.observe(el);
    requestAnimationFrame(this.loop);
  }
  // Augenbraue kurz hochziehen (nur beim großen Max sichtbar – der kleine hat sie immer oben)
  flick(ms = 1100) {
    if (!this.el.isConnected) return;
    this.el.classList.add('fz-flick'); clearTimeout(this.flickOff);
    this.flickOff = setTimeout(() => this.el.classList.remove('fz-flick'), ms);
  }
  scheduleFlick() {
    clearTimeout(this.flickT);
    this.flickT = setTimeout(() => {
      if (!this.el.isConnected) return;   // Gesicht entfernt: aufhören
      if (this.state === 'idle' && !document.hidden) this.flick();
      this.scheduleFlick();
    }, 10000 + Math.random() * 10000);
  }
  set(state) {
    if (this.state === state) return;
    const was = this.state;
    if (state === 'idle' && (was === 'think' || was === 'talk')) setTimeout(() => this.flick(1200), 150);   // Antwort fertig
    this.state = state;
    this.el.dataset.state = state;
    if (state === 'sleep') this.zz();
    else if (was === 'sleep') { const z = this.el.querySelector(':scope > .fz-zz'); if (z) { z.classList.add('out'); setTimeout(() => z.remove(), 400); } }
    if (state === 'happy') {
      this.body.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(0)' }], { duration: 440, easing: 'cubic-bezier(.16,1,.3,1)' });
      this.collar.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-11px)' }, { transform: 'translateY(1.5px)' }, { transform: 'translateY(0)' }], { duration: 520, delay: 40, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    if (state === 'sad') {
      this.body.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 800, easing: 'ease-in-out' });
      this.collar.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(0)' }], { duration: 900, easing: 'ease-in-out' });
    }
    if (state === 'smug') {
      this.moves.forEach(m => m.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], { duration: 520, easing: 'ease-in-out' }));
      this.collar.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], { duration: 560, delay: 60, easing: 'ease-in-out' });
    }
  }
  // Schlaf-Zs, die nach oben schweben
  zz() {
    if (this.el.querySelector(':scope > .fz-zz')) return;
    if (getComputedStyle(this.el).position === 'static') this.el.style.position = 'relative';
    const z = document.createElement('div'); z.className = 'fz-zz'; z.setAttribute('aria-hidden', 'true');
    z.style.fontSize = Math.max(10, Math.round((this.el.offsetWidth || 40) * .22)) + 'px';
    z.innerHTML = '<span>z</span><span>z</span><span>Z</span>';
    this.el.appendChild(z);
  }
  pulse(state, ms = 1600) { this.set(state); clearTimeout(this._pt); this._pt = setTimeout(() => this.set('idle'), ms); }
  // Blick kurz in eine Richtung zwingen (z. B. beim Fliegen: dahin, wo er hinfliegt)
  lookAt(x, y, ms = 900) { this.forced = { x: Math.max(-46, Math.min(46, x)), y: Math.max(-26, Math.min(26, y)), until: performance.now() + ms }; }
  blink(double) {
    if (!this.eyes?.isConnected) return;
    const kf = [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }];
    const a = this.eyes.animate(kf, { duration: 150, easing: 'ease-in-out' });
    if (double) a.onfinish = () => setTimeout(() => this.eyes?.isConnected && this.eyes.animate(kf, { duration: 140 }), 120);
  }
  scheduleBlink() {
    clearTimeout(this._bt);
    this._bt = setTimeout(() => {
      if (!this.el.isConnected && !this.dead && Date.now() - (this._dc || Date.now()) > 15000) { faces.delete(this); return; }
      if (this.state !== 'happy' && this.state !== 'sleep') this.blink(Math.random() < .22);
      if (this.state === 'idle' && Math.random() < .12) this.pulse('smug', 1400);
      this.scheduleBlink();
    }, 2600 + Math.random() * 3600);
  }
  loop(t) {
    if (this.dead) return;
    // noch nicht (oder kurz nicht) im Dokument, z. B. der Tutor-Knopf beim Aufbau: 15 s lang weiter nachsehen, erst dann aufgeben
    if (!this.el.isConnected) { this._dc = this._dc || Date.now(); if (Date.now() - this._dc < 15000) { setTimeout(() => requestAnimationFrame(this.loop), 400); return; } faces.delete(this); clearTimeout(this._bt); return; }
    this._dc = 0;
    // nicht sichtbar oder Tab im Hintergrund: nur selten nachsehen, nichts zeichnen
    if (!this.vis || document.hidden) { setTimeout(() => requestAnimationFrame(this.loop), 400); return; }
    if (document.documentElement.classList.contains('is-scr')) { setTimeout(() => requestAnimationFrame(this.loop), 200); return; }   // beim Scrollen nicht rechnen
    let r = null;
    if (this.state === 'sleep') { this.tx = 0; this.ty = 14; }
    else if (this.forced && t < this.forced.until) { this.tx = this.forced.x; this.ty = this.forced.y; }
    else if (this.state === 'think') { this.tx = 22; this.ty = -22; }
    else if (this.follow && pointer && t - pointer.t < 4000 && (r = (this._r && t - this._rt < 350) ? this._r : (this._rt = t, this._r = this.el.getBoundingClientRect())).width) {   // Rechteck nur alle 350 ms messen – sonst erzwingt jeder Kopf in jedem Bild ein Layout (Ruckeln beim Fliegen)   // Position nur messen, wenn Max dem Zeiger folgt (sonst erzwingt jedes Bild ein Layout)
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = pointer.x - cx, dy = pointer.y - cy, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 400);
      this.tx = dx / d * 30 * k; this.ty = dy / d * 22 * k;
    } else {
      if (t > this.idleLook.until) {
        this.idleLook = Math.random() < .55 ? { x: 0, y: 0, until: t + 2000 + Math.random() * 3000 } : { x: (Math.random() - .5) * 46, y: (Math.random() - .5) * 20, until: t + 900 + Math.random() * 1500 };
      }
      this.tx = this.idleLook.x; this.ty = this.idleLook.y;
    }
    this.lx += (this.tx - this.lx) * .12; this.ly += (this.ty - this.ly) * .12;
    const a1 = `translate(${this.lx.toFixed(1)} ${this.ly.toFixed(1)})`, a2 = `translate(${Math.round(this.lx * .5) / 2} ${Math.round(this.ly * .3) / 2})`;   // Haare/Hüte (große Bilder): halbe Pixel reichen – weniger Neuzeichnen
    if (a1 !== this._a1) { this._a1 = a1; this.look.setAttribute('transform', a1); }   // nur schreiben, wenn sich was ändert
    if (a2 !== this._a2) { this._a2 = a2; this.moves.forEach(m => m.setAttribute('transform', a2)); }
    // angekommen und nichts zu tun: kurz ausruhen statt jedes Bild neu zu rechnen
    if (Math.abs(this.tx - this.lx) < .05 && Math.abs(this.ty - this.ly) < .05) { setTimeout(() => requestAnimationFrame(this.loop), 90); return; }
    requestAnimationFrame(this.loop);
  }
}

const css = `
.face svg .fz-head { fill: #f5f5f5; stroke: var(--fz-line, #0a0a0a); stroke-width: 15; }
/* Schatten unterm Kinn: trennt Kopf und Hemd – im dunklen Modus (Kopf ohne Rand) kräftiger */
.face svg .fzc-shade { opacity: .2; }
:root[data-theme="dark"] .face svg .fzc-shade, .icx .face svg .fzc-shade, .kg .face svg .fzc-shade, .wl .face svg .fzc-shade { opacity: .5; }
:root[data-theme="dark"] .on-inv .face svg .fzc-shade, :root .tile.dark .face svg .fzc-shade { opacity: .2; }
.face svg .fz-collar { transform-box: fill-box; transform-origin: 50% 100%; }
.face svg .fz-eye { fill: #0a0a0a; transition: opacity .2s; }
.face svg .fz-lash { fill: none; stroke: #0a0a0a; stroke-width: 11; stroke-linecap: round; transition: opacity .2s; }
.face[data-state="happy"] svg .fz-lash { opacity: 0; }
.face svg .fz-mbrow { fill: none; stroke: #3b1d0f; stroke-width: 12; stroke-linecap: round; transform-box: fill-box; transform-origin: center; transition: transform .3s cubic-bezier(.16,1,.3,1); }
.face svg .fz-lips { fill: #c75b6e; stroke: #7e2a3a; stroke-width: 6; stroke-linejoin: round; transition: opacity .2s; }
.face svg .fz-lipline { fill: none; stroke: #7e2a3a; stroke-width: 5; stroke-linecap: round; transition: opacity .2s; }
.face[data-state]:not([data-state="idle"]):not([data-state="sleep"]) svg .fz-lips, .face[data-state]:not([data-state="idle"]):not([data-state="sleep"]) svg .fz-lipline { opacity: 0; }
.fz-marie svg .m-happy { fill: #7a2232; stroke: #7e2a3a; }
.fz-marie svg .fz-talk { fill: #6e1f2c; stroke: #c75b6e; stroke-width: 7; }
.fz-marie svg .fz-cheek { fill: #e89aa6; }
.fz-marie[data-state="happy"] svg .fz-mbrow { transform: translateY(-8px); }
.fz-marie[data-state="sad"] svg .fz-mbrow { transform: translateY(6px) scaleY(-.6); }
.fz-marie[data-state="think"] svg .fz-mbrow { transform: translateY(-5px) rotate(-4deg); }
.fz-marie svg .fz-brow { display: none; }
.face svg .fz-eyes { transform-box: fill-box; transform-origin: center; }
.face svg .fz-brow { fill: none; stroke: #0a0a0a; stroke-width: 16; stroke-linecap: round; opacity: 0; transition: opacity .25s, transform .3s cubic-bezier(.16,1,.3,1); transform-box: fill-box; transform-origin: center; }
.face svg .fz-happy { fill: none; stroke: #0a0a0a; stroke-width: 22; stroke-linecap: round; opacity: 0; transition: opacity .2s; }
.face svg .fz-mouth { fill: none; stroke: #0a0a0a; stroke-width: 15; stroke-linecap: round; transition: opacity .2s; opacity: 0; }
.face svg .m-happy { fill: #0a0a0a; stroke-linejoin: round; }
.face svg .m-idle { opacity: 1; }
.face svg .fz-talk { fill: #0a0a0a; opacity: 0; transform-box: fill-box; transform-origin: center; }
.face svg .fz-cheek { fill: #0a0a0a; opacity: 0; transition: opacity .3s; }
.face svg .fz-dots circle { fill: var(--ink); opacity: 0; }
.face svg .fz-body { transform-box: fill-box; transform-origin: 50% 90%; }
.face[data-state="happy"] svg .fz-eye { opacity: 0; }
.face[data-state="happy"] svg .fz-happy { opacity: 1; }
.face[data-state="happy"] svg .fz-cheek { opacity: .2; }
.face[data-state="happy"] svg .m-idle, .face[data-state="sad"] svg .m-idle, .face[data-state="think"] svg .m-idle, .face[data-state="talk"] svg .m-idle { opacity: 0; }
.face[data-state="happy"] svg .m-happy, .face[data-state="sad"] svg .m-sad, .face[data-state="think"] svg .m-think { opacity: 1; }
.face[data-state="sad"] svg .fz-brow { opacity: 1; }
.face[data-state="sad"] svg .fz-brow.l { transform: rotate(-12deg) translateY(8px); }
.face[data-state="sad"] svg .fz-brow.r { transform: rotate(12deg) translateY(8px); }
.face[data-state="smug"] svg .fz-brow.r { opacity: 1; transform: translateY(-12px) rotate(-8deg); }
/* Max-Markenzeichen: rechte Augenbraue immer leicht hochgezogen (wie im Icon) – außer bei traurig, nachdenklich, schlafend */
.face:not(.fz-marie):not(.fz-big):is([data-state="idle"], [data-state="talk"], [data-state="happy"], :not([data-state])) svg .fz-brow.r { opacity: 1; transform: translateY(-12px) rotate(-8deg); }
/* Großer Max (ab 64 px): Augenbraue nur in Momenten – Begrüßung, Antwort fertig, Freude, ab und zu zwischendurch */
.face.fz-big:not(.fz-marie):not(.fz-calm):is(.fz-flick, [data-state="happy"]):is([data-state="idle"], [data-state="talk"], [data-state="happy"]) svg .fz-brow.r { opacity: 1; transform: translateY(-12px) rotate(-8deg); }
.face[data-state="think"] svg .fz-brow.r { opacity: 1; transform: translateY(-8px); }
/* Max arbeitet (erstellt/denkt): ruhiger, gut sichtbarer Ring, der sich um ihn dreht – nur beim großen Max */
.face svg .fz-ring, .face svg .fz-ring-t { fill: none; stroke-width: 16; opacity: 0; transition: opacity .3s ease; pointer-events: none; }
.face svg .fz-ring-t { stroke: #2f6fd6; }
.face svg .fz-ring { stroke: #2f6fd6; stroke-linecap: round; stroke-dasharray: 24 76; transform-box: fill-box; transform-origin: center; }
.face.fz-big[data-state="think"] svg .fz-ring-t { opacity: .12; }
.face.fz-big[data-state="think"] svg .fz-ring { opacity: .9; animation: fzring 1.15s linear infinite; }
@keyframes fzring { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .face.fz-big[data-state="think"] svg .fz-ring { animation-duration: 3s; } }
.face[data-state="think"] svg .fz-dots circle { animation: fzdot 1.2s infinite; }
.face[data-state="think"] svg .fz-dots circle:nth-child(2) { animation-delay: .2s; }
.face[data-state="think"] svg .fz-dots circle:nth-child(3) { animation-delay: .4s; }
.face[data-state="talk"] svg .fz-talk { opacity: 1; animation: fztalk .32s ease-in-out infinite alternate; }
/* Schlafen: Augen zu, leichtes Atmen, Zs steigen auf */
.face[data-state="sleep"] svg .fz-eyes { transform: scaleY(.1); transition: transform .5s ease; }
.face svg .fz-eyes { transition: transform .25s ease; }
.face[data-state="sleep"] svg .fz-body { animation: fzbreath 3.4s ease-in-out infinite; }
.face[data-state="sleep"] svg .fz-collar { animation: fzshoulder 3.4s ease-in-out infinite; }
.fz-zz { position: absolute; right: -26%; top: -22%; width: 44%; height: 70%; pointer-events: none; font: 700 1em/1 var(--sans, sans-serif); color: var(--ink); }
.fz-zz span { position: absolute; left: 0; bottom: 0; opacity: 0; animation: fzz 2.7s ease-in infinite; }
.fz-zz span:nth-child(2) { animation-delay: .9s; font-size: .8em; } .fz-zz span:nth-child(3) { animation-delay: 1.8s; font-size: 1.15em; }
.fz-zz.out { opacity: 0; transition: opacity .35s ease; }
@keyframes fzz { 0% { opacity: 0; transform: translate(0, 0) rotate(-8deg); } 15% { opacity: .9; } 100% { opacity: 0; transform: translate(1.6em, -2.6em) rotate(12deg); } }
@keyframes fzbreath { 50% { transform: rotate(3deg) translateY(8px); } }
@keyframes fzshoulder { 50% { transform: translateY(4px); } }
@media (prefers-reduced-motion: reduce) { .fz-zz span, .face[data-state="sleep"] svg .fz-body, .face[data-state="sleep"] svg .fz-collar { animation: none !important; } .fz-zz span:last-child { opacity: .8; } }
@keyframes fzdot { 0%, 100% { opacity: .15; } 50% { opacity: 1; } }
@keyframes fztalk { from { transform: scaleY(.35); } to { transform: scaleY(1.15); } }
`;
const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);

// Dunkelgrüne Quarter-Zip als Vektor (scharfe Kanten); das Hemd im Ausschnitt kommt 1:1 aus dem Original-Logo.
// Liegt hinter dem Kopf; Teile, die nur bei Bewegung sichtbar werden (Hals), sind mitgezeichnet.
function COLLAR(u) {
  if (document.documentElement.dataset.nv) return COLLAR_SHIRT(u);
  const C = outfitColors(curOutfit());
  return `<g class="fz-collar">
<defs>
<linearGradient id="fzu${u}" gradientUnits="userSpaceOnUse" x1="0" y1="680" x2="0" y2="840"><stop offset="0" data-mz="1" style="stop-color:${C[0]}"/><stop offset=".55" data-mz="2" style="stop-color:${C[1]}"/><stop offset="1" data-mz="3" style="stop-color:${C[2]}"/></linearGradient>
<radialGradient id="fzl${u}" gradientUnits="userSpaceOnUse" cx="512" cy="790" r="235" fx="512" fy="770"><stop offset="0" data-mz="4" style="stop-color:${C[3]}"/><stop offset=".62" data-mz="5" style="stop-color:${C[4]}"/><stop offset="1" data-mz="6" style="stop-color:${C[5]}"/></radialGradient>
<linearGradient id="fzs${u}" gradientUnits="userSpaceOnUse" x1="0" y1="720" x2="0" y2="840"><stop offset="0" stop-color="#f3f6fa"/><stop offset="1" stop-color="#d6e2ef"/></linearGradient>
<linearGradient id="fzn${u}" gradientUnits="userSpaceOnUse" x1="0" y1="740" x2="0" y2="800"><stop offset="0" stop-color="#e9ecf0"/><stop offset="1" stop-color="#fdfdfe"/></linearGradient>
<linearGradient id="fzz${u}" gradientUnits="userSpaceOnUse" x1="503" y1="0" x2="521" y2="0"><stop offset="0" stop-color="#f6f7f8"/><stop offset=".45" stop-color="#d3d6d9"/><stop offset="1" stop-color="#8d9298"/></linearGradient>
<clipPath id="fzk${u}"><path d="M362 640 L662 640 L660 700 L512 852 L364 700 Z"/></clipPath>
</defs>
<path data-mz="7" style="fill:${C[6]}" d="M346 684 C420 652 604 652 678 684 L652 702 C590 682 434 682 372 702 Z"/>
<path fill="url(#fzn${u})" d="M362 640 L662 640 L660 700 L512 852 L364 700 Z"/>
<clipPath id="fzv${u}"><path d="M362 640 L662 640 L660 700 L512 846 L364 700 Z"/></clipPath><image clip-path="url(#fzv${u})" href="${COLLAR_SRC}" x="296.5" y="609.83" width="431.8" height="289.92" preserveAspectRatio="none"/>

<path fill="url(#fzu${u})" d="M512 838 C507.8 833.5 497 820.8 487 811 C477 801.2 463.5 789.2 452 779 C440.5 768.8 428.3 759.5 418 750 C407.7 740.5 398.8 731.5 390 722 C381.2 712.5 369.2 697.8 365 693 L348 678 Q340 680 327 689 C325.7 693.7 321.5 707.5 319 717 C316.5 726.5 313.6 737.7 312 746 C310.4 754.3 309.3 760.8 309.5 767 C309.7 773.2 309.4 776.5 313 783 C316.6 789.5 322.3 797.5 331 806 C339.7 814.5 353.3 825.8 365 834 C376.7 842.2 389.2 849 401 855 C412.8 861 424.2 865.7 436 870 C447.8 874.3 459.3 878.2 472 881 C484.7 883.8 505.3 886 512 887 C518.7 886 539.3 883.8 552 881 C564.7 878.2 576.2 874.3 588 870 C599.8 865.7 611.2 861 623 855 C634.8 849 647.3 842.2 659 834 C670.7 825.8 684.3 814.5 693 806 C701.7 797.5 707.4 789.5 711 783 C714.6 776.5 714.3 773.2 714.5 767 C714.7 760.8 713.6 754.3 712 746 C710.4 737.7 707.5 726.5 705 717 C702.5 707.5 698.3 693.7 697 689 Q684 680 676 678 L659 693 C654.8 697.8 642.8 712.5 634 722 C625.2 731.5 616.3 740.5 606 750 C595.7 759.5 583.5 768.8 572 779 C560.5 789.2 547 801.2 537 811 C527 820.8 516.2 833.5 512 838 Z"/>
<path fill="url(#fzl${u})" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 C511.3 837 512.7 837 513 837 C515.3 835.2 520.3 830.5 527 826 C533.7 821.5 543 815.3 553 810 C563 804.7 575.5 799 587 794 C598.5 789 610.5 783.8 622 780 C633.5 776.2 644.5 773.5 656 771 C667.5 768.5 681.2 765.8 691 765 C700.8 764.2 710.6 765.8 714.5 766 C713.9 769.7 714.6 776.5 711 783 C707.4 789.5 701.7 797.5 693 806 C684.3 814.5 670.7 825.8 659 834 C647.3 842.2 634.8 849 623 855 C611.2 861 599.8 865.7 588 870 C576.2 874.3 564.7 878.2 552 881 C539.3 883.8 518.7 886 512 887 C505.3 886 484.7 883.8 472 881 C459.3 878.2 447.8 874.3 436 870 C424.2 865.7 412.8 861 401 855 C389.2 849 376.7 842.2 365 834 C353.3 825.8 339.7 814.5 331 806 C322.3 797.5 316.6 789.5 313 783 C309.4 776.5 310.1 769.7 309.5 767 Z"/>
<path fill="none" stroke="#0b111a" stroke-width="9" opacity=".32" stroke-linecap="round" transform="translate(0 5)" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/>
<path fill="none" data-mz="8" style="stroke:${C[7]}" stroke-width="3" opacity=".55" stroke-linecap="round" d="M331 700 C323 724 316 748 314 760 M693 700 C701 724 708 748 710 760"/>
<path fill="none" data-mz="9" style="stroke:${C[8]}" stroke-width="5" stroke-linejoin="round" d="M512 838 C507.8 833.5 497 820.8 487 811 C477 801.2 463.5 789.2 452 779 C440.5 768.8 428.3 759.5 418 750 C407.7 740.5 398.8 731.5 390 722 C381.2 712.5 369.2 697.8 365 693 L348 678 Q340 680 327 689 C325.7 693.7 321.5 707.5 319 717 C316.5 726.5 313.6 737.7 312 746 C310.4 754.3 309.3 760.8 309.5 767 C309.7 773.2 309.4 776.5 313 783 C316.6 789.5 322.3 797.5 331 806 C339.7 814.5 353.3 825.8 365 834 C376.7 842.2 389.2 849 401 855 C412.8 861 424.2 865.7 436 870 C447.8 874.3 459.3 878.2 472 881 C484.7 883.8 505.3 886 512 887 C518.7 886 539.3 883.8 552 881 C564.7 878.2 576.2 874.3 588 870 C599.8 865.7 611.2 861 623 855 C634.8 849 647.3 842.2 659 834 C670.7 825.8 684.3 814.5 693 806 C701.7 797.5 707.4 789.5 711 783 C714.6 776.5 714.3 773.2 714.5 767 C714.7 760.8 713.6 754.3 712 746 C710.4 737.7 707.5 726.5 705 717 C702.5 707.5 698.3 693.7 697 689 Q684 680 676 678 L659 693 C654.8 697.8 642.8 712.5 634 722 C625.2 731.5 616.3 740.5 606 750 C595.7 759.5 583.5 768.8 572 779 C560.5 789.2 547 801.2 537 811 C527 820.8 516.2 833.5 512 838 Z"/>
<g fill="none" stroke-linecap="round"><path data-mz="9" style="stroke:${C[8]}" stroke-width="6.4" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/><path stroke="#a2a8af" stroke-width="3.6" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/><path stroke="#f1f3f5" stroke-width="1.2" transform="translate(0 -.8)" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/><path stroke="#c6cbd1" stroke-width="5.6" stroke-linecap="butt" stroke-dasharray="1.7 1.9" d="M471 810 C475.3 812.7 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M553 810 C548.7 812.7 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/></g>
<g fill="url(#fzz${u})" stroke="#474c54" stroke-width="2"><path d="M498.5 828.5 C498.5 825.8 500.8 824 503.5 824 L520.5 824 C523.2 824 525.5 825.8 525.5 828.5 L523 846 C522.6 848.8 520.4 850.4 517.6 850.4 L506.4 850.4 C503.6 850.4 501.4 848.8 501 846 Z"/><rect x="500.5" y="845" width="23" height="31" rx="6"/></g>
<rect fill="#3a3e45" x="506" y="864" width="12" height="6.5" rx="2.2"/>
<path stroke="#fff" stroke-width="2" opacity=".75" stroke-linecap="round" d="M504.6 851 L504.6 859"/>
</g>`;
}


// Testdesign (nur Bens Konto, data-nv): hellblaues Hemd statt Quarter-Zip – Kragen, Knopfleiste, oberster Knopf offen
const SHIRT_OUTER_UNUSED = 'M348 678 Q340 680 327 689 C325.7 693.7 321.5 707.5 319 717 C316.5 726.5 313.6 737.7 312 746 C310.4 754.3 309.3 760.8 309.5 767 C309.7 773.2 309.4 776.5 313 783 C316.6 789.5 322.3 797.5 331 806 C339.7 814.5 353.3 825.8 365 834 C376.7 842.2 389.2 849 401 855 C412.8 861 424.2 865.7 436 870 C447.8 874.3 459.3 878.2 472 881 C484.7 883.8 505.3 886 512 887 C518.7 886 539.3 883.8 552 881 C564.7 878.2 576.2 874.3 588 870 C599.8 865.7 611.2 861 623 855 C634.8 849 647.3 842.2 659 834 C670.7 825.8 684.3 814.5 693 806 C701.7 797.5 707.4 789.5 711 783 C714.6 776.5 714.3 773.2 714.5 767 C714.7 760.8 713.6 754.3 712 746 C710.4 737.7 707.5 726.5 705 717 C702.5 707.5 698.3 693.7 697 689 Q684 680 676 678 Z';
function COLLAR_SHIRT(u) {
  // Hemd aus Bens Vorlage (ChatGPT, freigestellt); der gezeichnete Kopf liegt darüber
  return `<g class="fz-collar"><path fill="#f5f5f5" d="M372 640 L652 640 L640 700 L512 820 L384 700 Z"/><image href="/tutor/img/max-shirt.webp?v=7" x="251.4" y="622.5" width="523.7" height="257.8" preserveAspectRatio="none"/></g>`;
}
// Farbwechsel mit Show (rausfliegen, umziehen, Spruch)
import('./dress.js').catch(() => {});

// ---------- Marie: gleiche Kopfform und Art wie Max – eigene Züge (Brauen, Wimpern, Lippen), lange kastanienbraune Wellen, Camel-Blazer, goldene Creolen ----------
const HAIR_LINE = '#2a140a';
function MARIE_BACK(u) {
  return `<g class="fz-mback">
<defs><linearGradient id="mhb${u}" x1="0" y1="200" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#83462a"/><stop offset=".5" stop-color="#65331d"/><stop offset="1" stop-color="#3e1d10"/></linearGradient></defs>
<path fill="url(#mhb${u})" stroke="${HAIR_LINE}" stroke-width="11" stroke-linejoin="round" d="M512 188 C300 188 186 330 192 520 C196 600 178 660 186 720 C190 790 168 832 172 880 L214 856 L238 900 L270 866 L306 898 L332 862 C348 858 360 850 356 836 C336 790 328 720 334 640 L690 640 C696 720 688 790 668 836 C664 850 676 858 692 862 L718 898 L754 866 L786 900 L810 856 L852 880 C856 832 834 790 838 720 C846 660 828 600 832 520 C838 330 724 188 512 188 Z"/>
<g fill="none" stroke-linecap="round">
<path stroke="#2a1309" stroke-width="7" opacity=".55" d="M232 560 C220 630 236 690 222 760 C214 806 222 846 238 880 M270 640 C262 710 276 770 268 830 M300 700 C296 760 304 810 300 860 M792 560 C804 630 788 690 802 760 C810 806 802 846 786 880 M754 640 C762 710 748 770 756 830 M724 700 C728 760 720 810 724 860"/>
<path stroke="#a9653f" stroke-width="7" opacity=".55" d="M212 600 C204 660 216 720 206 790 M248 600 C242 660 252 720 246 780 M812 600 C820 660 808 720 818 790 M776 600 C782 660 772 720 778 780"/>
</g></g>`;
}
function MARIE_FRONT(u) {
  return `<g class="fz-hair fz-mfront">
<defs><linearGradient id="mhf${u}" x1="0" y1="200" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#95532f"/><stop offset=".55" stop-color="#733d22"/><stop offset="1" stop-color="#592c19"/></linearGradient></defs>
<path fill="url(#mhf${u})" stroke="${HAIR_LINE}" stroke-width="11" stroke-linejoin="round" d="M598 206 C420 196 250 262 226 470 C218 540 226 600 246 652 C254 590 270 532 300 486 C340 424 410 384 476 352 C530 326 576 298 604 262 C640 306 698 338 744 382 C770 408 786 452 792 510 C812 336 742 214 598 206 Z"/>
<g fill="none" stroke-linecap="round">
<path stroke="#2e1509" stroke-width="7" opacity=".55" d="M598 270 C540 318 450 350 380 390 C330 420 296 470 274 540 M604 266 C640 316 700 350 746 392 C770 420 784 460 790 500 M540 230 C450 246 344 296 290 376 C268 410 254 450 246 500 M660 232 C700 256 738 290 762 330"/>
<path stroke="#a96640" stroke-width="8" opacity=".6" d="M556 240 C470 250 380 290 330 344 M646 244 C690 266 726 300 748 340"/>
<path stroke="#dba077" stroke-width="4.5" opacity=".55" d="M540 256 C480 264 420 290 384 320 M654 262 C684 278 708 300 724 324"/>
</g>
<g fill="none" stroke="#d6a441" stroke-width="9"><circle cx="252" cy="636" r="22"/><circle cx="772" cy="636" r="22"/></g>
<g fill="none" stroke="#f6dc8e" stroke-width="3.5" opacity=".95"><path d="M237 624 a22 22 0 0 1 15 -10"/><path d="M757 624 a22 22 0 0 1 15 -10"/></g>
</g>`;
}
function MARIE_TOP(u) {
  return `<g class="fz-collar fz-mtop">
<defs>
<linearGradient id="mbz${u}" x1="0" y1="690" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d6a96f"/><stop offset=".6" stop-color="#bb8852"/><stop offset="1" stop-color="#9b6a38"/></linearGradient>
<linearGradient id="mts${u}" x1="0" y1="740" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2e35"/><stop offset="1" stop-color="#14171c"/></linearGradient>
</defs>
<path fill="#eef0f3" d="M440 680 L584 680 L580 790 L444 790 Z"/>
<path fill="url(#mts${u})" stroke="#0b111a" stroke-width="5" d="M372 742 C430 790 594 790 652 742 L708 900 L316 900 Z"/>
<path fill="none" stroke="#3d434d" stroke-width="3" opacity=".8" d="M404 768 C470 806 554 806 620 768"/>
<path fill="url(#mbz${u})" stroke="#3a2412" stroke-width="5" stroke-linejoin="round" d="M300 900 C298 810 318 748 368 712 L404 744 L392 790 L452 900 Z"/>
<path fill="url(#mbz${u})" stroke="#3a2412" stroke-width="5" stroke-linejoin="round" d="M724 900 C726 810 706 748 656 712 L620 744 L632 790 L572 900 Z"/>
<path fill="none" stroke="#7a5228" stroke-width="4" opacity=".7" d="M404 744 L440 830 M620 744 L584 830"/>
<path fill="none" stroke="#ecc995" stroke-width="3" opacity=".6" d="M372 724 C340 760 326 820 324 890 M652 724 C684 760 698 820 700 890"/>
<path fill="none" stroke="#d6a441" stroke-width="4" d="M446 786 Q512 840 578 786"/>
<circle cx="512" cy="826" r="8" fill="#e8bb57" stroke="#9a7426" stroke-width="2.5"/>
</g>`;
}

// Max zieht sich mit der Farbe um (neues Design): SVG-Filter für den Pullover. CSS-Filterfunktionen wie hue-rotate()
// greifen in Safari nicht auf SVG-Elementen – url(#…) auf einen SVG-Filter schon. app.css wählt per data-accent.
(function outfitFilters() {
  if (typeof document === 'undefined' || document.getElementById('fzo-defs')) return;
  const F = { kobalt: [28, .9, .92], aubergine: [58, .85, .85], graphit: [113, .85, .9], bordeaux: [150, 1.25, .72], cognac: [178, 1.1, .9], oliv: [-128, .75, .8], gruen: [-72, .8, .82], petrol: [-30, .85, .85] };
  const lin = (sl, ic = 0) => ['R', 'G', 'B'].map(c => `<feFunc${c} type="linear" slope="${sl}" intercept="${ic}"/>`).join('');
  let d = Object.entries(F).map(([k, [hr, sa, br]]) => `<filter id="fzo-${k}" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="${hr}"/><feColorMatrix type="saturate" values="${sa}"/><feComponentTransfer>${lin(br)}</feComponentTransfer></filter>`).join('');
  d += Object.entries(HAIRS).filter(([, v]) => v).map(([k, [hr, sa, sl, ic]]) => `<filter id="fzh-${k}" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="${hr}"/><feColorMatrix type="saturate" values="${sa}"/><feComponentTransfer>${lin(sl, ic)}</feComponentTransfer></filter>`).join('');
  d += `<filter id="fzo-std" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${lin(.54, -.1)}</feComponentTransfer></filter>`;
  const put = () => { if (!document.body) return setTimeout(put, 30); if (document.getElementById('fzo-defs')) return; const w = document.createElement('div'); w.innerHTML = `<svg id="fzo-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${d}</defs></svg>`; document.body.appendChild(w.firstChild); };
  put();
})();
