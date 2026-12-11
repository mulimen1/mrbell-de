// BWL-Schach – Schachkern ohne Abhängigkeiten: Regeln (0x88-Brett), Zuggenerator, Bewertung, Suche (Alpha-Beta).
// Wird von schach.js (Seite) und schach-worker.js (Rechnen im Hintergrund) benutzt.
// Figuren: Weiß 1–6 (B, S, L, T, D, K), Schwarz = | 8. Felder: 0x88, Index = Reihe*16 + Linie, Reihe 0 = 8. Reihe.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, W = 0, S = 8;
const F_CAP = 1, F_DBL = 2, F_EP = 4, F_OO = 8, F_OOO = 16, F_PROMO = 32;
export const mv = (f, t, pr = 0, fl = 0) => f | (t << 7) | (pr << 14) | (fl << 18);
export const mF = m => m & 127, mT = m => (m >> 7) & 127, mPr = m => (m >> 14) & 15, mFl = m => (m >> 18) & 63;
const ND = [-33, -31, -18, -14, 14, 18, 31, 33], KD = [-17, -16, -15, -1, 1, 15, 16, 17], BD = [-17, -15, 15, 17], RD = [-16, -1, 1, 16];
export const sqName = s => 'abcdefgh'[s & 7] + (8 - (s >> 4));
export const sqOf = n => (8 - +n[1]) * 16 + 'abcdefgh'.indexOf(n[0]);

// Zobrist-Zahlen (fest, damit Wiederholung erkannt wird)
let seed = 0x9e3779b9;
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed | 0; };
const ZP = Array.from({ length: 16 }, () => Array.from({ length: 128 }, rnd)), ZC = Array.from({ length: 16 }, rnd), ZE = Array.from({ length: 8 }, rnd), ZS = rnd();

