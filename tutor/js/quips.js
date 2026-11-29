// Max’ Spaßfragen (Rich-Kid, provokant, nie gemein) – unten rechts (assistant.js) und oben auf „Heute“ (mission.js)
import { L } from './i18n.js';

export const QUIPS = () => L([
    ['Daytona, Batman-GMT oder Submariner – welche Rolex steht mir besser?', ['Daytona', 'Batman', 'Submariner'], ['Klassiker. Wie mein Kapitalwert: immer positiv.', 'Mutig. Papa sagt, Blau-Schwarz ist das neue Beige.', 'Zeitlos. Wie die doppelte Buchführung.'], [46, 22, 32]],
    ['Saint-Tropez, Monaco oder Sylt – wo verbring ich das nächste Semester?', ['Saint-Tropez', 'Monaco', 'Sylt'], ['Gute Wahl. Club 55 statt Hörsaal 3.', 'Steuerlich clever. Du lernst schnell.', 'Heimvorteil. Ich reservier schon mal in Kampen.'], [34, 24, 42]],
    ['Privatjet chartern, kaufen – oder doch Airline?', ['Chartern', 'Kaufen', 'Airline'], ['Asset-light. Du hast BWL verstanden.', 'Bilanzverlängerung deluxe. Respekt.', 'First Class, hoffe ich. Sonst reden wir nicht mehr.'], [33, 52, 15]],
    ['Aperol oder Hugo – was trinkt man beim Lernen?', ['Aperol', 'Hugo'], ['Orange ist das neue Gold. Weiterlernen!', 'Sylt-Klassiker. Aber erst nach dem Quiz.'], [74, 26]],
    ['Polo oder Golf – womit netzwerk ich am Wochenende?', ['Polo', 'Golf'], ['Pferde sind auch nur Anlagevermögen.', 'Handicap runter, Kontakte rauf.'], [31, 69]],
    ['Kampen oder Keitum – wo steht mein nächstes Ferienhaus?', ['Kampen', 'Keitum'], ['Natürlich. Die Whiskeystraße ruft.', 'Understatement. Gefällt mir.'], [71, 29]],
    ['Lambo oder G-Klasse – womit fahr ich zur Klausur?', ['Lambo', 'G-Klasse'], ['Laut, aber verdient. Wie deine 1,0.', 'Parkt quer vor dem Audimax. Stil.'], [44, 56]],
    ['Erbe, Start-up oder ETF – wie werd ich reich(er)?', ['Erbe', 'Start-up', 'ETF'], ['Ehrlich. Hat bei mir auch geklappt.', 'Burn Rate ist auch eine Kennzahl.', 'Langweilig. Funktioniert leider.'], [21, 38, 41]],
    ['Yacht oder Chalet – was kauf ich nach deiner Klausur?', ['Yacht', 'Chalet'], ['Abschreibung über 10 Jahre. Lecker.', 'Gstaad statt Mensa. Verstanden.'], [57, 43]],
    ['Butler, Chauffeur oder Privatkoch – wen stell ich zuerst ein?', ['Butler', 'Chauffeur', 'Koch'], ['Klassisch. Friedrich freut sich auf Kollegen.', 'Dann kann ich hinten Karteikarten lernen.', 'Trüffel zum Frühstück. Kostenrechnung später.'], [36, 29, 35]],
    ['Champagner oder Mate – was trinkst du heute beim Lernen?', ['Champagner', 'Mate'], ['Mittwochs? Wir verstehen uns.', 'Studentenbudget. Ich lass es durchgehen.'], [18, 82]],
    ['St. Moritz oder Kitzbühel – wo fahr ich Ski, während du lernst?', ['St. Moritz', 'Kitzbühel'], ['Natürlich. Kitz ist für Neureiche.', 'Hahnenkamm. Fast so steil wie deine Lernkurve.'], [52, 48]],
    ['Wer macht deine Steuererklärung – du, Papa oder ein Steuerberater?', ['Ich', 'Papa', 'Steuerberater'], ['Selbst ist der BWLer. Respekt.', 'Familienbetrieb. Kenn ich.', 'Outsourcing. Du denkst schon wie ich.'], [41, 34, 25]],
  ], [
    ['Daytona, Batman GMT or Submariner – which Rolex suits me best?', ['Daytona', 'Batman', 'Submariner'], ['A classic. Like my NPV: always positive.', 'Bold. Dad says blue-black is the new beige.', 'Timeless. Like double-entry bookkeeping.'], [46, 22, 32]],
    ['Saint-Tropez or Monaco – where do I spend next semester?', ['Saint-Tropez', 'Monaco'], ['Good call. Club 55 instead of lecture hall 3.', 'Tax-smart. You learn fast.'], [58, 42]],
    ['Charter a jet, buy one – or fly commercial?', ['Charter', 'Buy', 'Airline'], ['Asset-light. You get business.', 'Balance sheet extension deluxe. Respect.', 'First class, I hope. Otherwise we’re done.'], [33, 52, 15]],
    ['Aperol or Hugo – what do you drink while studying?', ['Aperol', 'Hugo'], ['Orange is the new gold. Keep going!', 'A classic. But only after the quiz.'], [74, 26]],
    ['Polo or golf – where do I network this weekend?', ['Polo', 'Golf'], ['Horses are just fixed assets.', 'Handicap down, contacts up.'], [31, 69]],
  ]);
export const VERDICT = () => L({
    npc: ['Du NPC.', 'Mainstream-Move. NPC-Energie.', 'Mit der Herde. Sicher ist sicher.', 'Basic, aber solide. NPC.', 'Wie alle. Ich sag nix.'],
    mid: ['Solide Mitte. Weder NPC noch Legende.', 'Ausgeglichen – wie eine gute Bilanz.', 'Halb Herde, halb Main Character.'],
    rare: ['Du bist was Besonderes. Bild dir nix drauf ein.', 'Auch ein blindes Huhn findet mal ein Korn.', 'Minderheit. Mutig – oder einfach verpeilt.', 'Main-Character-Energie. Übertreib’s nicht.'],
  }, {
    npc: ['You NPC.', 'Mainstream move. NPC energy.', 'With the herd. Safe choice.', 'Basic but solid. NPC.'],
    mid: ['Solid middle. Not NPC, not legend.', 'Balanced – like a good balance sheet.'],
    rare: ['You’re special. Don’t let it go to your head.', 'Even a blind squirrel finds a nut.', 'Minority. Brave – or just lost.'],
  });
