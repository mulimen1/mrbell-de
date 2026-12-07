// Sprache des Excel-Trainers: Standard deutsch (Werkzeugseite). Die App schaltet auf Englisch, wenn die Seite englisch ist –
// dann englisches Excel: SUM statt SUMME, Komma als Trennzeichen, Punkt als Dezimalzeichen, englische Kürzel und Texte.
export const XL = { en: false };
export const setXlEn = v => { XL.en = !!v; };
export const xt = (de, en) => (XL.en && en != null ? en : de);
