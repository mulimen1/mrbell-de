// Max’ Sprüche für „Heute“ und die Tageschallenge – frech, ein bisschen toxisch, nie gemein.
// Bei „Schärfe“ 1 (Max-Einstellungen) bleibt er freundlich.
import { L } from './i18n.js';
import { getSpice } from './max.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const frech = () => { try { return getSpice() >= 2; } catch (e) { return true; } };

export function richtig() {
  return frech() ? pick([
    L('Richtig. Ich bin fast beeindruckt.', 'Correct. I’m almost impressed.'),
    L('Sitzt. Wer hätte das gedacht. Ich nicht.', 'Nailed it. Who saw that coming. Not me.'),
    L('Korrekt. Schreib das in die Klausur, nicht in deine Story.', 'Correct. Put that in the exam, not your story.'),
    L('Richtig! Siehst du, Denken tut gar nicht weh.', 'Correct! See, thinking doesn’t hurt.'),
    L('Treffer. Selbst ich hätte es nicht schöner sagen können. Okay, doch.', 'Spot on. Even I couldn’t have said it better. Okay, I could.')
  ]) : pick([L('Richtig!', 'Correct!'), L('Sehr gut!', 'Very good!')]);
}
export function falsch() {
  return frech() ? pick([
    L('Mutig. Falsch, aber mutig.', 'Bold. Wrong, but bold.'),
    L('Interessante Wahl. Falsche Wahl.', 'Interesting choice. Wrong choice.'),
    L('Nein. Einfach nein.', 'No. Just no.'),
    L('Das hat dir dein Bauchgefühl gesagt, oder? Feuer es.', 'Your gut told you that, right? Fire it.'),
    L('Knapp daneben ist auch vorbei. Fragt die Klausur nicht.', 'Close is still wrong. The exam won’t ask.')
  ]) : pick([L('Knapp daneben.', 'Not quite.'), L('Fast!', 'Almost!')]);
}
export function ergebnis(r, n) {
  if (!frech()) return r === n ? L('Perfekt. Alles richtig!', 'Perfect. All correct!') : r ? L('Stark – das sitzt schon.', 'Nice – that’s sticking.') : L('Morgen holst du sie dir.', 'You’ll get them tomorrow.');
  if (r === n) return pick([L(`${r} von ${n}. Okay, das war sogar mir zu gut.`, `${r} of ${n}. Okay, that was too good even for me.`), L(`${r} von ${n}. Screenshot das, das passiert nicht oft.`, `${r} of ${n}. Screenshot it, that doesn’t happen often.`)]);
  if (r === 0) return pick([L(`0 von ${n}. Mutig. Morgen bitte mit Gehirn.`, `0 of ${n}. Bold. Bring your brain tomorrow.`), L(`0 von ${n}. Ich tu so, als hätte ich nichts gesehen.`, `0 of ${n}. I’ll pretend I didn’t see that.`)]);
  if (r === n - 1) return L(`${r} von ${n}. Fast. „Fast“ gibt in der Klausur null Punkte.`, `${r} of ${n}. Almost. “Almost” scores zero in the exam.`);
  return L(`${r} von ${n}. Immerhin nicht null.`, `${r} of ${n}. At least not zero.`);
}
// Satz zu den Tageszielen – je später der Tag und je weniger geschafft, desto spitzer
export function zieleSatz(fertig, n) {
  const hr = new Date().getHours();
  if (fertig === n) return frech() ? pick([L('Alles geschafft. Ich hab nichts zu meckern. Ungewohnt.', 'All done. Nothing to complain about. Weird.'), L('Alles erledigt. Jetzt darfst du TikTok. Zehn Minuten.', 'All done. Now you may TikTok. Ten minutes.')]) : L('Alles für heute geschafft. Stark.', 'All done for today. Nice.');
  if (!frech()) return fertig ? L(`Noch ${n - fertig} ${n - fertig === 1 ? 'Ziel' : 'Ziele'} für heute.`, `${n - fertig} goals left today.`) : L('Drei kurze Ziele für heute – los geht’s.', 'Three quick goals for today – let’s go.');
  if (!fertig && hr >= 20) return L(`Es ist ${hr} Uhr und du hast 0 von ${n}. Ich sag nichts. Ich schau nur.`, `It’s ${hr}:00 and you’re at 0 of ${n}. I’m not saying anything. Just looking.`);
  if (!fertig) return pick([L(`0 von ${n}. Die Klausur lacht schon.`, `0 of ${n}. The exam is already laughing.`), L(`Drei Ziele. Zehn Minuten. Keine Ausreden.`, `Three goals. Ten minutes. No excuses.`)]);
  return pick([L(`${fertig} von ${n}. Halbe Sachen machen wir hier nicht.`, `${fertig} of ${n}. We don’t do half measures here.`), L(`${fertig} von ${n}. Nicht schlecht. Nicht fertig.`, `${fertig} of ${n}. Not bad. Not done.`)]);
}
export function countdownSatz(tage) {
  if (!frech()) return '';
  if (tage <= 1) return L('Panik ist auch eine Lernmethode.', 'Panic is a study method too.');
  if (tage <= 3) return L('Die Uhr tickt. Laut.', 'The clock is ticking. Loudly.');
  if (tage <= 7) return L('Eine Woche. Netflix kann warten.', 'One week. Netflix can wait.');
  return '';
}
