/**
 * 빈칸 채우기 · 오늘의 숫자.
 *
 * 영숙님이 짜 준 것이다. 둘 다 **10을 만드는 감각을 몸에 붙이는** 일인데
 * 겨누는 자리가 다르다.
 *
 *   ② 빈칸 채우기 — "7 + □ = 10" 식으로 보기. 라윤이는 "27 + □ = 30" 까지
 *   ⑤ 오늘의 숫자 — "오늘은 +9의 날" 한 수만 파고들기
 *
 * **"친구 수 퀴즈" 는 뺐다.** "10의 친구 3은?" 하고 묻던 놀이였는데, 영숙님이
 * 짚었다 — "저 문제 자체가 조금 이상한 것 같아." 맞는 말이다. 교과서에 없는
 * 말이었고, 같은 것을 묻는 `7 + □ = 10` 이 이미 빈칸 채우기에 있었다. 빠르기를
 * 재는 일은 카드 짝 맞추기의 시계로 넘겼다(./record.ts).
 *
 * **왜 빠르기를 재는가.** 받아올림은 7을 보면 3이 *생각하지 않고* 떠올라야
 * 빨라진다. 맞히기만 해서는 알 수 없다 — 손가락을 세어서 맞힌 아이와 바로
 * 아는 아이가 같은 점수를 받기 때문이다. 그래서 **2~3초 안에 답하면 ⭐**,
 * 느리면 그 짝이 다시 나온다. 영숙님이 정한 방식이다.
 */

/** ⭐ 를 주는 시간. 이 안에 답하면 "아는 것" 으로 본다. */
export const FAST_MS = 3000;

/** 한 판에 낼 문제 수. 짧고 빠르게 여러 번 하는 것이 요령이다. */
export const QUIZ_COUNT = 10;

export type QuizMode =
  /** ② 빈칸 채우기 — "7 + □ = 10" */
  | 'blank'
  /** ⑤ 오늘의 숫자 — "+9의 날" */
  | 'daily';

/**
 * 빈칸 채우기의 단계.
 *
 * 영숙님이 짚었다 — **"빈칸 채우기는 시윤이가 하기 어려울 것 같은데, 이건
 * 난이도 조정을 어떻게 해야 하지?"**
 *
 * 어려운 까닭이 둘이었다.
 *
 *   ① **10이 아직 안 된다.** 시윤이는 가르기에서 10까지는 못 간다고 영숙님이
 *      이미 알려 주었다. 그런데 빈칸 채우기는 늘 10을 만들라고 물었다.
 *   ② **식이 추상적이다.** `7 + □ = 10` 은 세어 볼 데가 없다. 10 가르기를
 *      안다 해도 기호를 읽는 일이 하나 더 얹힌다.
 *
 * 그래서 **5부터 시작하는 단계를 앞에 두고, 5·10 단계에는 그림틀을 붙였다.**
 * 그림이 있으면 빈칸을 세어서 답을 찾을 수 있다 — 식을 읽는 법을 배우는 동안
 * 수는 눈으로 확인한다.
 */
export type BlankLevel =
  /** 3 + □ = 5 — 다섯틀로 본다 */
  | 'five'
  /** 7 + □ = 10 — 십틀로 본다 */
  | 'ten'
  /** 27 + □ = 30 — 십의 자리를 얹는다 */
  | 'big';

