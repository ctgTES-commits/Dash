// Deterministic + Randomized Mental Math Quiz Generator for Stamina Refills

export interface MathQuizQuestion {
  id: string;
  prompt: string;
  options: number[];
  correctAnswer: number;
  hint: string;
  hintDe: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildPlausibleOptions(correct: number): number[] {
  const set = new Set<number>([correct]);
  const deltas = [-12, -10, -4, -3, -2, -1, 1, 2, 3, 4, 10, 12];
  let safety = 0;
  while (set.size < 4 && safety < 40) {
    safety++;
    const delta = deltas[Math.floor(Math.random() * deltas.length)];
    const candidate = correct + delta;
    if (candidate >= 0 && candidate !== correct) {
      set.add(candidate);
    }
  }
  let fallback = 1;
  while (set.size < 4) {
    if (!set.has(correct + fallback)) set.add(correct + fallback);
    fallback++;
  }
  return shuffleArray([...set]);
}

export function generateMathQuizQuestion(level = 1): MathQuizQuestion {
  const lvl = Math.max(1, Math.min(6, Math.trunc(level || 1)));
  const roll = Math.random();
  let prompt = "";
  let correctAnswer = 0;
  let hint = "";
  let hintDe = "";

  if (lvl <= 2) {
    if (roll < 0.35) {
      const a = randInt(12, 48);
      const b = randInt(9, 36);
      correctAnswer = a + b;
      prompt = `${a} + ${b} = ?`;
      hint = "Add the tens first, then the ones.";
      hintDe = "Addiere zuerst die Zehner, dann die Einer.";
    } else if (roll < 0.68) {
      const a = randInt(28, 75);
      const b = randInt(9, Math.min(34, a - 4));
      correctAnswer = a - b;
      prompt = `${a} − ${b} = ?`;
      hint = "Count backward by tens, then ones.";
      hintDe = "Zähle zuerst die Zehner zurück, dann die Einer.";
    } else {
      const a = randInt(3, 9);
      const b = randInt(4, 9);
      correctAnswer = a * b;
      prompt = `${a} × ${b} = ?`;
      hint = "Quick times-table check!";
      hintDe = "Kleines Einmaleins!";
    }
  } else if (lvl <= 4) {
    if (roll < 0.42) {
      const a = randInt(6, 12);
      const b = randInt(4, 9);
      correctAnswer = a * b;
      prompt = `${a} × ${b} = ?`;
      hint = "Break it into tens + ones if needed.";
      hintDe = "Zerlege die Zahl in Zehner und Einer.";
    } else if (roll < 0.72) {
      const b = randInt(3, 9);
      const q = randInt(4, 12);
      const a = b * q;
      correctAnswer = q;
      prompt = `${a} ÷ ${b} = ?`;
      hint = `Think: ${b} × ? = ${a}`;
      hintDe = `Überlege: ${b} × ? = ${a}`;
    } else {
      const a = randInt(36, 89);
      const b = randInt(17, 48);
      correctAnswer = a + b;
      prompt = `${a} + ${b} = ?`;
      hint = "Add tens + ones mentally.";
      hintDe = "Rechne Zehner plus Zehner und Einer plus Einer.";
    }
  } else {
    if (roll < 0.4) {
      const a = randInt(7, 15);
      const b = randInt(6, 9);
      correctAnswer = a * b;
      prompt = `${a} × ${b} = ?`;
      hint = `Try (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}).`;
      hintDe = `Rechne (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}).`;
    } else if (roll < 0.7) {
      const b = randInt(4, 12);
      const q = randInt(6, 14);
      const a = b * q;
      correctAnswer = q;
      prompt = `${a} ÷ ${b} = ?`;
      hint = `What times ${b} equals ${a}?`;
      hintDe = `Welche Zahl mal ${b} ergibt ${a}?`;
    } else {
      const a = randInt(4, 9);
      const b = randInt(3, 8);
      const c = randInt(5, 19);
      correctAnswer = a * b + c;
      prompt = `(${a} × ${b}) + ${c} = ?`;
      hint = "Multiply first, then add!";
      hintDe = "Punkt- vor Strichrechnung: erst multiplizieren, dann addieren!";
    }
  }

  return {
    id: `math-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    prompt,
    options: buildPlausibleOptions(correctAnswer),
    correctAnswer,
    hint,
    hintDe,
  };
}

export function checkMathQuizAnswer(question: MathQuizQuestion | null | undefined, chosen: number): boolean {
  if (!question || typeof question.correctAnswer !== "number") return false;
  return Number(chosen) === question.correctAnswer;
}
