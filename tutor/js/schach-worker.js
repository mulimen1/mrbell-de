// BWL-Schach: der Professor rechnet im Hintergrund (Seite bleibt flüssig). Nicht gebündelt – lädt den Kern direkt.
import { Brett, suche, STUFEN } from './schachkern.js?v=1';
onmessage = e => {
  const { id, fen, zuege, stufe, ohneSchlag } = e.data || {};
  try {
    const b = new Brett(fen);
    for (const m of zuege || []) { if (m) b.make(m); else b.makeNull(); }
    const r = suche(b, Object.assign({}, STUFEN[stufe] || STUFEN.professor, { ohneSchlag: !!ohneSchlag }));
    postMessage({ id, zug: r.zug, wert: r.wert, tiefe: r.tiefe });
  } catch (err) { postMessage({ id, fehler: String(err && err.message || err) }); }
};
