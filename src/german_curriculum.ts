export type GrammarTaskKind = "choice" | "word_order";

export interface GrammarTaskChoice {
  id: string;
  kind: "choice";
  promptDe: string;
  promptHint: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface GrammarTaskWordOrder {
  id: string;
  kind: "word_order";
  promptDe: string;
  promptHint: string;
  tiles: string[];
  correctOrder: string[];
  explanation: string;
}

export type GrammarTask = GrammarTaskChoice | GrammarTaskWordOrder;

export interface GrammarStationSpec {
  id: string;
  level: number;
  title: string;
  placeName: string;
  topicDe: string;
  topicEn: string;
  accentColor: string;
  x: number;
  z: number;
  passingScore: number;
  tasks: GrammarTask[];
}

export type PublicGrammarTask =
  | {
      id: string;
      kind: "choice";
      promptDe: string;
      promptHint: string;
      promptHintDe: string;
      options: string[];
    }
  | {
      id: string;
      kind: "word_order";
      promptDe: string;
      promptHint: string;
      promptHintDe: string;
      tiles: string[];
    };

export interface PublicGrammarStation {
  id: string;
  level: number;
  title: string;
  placeName: string;
  topicDe: string;
  topicEn: string;
  accentColor: string;
  x: number;
  z: number;
  passingScore: number;
  tasks: PublicGrammarTask[];
}

export interface VocabOrbSpec {
  id: string;
  termDe: string;
  meaningEn: string;
  tipDe: string;
  tipEn: string;
}

export const GERMAN_GRAMMAR_STATIONS: GrammarStationSpec[] = [
  {
    id: "lvl-1-artikel",
    level: 1,
    title: "Artikel-Tor",
    placeName: "Clocktower Plaza",
    topicDe: "Bestimmte Artikel: der, die, das",
    topicEn: "Definite Articles (Nominative)",
    accentColor: "#2c7a4b",
    x: 8.5,
    z: -24.5,
    passingScore: 7,
    tasks: [
      {
        id: "l1-t1",
        kind: "choice",
        promptDe: "___ Hund schläft ruhig unter dem Baum.",
        promptHint: "Hund is masculine (m.).",
        options: ["Der", "Die", "Das", "Den"],
        correctAnswer: "Der",
        explanation: "Der Hund is masculine singular in the nominative case -> Der.",
      },
      {
        id: "l1-t2",
        kind: "choice",
        promptDe: "___ Katze trinkt gern frische Milch.",
        promptHint: "Katze is feminine (f.).",
        options: ["Der", "Die", "Das", "Dem"],
        correctAnswer: "Die",
        explanation: "Die Katze is feminine singular in the nominative case -> Die.",
      },
      {
        id: "l1-t3",
        kind: "choice",
        promptDe: "___ Buch liegt auf dem großen Tisch.",
        promptHint: "Buch is neuter (n.).",
        options: ["Der", "Die", "Das", "Ein"],
        correctAnswer: "Das",
        explanation: "Das Buch is neuter singular -> Das.",
      },
      {
        id: "l1-t4",
        kind: "choice",
        promptDe: "___ Kinder spielen heute auf der Insel.",
        promptHint: "Kinder is plural (Pl.).",
        options: ["Der", "Die", "Das", "Den"],
        correctAnswer: "Die",
        explanation: "In the nominative plural, all nouns take 'die' -> Die Kinder.",
      },
      {
        id: "l1-t5",
        kind: "choice",
        promptDe: "___ Lehrer erklärt die neue Übung.",
        promptHint: "Nouns ending in -er for people are usually masculine.",
        options: ["Der", "Die", "Das", "Dem"],
        correctAnswer: "Der",
        explanation: "Der Lehrer is masculine singular -> Der.",
      },
      {
        id: "l1-t6",
        kind: "choice",
        promptDe: "___ Sonne scheint hell über dem Meer.",
        promptHint: "Sonne ends in -e and is feminine (f.).",
        options: ["Der", "Die", "Das", "Den"],
        correctAnswer: "Die",
        explanation: "Die Sonne is feminine singular -> Die.",
      },
      {
        id: "l1-t7",
        kind: "choice",
        promptDe: "___ Haus hat ein rotes Dach und einen Garten.",
        promptHint: "Haus is neuter (n.).",
        options: ["Der", "Die", "Das", "Dem"],
        correctAnswer: "Das",
        explanation: "Das Haus is neuter singular -> Das.",
      },
      {
        id: "l1-t8",
        kind: "choice",
        promptDe: "___ Mädchen liest ein spannendes Heft.",
        promptHint: "All nouns ending in -chen are neuter!",
        options: ["Der", "Die", "Das", "Den"],
        correctAnswer: "Das",
        explanation: "Even though it refers to a girl, -chen makes 'Mädchen' neuter -> Das Mädchen.",
      },
      {
        id: "l1-t9",
        kind: "choice",
        promptDe: "___ Bäume im Park sind im Frühling grün.",
        promptHint: "Bäume is plural (der Baum -> die Bäume).",
        options: ["Der", "Die", "Das", "Dem"],
        correctAnswer: "Die",
        explanation: "All plural nouns take 'die' in the nominative -> Die Bäume.",
      },
      {
        id: "l1-t10",
        kind: "word_order",
        promptDe: "Ordne den Satz mit richtigem Artikel:",
        promptHint: "Artikel + Nomen + Verb + Ort.",
        tiles: ["liegt", "Das", "Handy", "dem", "Tisch.", "auf"],
        correctOrder: ["Das", "Handy", "liegt", "auf", "dem", "Tisch."],
        explanation: "Das Handy (subject) + liegt (verb) + auf dem Tisch.",
      },
    ],
  },
  {
    id: "lvl-2-verben",
    level: 2,
    title: "Verb-Bäckerei",
    placeName: "Windmill Bakery",
    topicDe: "Verben im Präsens",
    topicEn: "Present Tense Verb Conjugation",
    accentColor: "#d96b43",
    x: -30.0,
    z: -6.5,
    passingScore: 7,
    tasks: [
      {
        id: "l2-t1",
        kind: "choice",
        promptDe: "Du ___ heute Morgen frische Brötchen.",
        promptHint: "Infinitiv: kaufen (2. Person Singular)",
        options: ["kaufe", "kaufst", "kauft", "kaufen"],
        correctAnswer: "kaufst",
        explanation: "With 'du', regular verbs take the ending -st -> du kaufst.",
      },
      {
        id: "l2-t2",
        kind: "choice",
        promptDe: "Lukas ___ ein großes Stück Apfelkuchen.",
        promptHint: "Infinitiv: essen (Vokalwechsel e -> i)",
        options: ["esst", "essen", "isst", "esse"],
        correctAnswer: "isst",
        explanation: "'essen' changes its stem vowel e -> i for er/sie/es -> Lukas isst.",
      },
      {
        id: "l2-t3",
        kind: "choice",
        promptDe: "Wir ___ nach der Schule eine Tasse Tee.",
        promptHint: "Infinitiv: trinken (1. Person Plural)",
        options: ["trinkst", "trinkt", "trinke", "trinken"],
        correctAnswer: "trinken",
        explanation: "For 'wir' and 'sie/Sie', the verb keeps the -en infinitive form -> wir trinken.",
      },
      {
        id: "l2-t4",
        kind: "choice",
        promptDe: "Ihr ___ schon richtig gut Deutsch!",
        promptHint: "Infinitiv: sprechen (2. Person Plural)",
        options: ["spricht", "sprecht", "sprechen", "sprichst"],
        correctAnswer: "sprecht",
        explanation: "Watch out: 'ihr' does NOT take a stem vowel change -> ihr sprecht.",
      },
      {
        id: "l2-t5",
        kind: "choice",
        promptDe: "Ich ___ am Wochenende gern mit Freunden.",
        promptHint: "Infinitiv: spielen (1. Person Singular)",
        options: ["spiele", "spielst", "spielt", "spielen"],
        correctAnswer: "spiele",
        explanation: "With 'ich', regular verbs end in -e -> ich spiele.",
      },
      {
        id: "l2-t6",
        kind: "choice",
        promptDe: "Maya ___ mit dem Fahrrad zur Bäckerei.",
        promptHint: "Infinitiv: fahren (Umlaut a -> ä)",
        options: ["fahrt", "fahre", "fährt", "fährst"],
        correctAnswer: "fährt",
        explanation: "'fahren' takes an umlaut (a -> ä) in 3rd person singular -> Maya fährt.",
      },
      {
        id: "l2-t7",
        kind: "choice",
        promptDe: "Wann ___ du normalerweise dein Zimmer auf?",
        promptHint: "Infinitiv: aufräumen (2. Person Singular, trennbar)",
        options: ["räumst", "räume", "räumt", "räumen"],
        correctAnswer: "räumst",
        explanation: "Question with 'du': verb takes -st while prefix 'auf' goes to the end -> räumst ... auf.",
      },
      {
        id: "l2-t8",
        kind: "choice",
        promptDe: "Meine Eltern ___ jeden Morgen Kaffee.",
        promptHint: "Subjekt: meine Eltern (3. Person Plural)",
        options: ["kocht", "koche", "kochst", "kochen"],
        correctAnswer: "kochen",
        explanation: "Plural subjects ('meine Eltern' = sie Pl.) take -en -> kochen.",
      },
      {
        id: "l2-t9",
        kind: "choice",
        promptDe: "Tom ___ am liebsten spannende Comics.",
        promptHint: "Infinitiv: lesen (Vokalwechsel e -> ie)",
        options: ["lest", "liest", "lese", "lesen"],
        correctAnswer: "liest",
        explanation: "'lesen' changes e -> ie in 3rd person singular -> Tom liest.",
      },
      {
        id: "l2-t10",
        kind: "word_order",
        promptDe: "Ordne den Aussagesatz im Präsens:",
        promptHint: "Subjekt + Verb (Pos. 2) + Zeit + Objekt.",
        tiles: ["backt", "Morgen", "Die", "Bäckerin", "jeden", "Brot."],
        correctOrder: ["Die", "Bäckerin", "backt", "jeden", "Morgen", "Brot."],
        explanation: "'Die Bäckerin' + 'backt' (verb in position 2) + 'jeden Morgen Brot.'",
      },
    ],
  },
  {
    id: "lvl-3-akkusativ",
    level: 3,
    title: "Fälle-Bibliothek",
    placeName: "Matcha Bookshop",
    topicDe: "Nominativ & Akkusativ",
    topicEn: "Direct Object Case (Akkusativ)",
    accentColor: "#2589a8",
    x: 27.5,
    z: 14.5,
    passingScore: 7,
    tasks: [
      {
        id: "l3-t1",
        kind: "choice",
        promptDe: "Ich lese heute ___ spannenden Roman.",
        promptHint: "der Roman -> Akkusativ maskulin (unbestimmt)",
        options: ["ein", "eine", "einen", "einem"],
        correctAnswer: "einen",
        explanation: "Masculine nouns change to 'den / einen / keinen' in the accusative -> einen Roman.",
      },
      {
        id: "l3-t2",
        kind: "choice",
        promptDe: "Anna sucht ___ blauen Kugelschreiber.",
        promptHint: "der Kugelschreiber -> Akkusativ maskulin (bestimmt)",
        options: ["der", "den", "dem", "das"],
        correctAnswer: "den",
        explanation: "Direct object after 'suchen' requires accusative: der -> den.",
      },
      {
        id: "l3-t3",
        kind: "choice",
        promptDe: "Leider habe ich heute ___ Zeit für das Spiel.",
        promptHint: "die Zeit -> Akkusativ feminin",
        options: ["kein", "keinen", "keine", "keiner"],
        correctAnswer: "keine",
        explanation: "Feminine nouns stay 'die / eine / keine' in the accusative -> keine Zeit.",
      },
      {
        id: "l3-t4",
        kind: "word_order",
        promptDe: "Bilde den Satz im Akkusativ:",
        promptHint: "Subjekt + Verb + Akkusativobjekt",
        tiles: ["kauft", "Mein", "einen", "Bruder", "neuen", "Rucksack."],
        correctOrder: ["Mein", "Bruder", "kauft", "einen", "neuen", "Rucksack."],
        explanation: "Subject 'Mein Bruder' + verb in position 2 'kauft' + accusative 'einen neuen Rucksack.'",
      },
      {
        id: "l3-t5",
        kind: "choice",
        promptDe: "Wir brauchen für die Party ___ großen Tisch.",
        promptHint: "der Tisch + brauchen (immer Akkusativ)",
        options: ["ein", "eine", "einen", "einem"],
        correctAnswer: "einen",
        explanation: "'brauchen' takes a direct accusative object: der Tisch -> einen großen Tisch.",
      },
      {
        id: "l3-t6",
        kind: "choice",
        promptDe: "Jonas findet ___ Wörterbuch im Regal nicht.",
        promptHint: "das Wörterbuch (neutrum im Akkusativ)",
        options: ["der", "den", "das", "dem"],
        correctAnswer: "das",
        explanation: "Neuter nouns stay 'das' in the accusative -> das Wörterbuch.",
      },
      {
        id: "l3-t7",
        kind: "choice",
        promptDe: "Hast du ___ Bleistift für mich?",
        promptHint: "der Bleistift -> Akkusativ maskulin",
        options: ["ein", "einen", "einem", "eine"],
        correctAnswer: "einen",
        explanation: "'haben' requires the accusative case: der Bleistift -> einen Bleistift.",
      },
      {
        id: "l3-t8",
        kind: "choice",
        promptDe: "Sie besuchen am Samstag ___ alte Bibliothek.",
        promptHint: "die Bibliothek -> Akkusativ feminin",
        options: ["der", "die", "den", "das"],
        correctAnswer: "die",
        explanation: "Feminine articles stay 'die' in the accusative -> die alte Bibliothek.",
      },
      {
        id: "l3-t9",
        kind: "choice",
        promptDe: "Im Museum gibt es ___ Roboter aus Holz.",
        promptHint: "'es gibt' verlangt immer den Akkusativ (der Roboter).",
        options: ["ein", "einen", "einem", "einer"],
        correctAnswer: "einen",
        explanation: "'es gibt' always triggers the accusative -> einen Roboter.",
      },
      {
        id: "l3-t10",
        kind: "word_order",
        promptDe: "Bilde eine Frage im Akkusativ:",
        promptHint: "Verb auf Position 1 + Subjekt + Akkusativobjekt?",
        tiles: ["den", "Siehst", "grünen", "du", "Ball?"],
        correctOrder: ["Siehst", "du", "den", "grünen", "Ball?"],
        explanation: "Yes/no question: Verb first ('Siehst') + 'du' + accusative ('den grünen Ball?').",
      },
    ],
  },
  {
    id: "lvl-4-dativ",
    level: 4,
    title: "Dativ-Garten",
    placeName: "Botanical Gazebo",
    topicDe: "Dativ & Präpositionen",
    topicEn: "Dative Case (mit, zu, helfen, gehören)",
    accentColor: "#7c5cdb",
    x: 38.5,
    z: 21.5,
    passingScore: 7,
    tasks: [
      {
        id: "l4-t1",
        kind: "choice",
        promptDe: "Wir fahren jeden Tag mit ___ Bus zur Schule.",
        promptHint: "der Bus + Präposition 'mit' (immer Dativ)",
        options: ["der", "den", "dem", "das"],
        correctAnswer: "dem",
        explanation: "'mit' always requires the dative case: der Bus -> mit dem Bus.",
      },
      {
        id: "l4-t2",
        kind: "choice",
        promptDe: "Das rote Fahrrad gehört ___ kleinen Schwester.",
        promptHint: "meine Schwester + Verb 'gehören' (Dativ)",
        options: ["meine", "meiner", "meinen", "meinem"],
        correctAnswer: "meiner",
        explanation: "Feminine dative changes 'meine' to 'meiner' -> gehört meiner kleinen Schwester.",
      },
      {
        id: "l4-t3",
        kind: "choice",
        promptDe: "Tim hilft ___ Kindern beim Pflanzen der Blumen.",
        promptHint: "die Kinder (Plural) + Verb 'helfen' (Dativ)",
        options: ["die", "der", "dem", "den"],
        correctAnswer: "den",
        explanation: "In dative plural, the article becomes 'den' and nouns add -n -> den Kindern.",
      },
      {
        id: "l4-t4",
        kind: "choice",
        promptDe: "Am Nachmittag gehe ich zu ___ Bibliothek.",
        promptHint: "die Bibliothek + Präposition 'zu' (Dativ)",
        options: ["der", "die", "dem", "den"],
        correctAnswer: "der",
        explanation: "'zu' always takes the dative case: die Bibliothek -> zu der (zur) Bibliothek.",
      },
      {
        id: "l4-t5",
        kind: "choice",
        promptDe: "Nach ___ Unterricht treffen wir uns im Garten.",
        promptHint: "der Unterricht + Präposition 'nach' (Dativ)",
        options: ["der", "den", "dem", "des"],
        correctAnswer: "dem",
        explanation: "'nach' is a dative preposition: der Unterricht -> nach dem Unterricht.",
      },
      {
        id: "l4-t6",
        kind: "choice",
        promptDe: "Die Jacke passt ___ Freund leider nicht.",
        promptHint: "mein Freund + Verb 'passen' (Dativ maskulin)",
        options: ["meinen", "mein", "meiner", "meinem"],
        correctAnswer: "meinem",
        explanation: "With 'passen', masculine dative uses -em -> meinem Freund.",
      },
      {
        id: "l4-t7",
        kind: "choice",
        promptDe: "Seit ___ Jahr wohnt Lea auf GeminIsland.",
        promptHint: "das Jahr + Präposition 'seit' (Dativ neutrum)",
        options: ["ein", "eine", "einem", "einen"],
        correctAnswer: "einem",
        explanation: "'seit' requires the dative case: das Jahr -> seit einem Jahr.",
      },
      {
        id: "l4-t8",
        kind: "choice",
        promptDe: "Die Blumen gefallen ___ Großmutter sehr gut.",
        promptHint: "die Großmutter + Verb 'gefallen' (Dativ)",
        options: ["der", "die", "dem", "den"],
        correctAnswer: "der",
        explanation: "'gefallen' takes a dative object: die Großmutter -> der Großmutter.",
      },
      {
        id: "l4-t9",
        kind: "choice",
        promptDe: "Bei ___ Wetter spielen wir lieber draußen.",
        promptHint: "das Wetter + Präposition 'bei' (Dativ)",
        options: ["dieses", "diesen", "dieser", "diesem"],
        correctAnswer: "diesem",
        explanation: "'bei' always takes dative: das Wetter -> bei diesem Wetter.",
      },
      {
        id: "l4-t10",
        kind: "word_order",
        promptDe: "Bilde den Dativsatz mit 'danken':",
        promptHint: "Subjekt + dankt + Dativobjekt + Art.",
        tiles: ["dem", "Der", "Trainer", "Sportler", "dankt", "freundlich."],
        correctOrder: ["Der", "Sportler", "dankt", "dem", "Trainer", "freundlich."],
        explanation: "'danken' requires a dative object -> Der Sportler dankt dem Trainer freundlich.",
      },
    ],
  },
  {
    id: "lvl-5-perfekt",
    level: 5,
    title: "Perfekt-Hügel",
    placeName: "Lighthouse Observatory",
    topicDe: "Perfekt mit haben & sein",
    topicEn: "Conversational Past Tense (Perfekt)",
    accentColor: "#2b63c9",
    x: -14.5,
    z: 36.5,
    passingScore: 7,
    tasks: [
      {
        id: "l5-t1",
        kind: "choice",
        promptDe: "Gestern ___ wir lange am Strand gespielt.",
        promptHint: "Hilfsverb für 'spielen' (Aktivität ohne Ortswechsel)",
        options: ["sind", "haben", "seid", "hat"],
        correctAnswer: "haben",
        explanation: "With 'wir' and activities like 'spielen', use 'haben' -> wir haben gespielt.",
      },
      {
        id: "l5-t2",
        kind: "choice",
        promptDe: "Am Sonntag ___ Sofia sehr früh nach Hause gegangen.",
        promptHint: "'gehen' drückt eine Bewegung aus -> Hilfsverb 'sein'",
        options: ["hat", "ist", "hatte", "wird"],
        correctAnswer: "ist",
        explanation: "Verbs of movement take 'sein' in the Perfekt -> Sofia ist gegangen.",
      },
      {
        id: "l5-t3",
        kind: "choice",
        promptDe: "Hast du die wichtige E-Mail schon ___?",
        promptHint: "Partizip II von 'schreiben'",
        options: ["geschreibt", "schrieben", "geschrieben", "schreibst"],
        correctAnswer: "geschrieben",
        explanation: "'schreiben' is irregular -> Partizip II is 'geschrieben'.",
      },
      {
        id: "l5-t4",
        kind: "choice",
        promptDe: "Mein Onkel hat heute eine leckere Suppe ___.",
        promptHint: "Partizip II von 'kochen' (regelmäßig)",
        options: ["gekocht", "gekochen", "kocht", "gekochte"],
        correctAnswer: "gekocht",
        explanation: "Regular verbs form Partizip II with ge- + stem + -t -> gekocht.",
      },
      {
        id: "l5-t5",
        kind: "choice",
        promptDe: "Im Sommer ___ unsere Klasse in die Berge gefahren.",
        promptHint: "Ortswechsel mit 'fahren' -> Hilfsverb 'sein' (3. Person Sg.)",
        options: ["hat", "ist", "sind", "haben"],
        correctAnswer: "ist",
        explanation: "'unsere Klasse' is singular and 'fahren' shows movement -> ist gefahren.",
      },
      {
        id: "l5-t6",
        kind: "choice",
        promptDe: "Max hat seinen Schlüssel leider im Bus ___.",
        promptHint: "Partizip II von 'vergessen' (untrennbares Präfix ver-)",
        options: ["gevergessen", "vergessen", "vergesst", "vergaß"],
        correctAnswer: "vergessen",
        explanation: "Verbs with inseparable prefixes like ver- never add ge- -> vergessen.",
      },
      {
        id: "l5-t7",
        kind: "choice",
        promptDe: "Wann ___ ihr gestern Abend eingeschlafen?",
        promptHint: "'einschlafen' zeigt einen Zustandswechsel -> 'sein' (ihr)",
        options: ["habt", "seid", "sind", "hat"],
        correctAnswer: "seid",
        explanation: "Changes of state ('einschlafen') use 'sein': ihr seid eingeschlafen.",
      },
      {
        id: "l5-t8",
        kind: "choice",
        promptDe: "Wir haben am Samstag die ganze Insel ___.",
        promptHint: "Partizip II von 'fotografieren' (-ieren)",
        options: ["gefotografiert", "fotografiert", "fotografieren", "gefotografieren"],
        correctAnswer: "fotografiert",
        explanation: "Verbs ending in -ieren take NO ge- prefix -> fotografiert.",
      },
      {
        id: "l5-t9",
        kind: "choice",
        promptDe: "Der kleine Frosch ___ hoch auf den Stein gesprungen.",
        promptHint: "'springen' ist eine Bewegung -> Hilfsverb 'sein'",
        options: ["hat", "ist", "sind", "haben"],
        correctAnswer: "ist",
        explanation: "'springen' expresses movement from one place to another -> ist gesprungen.",
      },
      {
        id: "l5-t10",
        kind: "word_order",
        promptDe: "Ordne den Perfektsatz (Satzklammer!):",
        promptHint: "Subjekt + Hilfsverb (Pos. 2) + ... + Partizip II (Ende).",
        tiles: ["ein", "gesungen.", "haben", "Wir", "Lied", "zusammen"],
        correctOrder: ["Wir", "haben", "zusammen", "ein", "Lied", "gesungen."],
        explanation: "In Perfekt, the auxiliary verb sits in position 2 ('haben') and Partizip II goes at the very end ('gesungen.').",
      },
    ],
  },
  {
    id: "lvl-6-nebensaetze",
    level: 6,
    title: "Satzbau-Rampe",
    placeName: "Skyline Launchpad",
    topicDe: "Nebensätze mit weil, dass & wenn",
    topicEn: "Subordinate Clauses (Verb-End Rule)",
    accentColor: "#d6456b",
    x: 4.5,
    z: 44.0,
    passingScore: 7,
    tasks: [
      {
        id: "l6-t1",
        kind: "choice",
        promptDe: "Ich lerne fleißig Deutsch, ___ ich nach Wien reisen möchte.",
        promptHint: "Grund angeben -> kausale Konjunktion",
        options: ["weil", "und", "aber", "oder"],
        correctAnswer: "weil",
        explanation: "'weil' gives a reason and pushes the conjugated verb to the end -> weil ich ... möchte.",
      },
      {
        id: "l6-t2",
        kind: "choice",
        promptDe: "Meine Lehrerin sagt, dass wir heute das Finale ___.",
        promptHint: "Im 'dass'-Satz steht das konjugierte Verb ganz am Ende.",
        options: ["schaffen", "schafft", "schaffe", "schaffst"],
        correctAnswer: "schaffen",
        explanation: "'wir' requires -en -> dass wir heute das Finale schaffen.",
      },
      {
        id: "l6-t3",
        kind: "choice",
        promptDe: "___ die Sonne scheint, springen alle Kinder in den Pool.",
        promptHint: "Bedingung / Zeit -> 'whenever / if'",
        options: ["Wenn", "Weil", "Dass", "Denn"],
        correctAnswer: "Wenn",
        explanation: "'Wenn' introduces a condition ('when / whenever').",
      },
      {
        id: "l6-t4",
        kind: "choice",
        promptDe: "Leo weiß, ___ das Museum am Montag geschlossen ist.",
        promptHint: "Indirekte Aussage nach 'wissen'",
        options: ["wenn", "dass", "weil", "obwohl"],
        correctAnswer: "dass",
        explanation: "'dass' (that) introduces a statement clause -> Leo weiß, dass ...",
      },
      {
        id: "l6-t5",
        kind: "choice",
        promptDe: "Wir bleiben zu Hause, ___ es draußen stark regnet.",
        promptHint: "Grund mit Verb am Satzende",
        options: ["denn", "weil", "aber", "sondern"],
        correctAnswer: "weil",
        explanation: "Because 'regnet' is at the end of the clause, use subordinating conjunction 'weil' (not 'denn').",
      },
      {
        id: "l6-t6",
        kind: "choice",
        promptDe: "___ du willst, können wir nach dem Training ein Eis essen.",
        promptHint: "Bedingung mit Verb am Ende des Nebensatzes",
        options: ["Dass", "Wenn", "Weil", "Denn"],
        correctAnswer: "Wenn",
        explanation: "'Wenn du willst' means 'If you want'. Notice 'willst' moves to the end!",
      },
      {
        id: "l6-t7",
        kind: "choice",
        promptDe: "Ich bin sicher, dass Mia den ersten Preis ___.",
        promptHint: "Verbform für 'Mia' (3. Person Sg.) am Ende des Nebensatzes",
        options: ["gewinnen", "gewinnst", "gewinnt", "gewinne"],
        correctAnswer: "gewinnt",
        explanation: "3rd person singular 'Mia' takes -t at the end of the dass-clause -> gewinnt.",
      },
      {
        id: "l6-t8",
        kind: "choice",
        promptDe: "Tom trägt eine Jacke, obwohl die Sonne heute ___.",
        promptHint: "Gegensatz + Verb am Ende ('scheinen')",
        options: ["scheint", "scheinen", "scheinst", "scheine"],
        correctAnswer: "scheint",
        explanation: "'die Sonne' is 3rd person singular -> obwohl die Sonne heute scheint.",
      },
      {
        id: "l6-t9",
        kind: "word_order",
        promptDe: "Ordne den Nebensatz mit 'weil' (Verb ans Ende!):",
        promptHint: "weil + Subjekt + ... + Verb am Ende.",
        tiles: ["ich", "weil", "morgen", "frei", "habe."],
        correctOrder: ["weil", "ich", "morgen", "frei", "habe."],
        explanation: "After 'weil', the conjugated verb ('habe.') must jump to the very end!",
      },
      {
        id: "l6-t10",
        kind: "word_order",
        promptDe: "Ordne den Nebensatz mit 'dass':",
        promptHint: "dass + Subjekt + Objekt/Adjektiv + konjugiertes Verb.",
        tiles: ["Team", "dass", "heute", "unser", "stark", "spielt."],
        correctOrder: ["dass", "unser", "Team", "heute", "stark", "spielt."],
        explanation: "After 'dass', the conjugated verb ('spielt.') moves to the end of the clause.",
      },
    ],
  },
];

export const VOCAB_ORBS_BY_LEVEL: Record<number, VocabOrbSpec[]> = {
  1: [
    {
      id: "vo-l1-1",
      termDe: "das Mädchen (-chen)",
      meaningEn: "the girl (always neuter!)",
      tipDe: "Merkregel: Nomen auf -chen oder -lein sind IMMER neutral (das).",
      tipEn: "Rule: Nouns ending in -chen or -lein always take 'das'.",
    },
    {
      id: "vo-l1-2",
      termDe: "der Lehrer / die Sonne",
      meaningEn: "the teacher / the sun",
      tipDe: "Tipp: Personen auf -er sind meist maskulin (der), Wörter auf -e oft feminin (die).",
      tipEn: "Tip: People in -er are usually masculine (der); words in -e often take 'die'.",
    },
    {
      id: "vo-l1-3",
      termDe: "die Kinder / die Bäume",
      meaningEn: "the children / the trees",
      tipDe: "Merkregel: Im Plural haben alle Nomen im Nominativ den Artikel ‚die‘.",
      tipEn: "Rule: All plural nouns take 'die' in the nominative case.",
    },
  ],
  2: [
    {
      id: "vo-l2-1",
      termDe: "essen → er isst",
      meaningEn: "to eat → he eats",
      tipDe: "Vokalwechsel: Bei du und er/sie/es wird kurzes e oft zu i (du isst, er isst).",
      tipEn: "Vowel shift: Short e → i for du and er/sie/es (du isst, er isst).",
    },
    {
      id: "vo-l2-2",
      termDe: "fahren → sie fährt",
      meaningEn: "to drive → she drives",
      tipDe: "Umlaut-Check: ‚fahren‘ bekommt bei du und er/sie/es ein ä, aber bei ‚ihr fahrt‘ nicht!",
      tipEn: "Umlaut check: 'fahren' takes ä for du and er/sie/es, never for 'ihr'.",
    },
    {
      id: "vo-l2-3",
      termDe: "aufräumen → räumst auf",
      meaningEn: "to tidy up → you tidy up",
      tipDe: "Trennbares Verb: Das Präfix ‚auf‘ wandert im Aussagesatz ganz ans Ende.",
      tipEn: "Separable verb: The prefix 'auf' jumps to the end of the main clause.",
    },
  ],
  3: [
    {
      id: "vo-l3-1",
      termDe: "der → den / einen",
      meaningEn: "Direct object masculine shift",
      tipDe: "Akkusativ-Signal: Nur maskulin ändert sich (der → den, ein → einen, kein → keinen)!",
      tipEn: "Accusative signal: Only masculine changes (der → den, ein → einen)!",
    },
    {
      id: "vo-l3-2",
      termDe: "es gibt + Akkusativ",
      meaningEn: "there is / there are + Akkusativ",
      tipDe: "Merkregel: Nach ‚es gibt‘, ‚haben‘, ‚brauchen‘ und ‚suchen‘ steht fast immer der Akkusativ.",
      tipEn: "Rule: After 'es gibt', 'haben', 'brauchen', and 'suchen', use the accusative.",
    },
    {
      id: "vo-l3-3",
      termDe: "das Wörterbuch",
      meaningEn: "the dictionary (stays 'das')",
      tipDe: "Tipp: ‚die‘ und ‚das‘ bleiben im Akkusativ genau gleich!",
      tipEn: "Tip: Feminine 'die' and neuter 'das' stay identical in the accusative!",
    },
  ],
  4: [
    {
      id: "vo-l4-1",
      termDe: "mit, nach, seit, zu, bei",
      meaningEn: "Core Dative Prepositions",
      tipDe: "Dativ-Eselsbrücke: mit, nach, seit, von, zu, aus, bei verlangen IMMER den Dativ!",
      tipEn: "Memory tip: mit, nach, seit, von, zu, aus, bei ALWAYS trigger the dative!",
    },
    {
      id: "vo-l4-2",
      termDe: "helfen · danken · gefallen",
      meaningEn: "Dative Verbs",
      tipDe: "Dativ-Verben: helfen, gehören, danken, passen und gefallen stehen mit dem Dativ.",
      tipEn: "Dative verbs: helfen, gehören, danken, passen, and gefallen take a dative object.",
    },
    {
      id: "vo-l4-3",
      termDe: "den Kindern (-n im Plural)",
      meaningEn: "the children (dative plural +n)",
      tipDe: "Dativ-Plural: Artikel ‚den‘ + meist ein ‚-n‘ ans Nomen hängen (den Kindern).",
      tipEn: "Dative plural uses 'den' and adds -n to most nouns (den Kindern).",
    },
  ],
  5: [
    {
      id: "vo-l5-1",
      termDe: "sein: gehen, fahren, springen",
      meaningEn: "Movement verbs take 'sein'",
      tipDe: "Perfekt mit ‚sein‘: Bewegung von A nach B oder Zustandswechsel (einschlafen)!",
      tipEn: "Perfekt with 'sein': Movement A→B or state changes (einschlafen)!",
    },
    {
      id: "vo-l5-2",
      termDe: "vergessen · fotografiert",
      meaningEn: "No 'ge-' with ver- or -ieren",
      tipDe: "Kein ge-: Verben mit ver-/be-/er- und Verben auf -ieren bekommen KEIN ‚ge-‘!",
      tipEn: "No ge-: Verbs with ver-/be-/er- or ending in -ieren never take 'ge-'!",
    },
    {
      id: "vo-l5-3",
      termDe: "Satzklammer im Perfekt",
      meaningEn: "Auxiliary Pos. 2 · Partizip II End",
      tipDe: "Satzbau: Hilfsverb (haben/sein) auf Position 2, Partizip II ganz ans Satzende!",
      tipEn: "Word order: Auxiliary verb at position 2, Partizip II at the very end!",
    },
  ],
  6: [
    {
      id: "vo-l6-1",
      termDe: "weil / dass / wenn → Verb Ende",
      meaningEn: "Subordinating conjunctions kick verb to end",
      tipDe: "Nebensatz-Regel: Nach ‚weil‘, ‚dass‘, ‚wenn‘, ‚obwohl‘ steht das konjugierte Verb am Ende!",
      tipEn: "Subordinate rule: 'weil', 'dass', 'wenn', 'obwohl' push the conjugated verb to the end!",
    },
    {
      id: "vo-l6-2",
      termDe: "weil vs. denn",
      meaningEn: "Verb at end (weil) vs. Pos. 2 (denn)",
      tipDe: "Vergleich: ‚denn‘ lässt das Verb auf Position 2; ‚weil‘ schickt das Verb ans Satzende.",
      tipEn: "'denn' keeps verb at pos. 2; 'weil' kicks the conjugated verb to the end.",
    },
    {
      id: "vo-l6-3",
      termDe: "obwohl (Konzessiv)",
      meaningEn: "although (contrast clause)",
      tipDe: "‚obwohl‘ drückt einen Gegensatz aus und leitet ebenfalls einen Verb-Ende-Nebensatz ein.",
      tipEn: "'obwohl' expresses contrast and also pushes the verb to the end.",
    },
  ],
};

const TASK_DE_META: Record<string, { hintDe: string; explanationDe: string }> = {
  "l1-t1": { hintDe: "‚Hund‘ ist maskulin (m.).", explanationDe: "‚Der Hund‘ ist maskulin Singular im Nominativ → Der." },
  "l1-t2": { hintDe: "‚Katze‘ ist feminin (f.).", explanationDe: "‚Die Katze‘ ist feminin Singular im Nominativ → Die." },
  "l1-t3": { hintDe: "‚Buch‘ ist neutral (n.).", explanationDe: "‚Das Buch‘ ist neutral Singular → Das." },
  "l1-t4": { hintDe: "‚Kinder‘ steht im Plural (Pl.).", explanationDe: "Im Nominativ Plural haben alle Nomen den Artikel ‚die‘ → Die Kinder." },
  "l1-t5": { hintDe: "Personen auf -er sind meistens maskulin.", explanationDe: "‚Der Lehrer‘ ist maskulin Singular → Der." },
  "l1-t6": { hintDe: "‚Sonne‘ endet auf -e und ist feminin (f.).", explanationDe: "‚Die Sonne‘ ist feminin Singular → Die." },
  "l1-t7": { hintDe: "‚Haus‘ ist neutral (n.).", explanationDe: "‚Das Haus‘ ist neutral Singular → Das." },
  "l1-t8": { hintDe: "Alle Nomen auf -chen sind neutral!", explanationDe: "Wegen der Endung ‚-chen‘ ist ‚Mädchen‘ immer neutral → Das Mädchen." },
  "l1-t9": { hintDe: "‚Bäume‘ ist Plural (der Baum → die Bäume).", explanationDe: "Alle Plural-Nomen stehen im Nominativ mit ‚die‘ → Die Bäume." },
  "l1-t10": { hintDe: "Artikel + Nomen + Verb + Ort.", explanationDe: "Das Handy (Subjekt) + liegt (Verb auf Pos. 2) + auf dem Tisch." },

  "l2-t1": { hintDe: "Infinitiv: kaufen (2. Person Singular ‚du‘).", explanationDe: "Bei ‚du‘ enden regelmäßige Verben auf -st → du kaufst." },
  "l2-t2": { hintDe: "Infinitiv: essen (Vokalwechsel e → i bei er/sie/es).", explanationDe: "‚essen‘ wechselt den Stammvokal von e auf i → Lukas isst." },
  "l2-t3": { hintDe: "Infinitiv: trinken (1. Person Plural ‚wir‘).", explanationDe: "Bei ‚wir‘ und ‚sie/Sie‘ behält das Verb die Endung -en → wir trinken." },
  "l2-t4": { hintDe: "Infinitiv: sprechen (2. Person Plural ‚ihr‘).", explanationDe: "Achtung: ‚ihr‘ hat KEINEN Vokalwechsel → ihr sprecht." },
  "l2-t5": { hintDe: "Infinitiv: spielen (1. Person Singular ‚ich‘).", explanationDe: "Bei ‚ich‘ enden regelmäßige Verben auf -e → ich spiele." },
  "l2-t6": { hintDe: "Infinitiv: fahren (Umlaut a → ä bei er/sie/es).", explanationDe: "‚fahren‘ bekommt in der 3. Person Singular einen Umlaut → Maya fährt." },
  "l2-t7": { hintDe: "Infinitiv: aufräumen (2. Person Singular, trennbar).", explanationDe: "Frage mit ‚du‘: Verb erhält -st, Vorsilbe ‚auf‘ steht am Ende → räumst ... auf." },
  "l2-t8": { hintDe: "Subjekt: meine Eltern (3. Person Plural).", explanationDe: "Plural-Subjekte (‚meine Eltern‘ = sie Pl.) nehmen die Endung -en → kochen." },
  "l2-t9": { hintDe: "Infinitiv: lesen (Vokalwechsel e → ie bei er/sie/es).", explanationDe: "‚lesen‘ wechselt e → ie in der 3. Person Singular → Tom liest." },
  "l2-t10": { hintDe: "Subjekt + Verb (Pos. 2) + Zeit + Objekt.", explanationDe: "‚Die Bäckerin‘ + ‚backt‘ (Verb auf Position 2) + ‚jeden Morgen Brot.‘" },

  "l3-t1": { hintDe: "der Roman → Akkusativ maskulin (unbestimmt).", explanationDe: "Maskuline Nomen wechseln im Akkusativ zu ‚den / einen / keinen‘ → einen Roman." },
  "l3-t2": { hintDe: "der Kugelschreiber → Akkusativ maskulin (bestimmt).", explanationDe: "Nach ‚suchen‘ steht das direkte Objekt im Akkusativ: der → den." },
  "l3-t3": { hintDe: "die Zeit → Akkusativ feminin.", explanationDe: "Feminine Nomen bleiben im Akkusativ ‚die / eine / keine‘ → keine Zeit." },
  "l3-t4": { hintDe: "Subjekt + Verb + Akkusativobjekt.", explanationDe: "Subjekt ‚Mein Bruder‘ + Verb auf Pos. 2 ‚kauft‘ + Akkusativ ‚einen neuen Rucksack.‘" },
  "l3-t5": { hintDe: "der Tisch + ‚brauchen‘ (verlangt immer Akkusativ).", explanationDe: "‚brauchen‘ verlangt ein Akkusativobjekt: der Tisch → einen großen Tisch." },
  "l3-t6": { hintDe: "das Wörterbuch (neutral im Akkusativ).", explanationDe: "Neutrale Nomen bleiben im Akkusativ ‚das‘ → das Wörterbuch." },
  "l3-t7": { hintDe: "der Bleistift → Akkusativ maskulin.", explanationDe: "Nach ‚haben‘ steht immer der Akkusativ: der Bleistift → einen Bleistift." },
  "l3-t8": { hintDe: "die Bibliothek → Akkusativ feminin.", explanationDe: "Feminine Artikel bleiben im Akkusativ ‚die‘ → die alte Bibliothek." },
  "l3-t9": { hintDe: "‚es gibt‘ verlangt immer den Akkusativ (der Roboter).", explanationDe: "Nach ‚es gibt‘ steht immer der Akkusativ → einen Roboter." },
  "l3-t10": { hintDe: "Verb auf Position 1 + Subjekt + Akkusativobjekt?", explanationDe: "Ja/Nein-Frage: Verb zuerst (‚Siehst‘) + ‚du‘ + Akkusativ (‚den grünen Ball?‘)." },

  "l4-t1": { hintDe: "der Bus + Präposition ‚mit‘ (immer Dativ).", explanationDe: "Nach ‚mit‘ steht immer der Dativ: der Bus → mit dem Bus." },
  "l4-t2": { hintDe: "meine Schwester + Verb ‚gehören‘ (Dativ).", explanationDe: "Im femininen Dativ wird aus ‚meine‘ → ‚meiner‘ (meiner kleinen Schwester)." },
  "l4-t3": { hintDe: "die Kinder (Plural) + Verb ‚helfen‘ (Dativ).", explanationDe: "Im Dativ Plural lautet der Artikel ‚den‘ und das Nomen erhält ein -n → den Kindern." },
  "l4-t4": { hintDe: "die Bibliothek + Präposition ‚zu‘ (Dativ).", explanationDe: "‚zu‘ verlangt immer den Dativ: die Bibliothek → zu der (zur) Bibliothek." },
  "l4-t5": { hintDe: "der Unterricht + Präposition ‚nach‘ (Dativ).", explanationDe: "‚nach‘ ist eine Dativ-Präposition: der Unterricht → nach dem Unterricht." },
  "l4-t6": { hintDe: "mein Freund + Verb ‚passen‘ (Dativ maskulin).", explanationDe: "Nach ‚passen‘ steht maskulin Dativ mit -em → meinem Freund." },
  "l4-t7": { hintDe: "das Jahr + Präposition ‚seit‘ (Dativ neutral).", explanationDe: "‚seit‘ verlangt den Dativ: das Jahr → seit einem Jahr." },
  "l4-t8": { hintDe: "die Großmutter + Verb ‚gefallen‘ (Dativ).", explanationDe: "‚gefallen‘ steht mit Dativ: die Großmutter → der Großmutter." },
  "l4-t9": { hintDe: "das Wetter + Präposition ‚bei‘ (Dativ).", explanationDe: "‚bei‘ verlangt immer den Dativ: das Wetter → bei diesem Wetter." },
  "l4-t10": { hintDe: "Subjekt + dankt + Dativobjekt + Art.", explanationDe: "‚danken‘ steht mit Dativ → Der Sportler dankt dem Trainer freundlich." },

  "l5-t1": { hintDe: "Hilfsverb für ‚spielen‘ (Aktivität ohne Ortswechsel).", explanationDe: "Bei ‚wir‘ und Aktivitäten wie ‚spielen‘ verwendet man ‚haben‘ → wir haben gespielt." },
  "l5-t2": { hintDe: "‚gehen‘ drückt eine Bewegung aus → Hilfsverb ‚sein‘.", explanationDe: "Verben der Bewegung stehen im Perfekt mit ‚sein‘ → Sofia ist gegangen." },
  "l5-t3": { hintDe: "Partizip II von ‚schreiben‘ (unregelmäßig).", explanationDe: "‚schreiben‘ ist unregelmäßig → Partizip II lautet ‚geschrieben‘." },
  "l5-t4": { hintDe: "Partizip II von ‚kochen‘ (regelmäßig).", explanationDe: "Regelmäßige Verben bilden Partizip II mit ge- + Stamm + -t → gekocht." },
  "l5-t5": { hintDe: "Ortswechsel mit ‚fahren‘ → Hilfsverb ‚sein‘ (3. Pers. Sg.).", explanationDe: "‚unsere Klasse‘ ist Singular und ‚fahren‘ zeigt Bewegung → ist gefahren." },
  "l5-t6": { hintDe: "Partizip II von ‚vergessen‘ (untrennbare Vorsilbe ver-).", explanationDe: "Verben mit ver-/be-/er- bekommen KEIN ge- → vergessen." },
  "l5-t7": { hintDe: "‚einschlafen‘ zeigt einen Zustandswechsel → ‚sein‘ (ihr).", explanationDe: "Bei Zustandswechsel steht ‚sein‘: ihr seid eingeschlafen." },
  "l5-t8": { hintDe: "Partizip II von ‚fotografieren‘ (-ieren).", explanationDe: "Verben auf -ieren erhalten KEIN ge- → fotografiert." },
  "l5-t9": { hintDe: "‚springen‘ ist eine Bewegung → Hilfsverb ‚sein‘.", explanationDe: "‚springen‘ drückt Ortswechsel aus → ist gesprungen." },
  "l5-t10": { hintDe: "Subjekt + Hilfsverb (Pos. 2) + ... + Partizip II (Ende).", explanationDe: "Im Perfekt steht das Hilfsverb auf Pos. 2 (‚haben‘) und das Partizip II ganz am Ende (‚gesungen.‘)." },

  "l6-t1": { hintDe: "Grund angeben → kausale Konjunktion mit Verb am Ende.", explanationDe: "‚weil‘ nennt einen Grund und schickt das konjugierte Verb ans Ende → weil ich ... möchte." },
  "l6-t2": { hintDe: "Im ‚dass‘-Satz steht das konjugierte Verb ganz am Ende.", explanationDe: "Für ‚wir‘ braucht man -en → dass wir heute das Finale schaffen." },
  "l6-t3": { hintDe: "Bedingung / Zeit → ‚wenn‘.", explanationDe: "‚Wenn‘ leitet einen Bedingungs- oder Zeitsatz ein." },
  "l6-t4": { hintDe: "Indirekte Aussage nach ‚wissen‘.", explanationDe: "‚dass‘ leitet eine Aussage ein → Leo weiß, dass ..." },
  "l6-t5": { hintDe: "Grund mit Verb am Satzende (‚regnet‘ steht hinten!).", explanationDe: "Weil ‚regnet‘ am Ende steht, braucht man ‚weil‘ (nicht ‚denn‘)." },
  "l6-t6": { hintDe: "Bedingung mit Verb am Ende des Nebensatzes.", explanationDe: "‚Wenn du willst‘ bedeutet ‚Falls du willst‘ — ‚willst‘ rückt ans Ende!" },
  "l6-t7": { hintDe: "Verbform für ‚Mia‘ (3. Pers. Sg.) am Satzende.", explanationDe: "3. Person Singular ‚Mia‘ endet auf -t am Satzende → gewinnt." },
  "l6-t8": { hintDe: "Gegensatz + Verb am Ende (‚scheinen‘).", explanationDe: "‚die Sonne‘ ist 3. Person Singular → obwohl die Sonne heute scheint." },
  "l6-t9": { hintDe: "weil + Subjekt + ... + Verb am Ende.", explanationDe: "Nach ‚weil‘ wandert das konjugierte Verb (‚habe.‘) ganz ans Ende!" },
  "l6-t10": { hintDe: "dass + Subjekt + Objekt/Adjektiv + konjugiertes Verb.", explanationDe: "Nach ‚dass‘ rückt das konjugierte Verb (‚spielt.‘) an das Ende des Nebensatzes." },
};

export const TOTAL_GRAMMAR_LEVELS = GERMAN_GRAMMAR_STATIONS.length;

export function getStationById(stationId: string): GrammarStationSpec | null {
  return GERMAN_GRAMMAR_STATIONS.find((s) => s.id === stationId) || null;
}

export function getPublicStations(): PublicGrammarStation[] {
  return GERMAN_GRAMMAR_STATIONS.map((st) => ({
    id: st.id,
    level: st.level,
    title: st.title,
    placeName: st.placeName,
    topicDe: st.topicDe,
    topicEn: st.topicEn,
    accentColor: st.accentColor,
    x: st.x,
    z: st.z,
    passingScore: st.passingScore,
    tasks: st.tasks.map((task) => {
      const hintDe = TASK_DE_META[task.id]?.hintDe || task.promptHint;
      return task.kind === "choice"
        ? {
            id: task.id,
            kind: "choice",
            promptDe: task.promptDe,
            promptHint: task.promptHint,
            promptHintDe: hintDe,
            options: task.options,
          }
        : {
            id: task.id,
            kind: "word_order",
            promptDe: task.promptDe,
            promptHint: task.promptHint,
            promptHintDe: hintDe,
            tiles: task.tiles,
          };
    }),
  }));
}

function normalizeAnswerString(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.replace(/\s+/g, " ").trim();
}

export function evaluateTaskAnswer(
  stationId: string,
  taskId: string,
  rawAnswer: unknown,
): {
  ok: true;
  correct: boolean;
  explanation: string;
  explanationDe: string;
  correctAnswerDisplay: string;
} | {
  ok: false;
  error: string;
} {
  const station = getStationById(stationId);
  if (!station) return { ok: false, error: "Station not found." };
  const task = station.tasks.find((t) => t.id === taskId);
  if (!task) return { ok: false, error: "Task not found." };
  const explanationDe = TASK_DE_META[task.id]?.explanationDe || task.explanation;

  if (task.kind === "choice") {
    const submitted = normalizeAnswerString(rawAnswer).toLowerCase();
    const expected = task.correctAnswer.toLowerCase();
    return {
      ok: true,
      correct: submitted === expected,
      explanation: task.explanation,
      explanationDe,
      correctAnswerDisplay: task.correctAnswer,
    };
  }

  const submittedTokens = Array.isArray(rawAnswer)
    ? rawAnswer.map((t) => normalizeAnswerString(t)).filter(Boolean)
    : normalizeAnswerString(rawAnswer)
        .split(" ")
        .filter(Boolean);
  const expectedSentence = task.correctOrder.join(" ");
  const submittedSentence = submittedTokens.join(" ");
  return {
    ok: true,
    correct: submittedSentence.toLowerCase() === expectedSentence.toLowerCase(),
    explanation: task.explanation,
    explanationDe,
    correctAnswerDisplay: expectedSentence,
  };
}

export interface EvaluatedStationResult {
  stationId: string;
  level: number;
  correctCount: number;
  totalTasks: number;
  passed: boolean;
  stars: number;
  results: Array<{
    taskId: string;
    correct: boolean;
    explanation: string;
    explanationDe: string;
    correctAnswerDisplay: string;
  }>;
}

export function evaluateStationSubmission(
  stationId: string,
  answersMap: Record<string, unknown>,
): { ok: true; evaluation: EvaluatedStationResult } | { ok: false; error: string } {
  const station = getStationById(stationId);
  if (!station) return { ok: false, error: "Station not found." };

  let correctCount = 0;
  const results: EvaluatedStationResult["results"] = [];
  for (const task of station.tasks) {
    const res = evaluateTaskAnswer(stationId, task.id, answersMap?.[task.id]);
    if (!res.ok) return res;
    if (res.correct) correctCount++;
    results.push({
      taskId: task.id,
      correct: res.correct,
      explanation: res.explanation,
      explanationDe: res.explanationDe,
      correctAnswerDisplay: res.correctAnswerDisplay,
    });
  }

  const totalTasks = station.tasks.length;
  const passed = correctCount >= station.passingScore;
  const stars = !passed ? 0 : correctCount === totalTasks ? 3 : correctCount >= totalTasks - 2 ? 2 : 1;

  return {
    ok: true,
    evaluation: {
      stationId: station.id,
      level: station.level,
      correctCount,
      totalTasks,
      passed,
      stars,
      results,
    },
  };
}

