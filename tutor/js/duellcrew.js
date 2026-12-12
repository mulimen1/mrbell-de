// Max' Crew: Spielfiguren aus der BWL-Max-Welt. Jeden Tag fordert eine davon im Tagesduell heraus (fdt.js tagesGegner).
// Die gleiche Liste steht im Server-Code des Duells (Knoten „Anwenden“) für ältere Crew-Duelle – bei Änderungen beide anpassen.
import { L } from './i18n.js';

export const CREW = {
  bilanz: { n: 'Prof. Bilanz', r: L('Professor für Rechnungswesen', 'Accounting professor'), f: { p: 'max', style: 'afro', hair: 'weiss', eyes: 'rund', neck: 'fliege', shirt: 'strick' } },
  will: { n: 'Wall-Street-Will', r: L('Börsenhändler aus New York', 'Trader from New York'), f: { p: 'max', style: 'banker', hair: 'schwarz', eyes: 'sonnenbrille', neck: 'krawatte', shirt: 'hemd' } },
  carla: { n: 'Controlling-Carla', r: L('Controllerin, lebt für Kennzahlen', 'Controller, lives for KPIs'), f: { p: 'marie', style: 'mdutt', hair: 'c-2b2420', eyes: 'brille', neck: 'perlen', top: 'graphit' } },
  sam: { n: 'Startup-Sam', r: L('Gründer, drei Start-ups, ein Hoodie', 'Founder, three start-ups, one hoodie'), f: { p: 'max', style: 'undercut', hair: 'blond', head: 'cap', shirt: 'hoodie' } },
  mia: { n: 'Marketing-Mia', r: L('Marketing-Managerin', 'Marketing manager'), f: { p: 'marie', style: 'mlocken', hair: 'c-f08bc4', eyes: 'herz', face: 'creolen' } },
  fiona: { n: 'Finanz-Fiona', r: L('Investment-Analystin', 'Investment analyst'), f: { p: 'marie', style: 'mlang', hair: 'c-e2b36a', eyes: 'cateye', neck: 'kette', top: 'kobalt' } },
  stefan: { n: 'Steuer-Stefan', r: L('Steuerhai – findet jede Lücke, auch deine', 'Tax shark – finds every loophole, including yours'), f: { p: 'max', style: 'seitenscheitel', hair: 'dunkelblond', eyes: 'brille', neck: 'krawatte-streifen', shirt: 'anzug' } },
  vince: { n: 'VWL-Vince', r: L('Volkswirt mit Meinung', 'Economist with opinions'), f: { p: 'max', style: 'locken', hair: 'braun', head: 'muetze', eyes: 'klar', shirt: 'rolli' } }
};