export class Brett {
  constructor(fen) { this.b = new Int8Array(128); this.hist = []; this.reps = []; this.load(fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); }
  load(fen) {
    const [pos, side, cas, ep, half, full] = fen.trim().split(/\s+/);
    this.b.fill(0); let r = 0, f = 0;
    for (const c of pos) {
      if (c === '/') { r++; f = 0; continue; }
      if (/\d/.test(c)) { f += +c; continue; }
      const t = 'pnbrqk'.indexOf(c.toLowerCase()) + 1; this.b[r * 16 + f] = t | (c === c.toLowerCase() ? S : W); f++;
    }
    this.turn = side === 'b' ? S : W;
    this.cas = (cas.includes('K') ? 1 : 0) | (cas.includes('Q') ? 2 : 0) | (cas.includes('k') ? 4 : 0) | (cas.includes('q') ? 8 : 0);
    this.ep = ep && ep !== '-' ? sqOf(ep) : -1; this.half = +half || 0; this.full = +full || 1;
    this.king = [0, 0]; for (let s = 0; s < 128; s++) if (!(s & 0x88) && (this.b[s] & 7) === K) this.king[this.b[s] & 8 ? 1 : 0] = s;
    this.hash = this.calcHash(); this.hist = []; this.reps = [this.hash];
  }
  calcHash() { let h = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.b[s]) h ^= ZP[this.b[s]][s]; h ^= ZC[this.cas]; if (this.ep >= 0) h ^= ZE[this.ep & 7]; if (this.turn) h ^= ZS; return h; }
  fen() {
    let o = '';
    for (let r = 0; r < 8; r++) { let e = 0; for (let f = 0; f < 8; f++) { const p = this.b[r * 16 + f]; if (!p) { e++; continue; } if (e) { o += e; e = 0; } const c = ' pnbrqk'[p & 7]; o += p & 8 ? c : c.toUpperCase(); } if (e) o += e; if (r < 7) o += '/'; }
    const c = (this.cas & 1 ? 'K' : '') + (this.cas & 2 ? 'Q' : '') + (this.cas & 4 ? 'k' : '') + (this.cas & 8 ? 'q' : '');
    return `${o} ${this.turn ? 'b' : 'w'} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }
  // Wird Feld s von Farbe by angegriffen?
  attacked(s, by) {
    const b = this.b;
    const pd = by === W ? 16 : -16;   // weiße Bauern greifen von unten an (größere Reihe)
    for (const d of [pd - 1, pd + 1]) { const q = s + d; if (!(q & 0x88) && b[q] === (P | by)) return true; }
    for (const d of ND) { const q = s + d; if (!(q & 0x88) && b[q] === (N | by)) return true; }
    for (const d of KD) { const q = s + d; if (!(q & 0x88) && b[q] === (K | by)) return true; }
    for (const d of BD) { let q = s + d; while (!(q & 0x88)) { const p = b[q]; if (p) { if ((p & 8) === by && ((p & 7) === B || (p & 7) === Q)) return true; break; } q += d; } }
    for (const d of RD) { let q = s + d; while (!(q & 0x88)) { const p = b[q]; if (p) { if ((p & 8) === by && ((p & 7) === R || (p & 7) === Q)) return true; break; } q += d; } }
    return false;
  }
  inCheck(c = this.turn) { return this.attacked(this.king[c ? 1 : 0], c ^ 8); }
  // Pseudo-legale Züge (nurSchlag: nur Schlagzüge und Umwandlungen – für die Ruhesuche)
  gen(nurSchlag = false) {
    const b = this.b, me = this.turn, op = me ^ 8, out = [];
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s]; if (!p || (p & 8) !== me) continue;
      const t = p & 7;
      if (t === P) {
        const d = me === W ? -16 : 16, start = me === W ? 6 : 1, last = me === W ? 0 : 7, q = s + d;
        if (!(q & 0x88) && !b[q]) {
          if ((q >> 4) === last) for (const pr of [Q, N, R, B]) out.push(mv(s, q, pr, F_PROMO));
          else if (!nurSchlag) { out.push(mv(s, q)); const q2 = q + d; if ((s >> 4) === start && !b[q2]) out.push(mv(s, q2, 0, F_DBL)); }
        }
        for (const dd of [d - 1, d + 1]) {
          const c = s + dd; if (c & 0x88) continue;
          if (b[c] && (b[c] & 8) === op) { if ((c >> 4) === last) for (const pr of [Q, N, R, B]) out.push(mv(s, c, pr, F_PROMO | F_CAP)); else out.push(mv(s, c, 0, F_CAP)); }
          else if (c === this.ep) out.push(mv(s, c, 0, F_EP | F_CAP));
        }
      } else if (t === N || t === K) {
        for (const d of t === N ? ND : KD) { const q = s + d; if (q & 0x88) continue; const x = b[q]; if (!x) { if (!nurSchlag) out.push(mv(s, q)); } else if ((x & 8) === op) out.push(mv(s, q, 0, F_CAP)); }
        if (t === K && !nurSchlag) {
          const r0 = me === W ? 0x70 : 0x00, kb = me === W ? 1 : 4, qb = me === W ? 2 : 8;
          if (s === r0 + 4 && !this.attacked(s, op)) {
            if (this.cas & kb && !b[r0 + 5] && !b[r0 + 6] && b[r0 + 7] === (R | me) && !this.attacked(r0 + 5, op) && !this.attacked(r0 + 6, op)) out.push(mv(s, r0 + 6, 0, F_OO));
            if (this.cas & qb && !b[r0 + 3] && !b[r0 + 2] && !b[r0 + 1] && b[r0] === (R | me) && !this.attacked(r0 + 3, op) && !this.attacked(r0 + 2, op)) out.push(mv(s, r0 + 2, 0, F_OOO));
          }
        }
      } else {
        const ds = t === B ? BD : t === R ? RD : KD;
        for (const d of ds) { let q = s + d; while (!(q & 0x88)) { const x = b[q]; if (!x) { if (!nurSchlag) out.push(mv(s, q)); } else { if ((x & 8) === op) out.push(mv(s, q, 0, F_CAP)); break; } q += d; } }
      }
    }
    return out;
  }
  make(m) {
    const b = this.b, f = mF(m), t = mT(m), fl = mFl(m), p = b[f], me = this.turn;
    let cap = b[t], capSq = t;
    if (fl & F_EP) { capSq = t + (me === W ? 16 : -16); cap = b[capSq]; }
    this.hist.push([m, cap, this.cas, this.ep, this.half, this.hash]);
    let h = this.hash ^ ZC[this.cas] ^ (this.ep >= 0 ? ZE[this.ep & 7] : 0);
    if (cap) { b[capSq] = 0; h ^= ZP[cap][capSq]; }
    b[f] = 0; h ^= ZP[p][f];
    const np = fl & F_PROMO ? (mPr(m) | me) : p; b[t] = np; h ^= ZP[np][t];
    if (fl & (F_OO | F_OOO)) { const r0 = t & 0x70, rf = fl & F_OO ? r0 + 7 : r0, rt = fl & F_OO ? r0 + 5 : r0 + 3, rk = R | me; b[rf] = 0; b[rt] = rk; h ^= ZP[rk][rf] ^ ZP[rk][rt]; }
    if ((p & 7) === K) this.king[me ? 1 : 0] = t;
    // Rochaderechte
    const strip = s => (s === 0x74 ? 3 : s === 0x77 ? 1 : s === 0x70 ? 2 : s === 0x04 ? 12 : s === 0x07 ? 4 : s === 0x00 ? 8 : 0);
    this.cas &= ~(strip(f) | strip(t));
    this.ep = fl & F_DBL ? (f + t) >> 1 : -1;
    this.half = (p & 7) === P || cap ? 0 : this.half + 1;
    if (me === S) this.full++;
    this.turn ^= 8;
    h ^= ZC[this.cas] ^ (this.ep >= 0 ? ZE[this.ep & 7] : 0) ^ ZS;
    this.hash = h; this.reps.push(h);
    return cap;
  }
  unmake() {
    const [m, cap, cas, ep, half, hash] = this.hist.pop(); this.reps.pop();
    const b = this.b, f = mF(m), t = mT(m), fl = mFl(m);
    this.turn ^= 8; const me = this.turn;
    if (me === S) this.full--;
    const moved = fl & F_PROMO ? (P | me) : b[t];
    b[f] = moved; b[t] = 0;
    if (fl & F_EP) b[t + (me === W ? 16 : -16)] = cap; else if (cap) b[t] = cap;
    if (fl & (F_OO | F_OOO)) { const r0 = t & 0x70, rf = fl & F_OO ? r0 + 7 : r0, rt = fl & F_OO ? r0 + 5 : r0 + 3; b[rt] = 0; b[rf] = R | me; }
    if ((moved & 7) === K) this.king[me ? 1 : 0] = f;
    this.cas = cas; this.ep = ep; this.half = half; this.hash = hash;
  }
  // Nullzug (für die Suche)
  makeNull() { this.hist.push([0, 0, this.cas, this.ep, this.half, this.hash]); let h = this.hash ^ ZS ^ (this.ep >= 0 ? ZE[this.ep & 7] : 0); this.ep = -1; this.turn ^= 8; this.hash = h; this.reps.push(h); }
  unmakeNull() { const [, , cas, ep, half, hash] = this.hist.pop(); this.reps.pop(); this.turn ^= 8; this.cas = cas; this.ep = ep; this.half = half; this.hash = hash; }
  legal() { const out = [], me = this.turn; for (const m of this.gen()) { this.make(m); if (!this.attacked(this.king[me ? 1 : 0], me ^ 8)) out.push(m); this.unmake(); } return out; }
  wiederholung() { let n = 0; for (let i = this.reps.length - 1; i >= 0 && i >= this.reps.length - 1 - this.half; i -= 2) if (this.reps[i] === this.hash) n++; return n; }
  zuWenig() {   // ungenügendes Material
    let leicht = 0; for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const t = this.b[s] & 7; if (!t || t === K) continue; if (t === N || t === B) leicht++; else return false; }
    return leicht <= 1;
  }
  // Stand der Partie: '' läuft, 'matt', 'patt', 'remis50', 'remis3', 'remisMat'
  status() {
    const l = this.legal();
    if (!l.length) return this.inCheck() ? 'matt' : 'patt';
    if (this.half >= 100) return 'remis50';
    if (this.wiederholung() >= 3) return 'remis3';
    if (this.zuWenig()) return 'remisMat';
    return '';
  }
  // Kurzschreibweise (deutsch: K D T L S, Bauer ohne Buchstabe)
  san(m, legal = this.legal()) {
    const f = mF(m), t = mT(m), fl = mFl(m), p = this.b[f], tp = p & 7;
    let s;
    if (fl & F_OO) s = 'O-O'; else if (fl & F_OOO) s = 'O-O-O';
    else {
      const L_ = ' BSLTDK'[tp];
      if (tp === P) s = (fl & F_CAP ? sqName(f)[0] + 'x' : '') + sqName(t) + (fl & F_PROMO ? '=' + ' BSLTDK'[mPr(m)] : '');
      else {
        const others = legal.filter(o => o !== m && mT(o) === t && (this.b[mF(o)] & 7) === tp);
        let dis = ''; if (others.length) { const sameFile = others.some(o => (mF(o) & 7) === (f & 7)), sameRank = others.some(o => (mF(o) >> 4) === (f >> 4)); dis = !sameFile ? sqName(f)[0] : !sameRank ? sqName(f)[1] : sqName(f); }
        s = L_ + dis + (fl & F_CAP ? 'x' : '') + sqName(t);
      }
    }
    this.make(m); const ch = this.inCheck(), mat = ch && !this.legal().length; this.unmake();
    return s + (mat ? '#' : ch ? '+' : '');
  }
}
export const istSchlag = m => !!(mFl(m) & F_CAP);
export const istUmwandlung = m => !!(mFl(m) & F_PROMO);
export const istRochade = m => !!(mFl(m) & (F_OO | F_OOO));

// ---------- Bewertung (Material + Feldtabellen, Mittel- und Endspiel gemischt) ----------
const VAL = [0, 100, 320, 330, 500, 900, 0];
const T = {
  1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  4: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  7: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
};
const idx = (s, c) => { const r = s >> 4, f = s & 7; return (c ? 7 - r : r) * 8 + f; };
export function bewerte(br) {   // aus Sicht der Seite am Zug
  const b = br.b; let mg = 0, ph = 0, eg = 0;
  for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = b[s]; if (!p) continue; const t = p & 7; if (t === N || t === B) ph += 1; else if (t === R) ph += 2; else if (t === Q) ph += 4; }
  const end = Math.min(24, ph) / 24;   // 1 = Mittelspiel, 0 = Endspiel
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) continue; const p = b[s]; if (!p) continue; const t = p & 7, c = p & 8, i = idx(s, c), sg = c ? -1 : 1;
    let v = VAL[t] + (t === K ? (T[6][i] * end + T[7][i] * (1 - end)) : T[t][i]);
    mg += sg * v;
  }
  // Läuferpaar
  let lw = 0, lb = 0; for (let s = 0; s < 128; s++) { if (s & 0x88) continue; if (b[s] === (B | W)) lw++; else if (b[s] === (B | S)) lb++; }
  if (lw >= 2) mg += 30; if (lb >= 2) mg -= 30;
  void eg;
  return br.turn === W ? mg : -mg;
}

// ---------- Suche ----------
const MATE = 100000;
export function suche(br, { zeitMs = 1000, maxTiefe = 6, zufall = 0, fehler = 0, ohneSchlag = false } = {}) {
  const t0 = Date.now(); let knoten = 0, stop = false;
  const tt = new Map(), killer = [], histT = new Int32Array(128 * 128);
  const zeit = () => { if ((++knoten & 1023) === 0 && Date.now() - t0 > zeitMs) stop = true; return stop; };
  const ordne = (ms, best, ply) => {
    const k = killer[ply] || [];
    return ms.map(m => { let sc = 0; if (m === best) sc = 1e7; else if (mFl(m) & F_CAP) { const v = br.b[mT(m)] & 7 || P, a = br.b[mF(m)] & 7; sc = 1e6 + VAL[v] * 10 - VAL[a]; } else if (mFl(m) & F_PROMO) sc = 9e5; else if (m === k[0] || m === k[1]) sc = 8e5; else sc = histT[mF(m) * 128 + mT(m)]; return [sc, m]; }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  };
  const ruhe = (alpha, beta, ply) => {
    if (zeit()) return 0;
    const stand = bewerte(br); if (stand >= beta) return beta; if (stand > alpha) alpha = stand;
    const me = br.turn;
    for (const m of ordne(br.gen(true), 0, 60)) {
      if (stand + VAL[br.b[mT(m)] & 7 || 1] + 200 < alpha && !(mFl(m) & F_PROMO)) continue;   // Delta
      br.make(m); if (br.attacked(br.king[me ? 1 : 0], me ^ 8)) { br.unmake(); continue; }
      const sc = -ruhe(-beta, -alpha, ply + 1); br.unmake();
      if (stop) return 0;
      if (sc >= beta) return beta; if (sc > alpha) alpha = sc;
    }
    return alpha;
  };
  const nega = (tiefe, alpha, beta, ply, nullOk) => {
    if (zeit()) return 0;
    if (ply && (br.wiederholung() >= 2 || br.half >= 100)) return 0;
    const imSchach = br.inCheck(); if (imSchach) tiefe++;
    if (tiefe <= 0) return ruhe(alpha, beta, ply);
    const e = tt.get(br.hash);
    if (e && e.d >= tiefe && ply) { if (e.f === 0) return e.s; if (e.f === 1 && e.s >= beta) return e.s; if (e.f === 2 && e.s <= alpha) return e.s; }
    // Nullzug
    if (nullOk && !imSchach && tiefe >= 3 && ply) {
      let fig = 0; for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = br.b[s]; if (p && (p & 8) === br.turn && (p & 7) > P && (p & 7) < K) { fig = 1; break; } }
      if (fig) { br.makeNull(); const sc = -nega(tiefe - 3, -beta, -beta + 1, ply + 1, false); br.unmakeNull(); if (stop) return 0; if (sc >= beta) return beta; }
    }
    const me = br.turn; let best = 0, bestSc = -MATE * 2, legal = 0; const a0 = alpha;
    for (const m of ordne(br.gen(), e && e.m, ply)) {
      br.make(m); if (br.attacked(br.king[me ? 1 : 0], me ^ 8)) { br.unmake(); continue; }
      legal++;
      let sc;
      if (legal > 4 && tiefe >= 3 && !imSchach && !(mFl(m) & (F_CAP | F_PROMO)) && !br.inCheck()) { sc = -nega(tiefe - 2, -alpha - 1, -alpha, ply + 1, true); if (sc > alpha) sc = -nega(tiefe - 1, -beta, -alpha, ply + 1, true); }
      else sc = -nega(tiefe - 1, -beta, -alpha, ply + 1, true);
      br.unmake();
      if (stop) return 0;
      if (sc > bestSc) { bestSc = sc; best = m; }
      if (sc > alpha) { alpha = sc; if (!(mFl(m) & F_CAP)) histT[mF(m) * 128 + mT(m)] += tiefe * tiefe; }
      if (alpha >= beta) { if (!(mFl(m) & F_CAP)) { const k = killer[ply] || (killer[ply] = []); if (k[0] !== m) { k[1] = k[0]; k[0] = m; } } break; }
    }
    if (!legal) return imSchach ? -MATE + ply : 0;
    if (Math.abs(bestSc) < MATE - 1000) tt.set(br.hash, { d: tiefe, s: bestSc, f: bestSc <= a0 ? 2 : bestSc >= beta ? 1 : 0, m: best });   // Mattwerte nicht speichern (hängen von der Tiefe ab)
    else tt.set(br.hash, { d: -1, s: 0, f: 3, m: best });
    return bestSc;
  };
  const wurzel = br.legal().filter(m => !ohneSchlag || !(mFl(m) & F_CAP)); if (!wurzel.length) return { zug: 0, wert: 0, tiefe: 0 };   // ohneSchlag: Schlagen ist in diesem Zug gesperrt (Frage verpatzt)
  // Fehler (schwache Stufe): manchmal ein zufälliger Zug
  if (fehler && Math.random() < fehler) return { zug: wurzel[Math.floor(Math.random() * wurzel.length)], wert: 0, tiefe: 0, zufall: true };
  let bestZug = wurzel[0], bestWert = 0, tiefeOk = 0, liste = [];
  for (let d = 1; d <= maxTiefe; d++) {
    const werte = []; let alpha = -MATE * 2;
    const e = tt.get(br.hash); const ord = ordne(wurzel, e ? e.m : bestZug, 0);
    for (const m of ord) {
      br.make(m); const sc = -nega(d - 1, -MATE * 2, -alpha + (zufall ? zufall : 0), 1, true); br.unmake();
      if (stop) break;
      werte.push([sc, m]); if (sc > alpha) alpha = sc;
    }
    if (stop && d > 1) break;
    werte.sort((a, b) => b[0] - a[0]);
    if (werte.length) { liste = werte; bestZug = werte[0][1]; bestWert = werte[0][0]; tiefeOk = d; tt.set(br.hash, { d, s: bestWert, f: 0, m: bestZug }); }
    if (Math.abs(bestWert) > MATE - 100) break;
    if (Date.now() - t0 > zeitMs * 0.6) break;
  }
  // Etwas Abwechslung: unter fast gleich guten Zügen zufällig wählen (echt größer: Werte genau am Fensterrand sind nur Schranken)
  if (zufall && liste.length > 1 && Math.abs(bestWert) < MATE - 1000) { const gute = liste.slice(0, 5).filter(x => x[0] > bestWert - zufall && Math.abs(x[0]) < MATE - 1000); if (gute.length) bestZug = gute[Math.floor(Math.random() * gute.length)][1]; }
  return { zug: bestZug, wert: bestWert, tiefe: tiefeOk, knoten };
}
// Stufen: Assistent (Anfänger), Professor (gut), Dekan (stark)
export const STUFEN = {
  assistent: { zeitMs: 350, maxTiefe: 2, zufall: 90, fehler: 0.12, quote: 0.6 },
  professor: { zeitMs: 900, maxTiefe: 4, zufall: 8, fehler: 0, quote: 0.75 },
  dekan: { zeitMs: 2200, maxTiefe: 8, zufall: 0, fehler: 0, quote: 0.9 }
};
