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
      options: string[];
    }
  | {
      id: string;
      kind: "word_order";
      promptDe: string;
      promptHint: string;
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
    passingScore: 3,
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
    passingScore: 3,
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
    passingScore: 3,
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
    passingScore: 3,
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
    ],
  },
  {
    id: "lvl-5-perfekt",
    level: 5,
    title: "Perfekt-Hügel",
    placeName: "Alpine Slope",
    topicDe: "Perfekt & Satzklammer",
    topicEn: "Past Tense with haben / sein",
    accentColor: "#2b63c9",
    x: -36.5,
    z: 39.5,
    passingScore: 3,
    tasks: [
      {
        id: "l5-t1",
        kind: "choice",
        promptDe: "Letzten Sonntag ___ wir in die Berge gefahren.",
        promptHint: "fahren = Bewegung von A nach B",
        options: ["haben", "sind", "werden", "seid"],
        correctAnswer: "sind",
        explanation: "Verbs of motion from A to B form the Perfekt with 'sein' -> wir sind gefahren.",
      },
      {
        id: "l5-t2",
        kind: "choice",
        promptDe: "Sophie hat den ganzen Nachmittag Musik ___.",
        promptHint: "Partizip II von 'hören'",
        options: ["hört", "hörte", "gehört", "gehören"],
        correctAnswer: "gehört",
        explanation: "Regular verbs add ge- + -t: hören -> gehört, placed at the end of the clause.",
      },
      {
        id: "l5-t3",
        kind: "choice",
        promptDe: "Wann ___ du heute Morgen aufgestanden?",
        promptHint: "aufstehen = Zustandswechsel",
        options: ["hast", "bist", "hat", "ist"],
        correctAnswer: "bist",
        explanation: "'aufstehen' marks a change of state, so it uses 'sein' -> du bist aufgestanden.",
      },
      {
        id: "l5-t4",
        kind: "word_order",
        promptDe: "Baue den Perfekt-Satz (Satzklammer!):",
        promptHint: "Hilfsverb auf Position 2, Partizip II am Ende.",
        tiles: ["ein Buch", "habe", "Ich", "gelesen.", "gestern"],
        correctOrder: ["Ich", "habe", "gestern", "ein Buch", "gelesen."],
        explanation: "Sentence bracket (Satzklammer): 'habe' stands in position 2 and 'gelesen.' closes the sentence.",
      },
    ],
  },
  {
    id: "lvl-6-nebensaetze",
    level: 6,
    title: "Satzbau-Rampe",
    placeName: "Starlight Launchpad",
    topicDe: "Nebensätze: weil, dass, wenn",
    topicEn: "Subordinate Clauses & Verb Placement",
    accentColor: "#d6456b",
    x: -10.5,
    z: -112.0,
    passingScore: 3,
    tasks: [
      {
        id: "l6-t1",
        kind: "choice",
        promptDe: "Ich lerne jeden Tag Deutsch, weil es mir Spaß ___.",
        promptHint: "Konjunktion 'weil' schickt das Verb ans Ende.",
        options: ["macht", "mache", "machen", "gemacht"],
        correctAnswer: "macht",
        explanation: "After 'weil', the conjugated verb 'macht' moves to the very end of the clause.",
      },
      {
        id: "l6-t2",
        kind: "choice",
        promptDe: "Der Lehrer sagt, ___ wir heute eine Reise machen.",
        promptHint: "Konjunktion für Aussagen (that)",
        options: ["das", "dass", "weil", "obwohl"],
        correctAnswer: "dass",
        explanation: "The conjunction 'dass' introduces a statement clause (whereas 'das' is an article/pronoun).",
      },
      {
        id: "l6-t3",
        kind: "choice",
        promptDe: "Ich weiß nicht, ob die Rakete pünktlich ___.",
        promptHint: "Trennbares Verb 'abfahren' im Nebensatz!",
        options: ["fährt ab", "abfährt", "abfahren", "fährst ab"],
        correctAnswer: "abfährt",
        explanation: "In a subordinate clause ('ob...'), separable verbs stay joined together at the end -> abfährt.",
      },
      {
        id: "l6-t4",
        kind: "word_order",
        promptDe: "Ordne das Satzgefüge mit 'wenn':",
        promptHint: "Nebensatz zuerst, dann Verb sofort nach dem Komma!",
        tiles: ["regnet,", "Wenn", "zu Hause.", "es", "bleiben", "wir"],
        correctOrder: ["Wenn", "es", "regnet,", "bleiben", "wir", "zu Hause."],
        explanation: "When a subordinate clause starts the sentence, the main clause starts immediately with the verb -> ..., bleiben wir zu Hause.",
      },
    ],
  },
];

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
    tasks: st.tasks.map((task) =>
      task.kind === "choice"
        ? {
            id: task.id,
            kind: "choice",
            promptDe: task.promptDe,
            promptHint: task.promptHint,
            options: task.options,
          }
        : {
            id: task.id,
            kind: "word_order",
            promptDe: task.promptDe,
            promptHint: task.promptHint,
            tiles: task.tiles,
          },
    ),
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
  correctAnswerDisplay: string;
} | {
  ok: false;
  error: string;
} {
  const station = getStationById(stationId);
  if (!station) return { ok: false, error: "Station not found." };
  const task = station.tasks.find((t) => t.id === taskId);
  if (!task) return { ok: false, error: "Task not found." };

  if (task.kind === "choice") {
    const submitted = normalizeAnswerString(rawAnswer).toLowerCase();
    const expected = task.correctAnswer.toLowerCase();
    return {
      ok: true,
      correct: submitted === expected,
      explanation: task.explanation,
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
      correctAnswerDisplay: res.correctAnswerDisplay,
    });
  }

  const totalTasks = station.tasks.length;
  const passed = correctCount >= station.passingScore;
  const stars = !passed ? 0 : correctCount === totalTasks ? 3 : correctCount === totalTasks - 1 ? 2 : 1;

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