export interface QuizProblem {
  mode: QuizMode;
  /** 화면에 보일 물음 */
  question: string;
  answer: number;
  choices: number[];
  /**
   * 그림틀로 보여 줄 수 있는가. 있으면 아는 쪽을 그림으로 채워 보여 준다.
   *
   * 두 자리 수 단계에는 없다 — 30칸짜리 틀은 세는 데 더 오래 걸려서 도움이
   * 되지 않는다.
   */
  frame?: { total: 5 | 10; known: number };
  /**
   * 이 문제가 어느 짝을 묻는가. 기록에 쓴다 — "3↔7 에서만 느리다" 를 보려면
   * 문제마다 짝의 이름이 필요하다.
   */
  pairKey: string;
  /** 느렸을 때 짚어 줄 요령 */
  hint: string;
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function between(lo: number, hi: number, rand: () => number): number {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/** 정답 둘레의 수로 보기를 만든다. 멀면 셈 없이 어림으로 보인다. */
function choicesFor(answer: number, max: number, rand: () => number): number[] {
  const near = new Set<number>([answer]);
  let span = 1;
  while (near.size < 3 && span < 6) {
    for (const d of [-span, span]) {
      const c = answer + d;
      if (c >= 0 && c <= max) near.add(c);
      if (near.size >= 3) break;
    }
    span += 1;
  }
  let extra = answer + 1;
  while (near.size < 3) {
    near.add(extra);
    extra += 1;
  }
  return shuffle([...near], rand);
}

/** 짝의 이름 — 작은 수를 앞에 둔다. 3↔7 과 7↔3 은 같은 짝이다. */
export function pairKeyOf(target: number, a: number): string {
  const b = target - a;
  return `${target}:${Math.min(a, b)}-${Math.max(a, b)}`;
}

// ── ② 빈칸 채우기 ─────────────────────────────────────

/**
 * "3 + □ = 5" · "7 + □ = 10" · "27 + □ = 30"
 *
 * 카드 짝 맞추기와 묻는 것은 같은데 **식으로 본다.** 식을 읽는 눈이 따로 필요해서
 * 둘 다 둔다.
 *
 * 단계가 셋이다. 영숙님의 원칙대로 **앱이 고르지 않고 다 펼쳐 둔다** — 아이가
 * 할 수 있는 것을 골라서 한다.
 *
 *   five — 3 + □ = 5. 시윤이 자리다. 5 가르기만 알면 된다
 *   ten  — 7 + □ = 10
 *   big  — 27 + □ = 30. "십의 자리는 그대로, 일의 자리만 10을 만든다" 가 보인다.
 *          받아올림이 자릿수가 커져도 같은 일이라는 것을 안다
 */
export function makeBlankProblem(
  level: BlankLevel,
  rand: () => number = Math.random,
): QuizProblem {
  if (level === 'five') {
    const part = between(1, 4, rand);
    const answer = 5 - part;
    return {
      mode: 'blank',
      question: `${part} + □ = 5`,
      answer,
      choices: choicesFor(answer, 5, rand),
      pairKey: pairKeyOf(5, part),
      frame: { total: 5, known: part },
      hint: '다섯 칸 가운데 빈 칸을 세어 보세요.',
    };
  }

  const ones = between(1, 9, rand);
  const answer = 10 - ones;

  if (level === 'ten') {
    return {
      mode: 'blank',
      question: `${ones} + □ = 10`,
      answer,
      choices: choicesFor(answer, 10, rand),
      pairKey: pairKeyOf(10, ones),
      frame: { total: 10, known: ones },
      hint: '열 칸 가운데 빈 칸을 세어 보세요.',
    };
  }

  // 27 + □ = 30 — 십의 자리를 얹는다. 묻는 것은 그대로 10 만들기다.
  const tens = between(1, 8, rand) * 10;
  return {
    mode: 'blank',
    question: `${tens + ones} + □ = ${tens + 10}`,
    answer,
    choices: choicesFor(answer, 10, rand),
    pairKey: pairKeyOf(10, ones),
    hint: `십의 자리는 그대로예요. ${ones}에서 10까지만 생각하면 돼요.`,
  };
}

// ── ⑤ 오늘의 숫자 ─────────────────────────────────────

/** 수마다 따로 있는 요령. 영숙님이 "+9는 10 더하고 1 빼기" 라고 짚어 주었다. */
export const TRICKS: Record<number, string> = {
  1: '하나 더 세면 돼요.',
  2: '둘 더 세면 돼요. 짝수는 짝수끼리, 홀수는 홀수끼리 이어져요.',
  3: '둘을 더하고 하나를 더 더하면 돼요.',
  4: '5를 더하고 1을 빼면 돼요.',
  5: '한 손을 통째로 더하는 거예요. 5·10·15·20 처럼 다섯씩 뛰어요.',
  6: '5를 더하고 1을 더 더하면 돼요.',
  7: '10을 더하고 3을 빼면 돼요.',
  8: '10을 더하고 2를 빼면 돼요.',
  9: '10을 더하고 1을 빼면 돼요.',
};

/**
 * 오늘 파고들 수를 고른다.
 *
 * **날짜로 정한다.** 하루 안에는 몇 번을 열어도 같은 수가 나오고, 내일이면
 * 다른 수가 나온다. 아이가 "오늘은 +9의 날" 을 알 수 있어야 하기 때문이다.
 */
export function numberOfDay(today = new Date()): number {
  const key = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  // 1~9 가운데 하나. 쉬운 1·2 는 덜 나오게 3부터 돌린다.
  return 3 + (key % 7);
}

/**
 * "오늘은 +9의 날" — 같은 수만 되풀이한다.
 *
 * 수마다 요령이 다르다. 한 수를 하루 파고들면 그 요령이 손에 붙는다.
 * 섞어 내면 요령을 쓸 틈 없이 매번 처음부터 셈하게 된다.
 */
export function makeDailyProblem(
  n: number,
  big: boolean,
  rand: () => number = Math.random,
): QuizProblem {
  const a = big ? between(4, 40, rand) : between(2, 9, rand);
  const answer = a + n;
  return {
    mode: 'daily',
    question: `${a} + ${n} = ?`,
    answer,
    choices: choicesFor(answer, answer + 4, rand),
    pairKey: `+${n}`,
    hint: TRICKS[n] ?? `${a}에서 ${n}만큼 더 세어 보세요.`,
  };
}

// ── 한 판 ─────────────────────────────────────────────

export interface QuizSetting {
  mode: QuizMode;
  /** 빈칸 채우기의 단계. 아이가 고른다. */
  blankLevel: BlankLevel;
  /** 오늘의 숫자를 두 자리 수까지 넓힐 것인가 (라윤이 자리) */
  big: boolean;
  /** 오늘의 숫자 */
  dayNumber: number;
}

/**
 * 한 판 분량.
 *
 * **같은 짝이 잇따라 나오지 않게** 섞는다. 바로 앞에 본 것이 또 나오면 기억이
 * 아니라 잔상으로 맞힌다.
 */
export function makeQuizSet(
  setting: QuizSetting,
  count = QUIZ_COUNT,
  rand: () => number = Math.random,
): QuizProblem[] {
  const out: QuizProblem[] = [];
  let last = '';

  for (let i = 0; i < count; i += 1) {
    let made = makeOne(setting, rand);
    for (let retry = 0; retry < 10 && made.pairKey === last; retry += 1) {
      made = makeOne(setting, rand);
    }
    out.push(made);
    last = made.pairKey;
  }
  return out;
}

function makeOne(setting: QuizSetting, rand: () => number): QuizProblem {
  if (setting.mode === 'blank') return makeBlankProblem(setting.blankLevel, rand);
  return makeDailyProblem(setting.dayNumber, setting.big, rand);
}

/** 빨리 맞혔는가. 느리면 아는 것이 아니라 세어서 맞힌 것이다. */
export function isFast(ms: number): boolean {
  return ms <= FAST_MS;
}
