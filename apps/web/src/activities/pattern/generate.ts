/**
 * 규칙 찾기 — 사고력 수학의 첫 갈래.
 *
 * 우리 수학은 지금까지 **계산**이었다. 아는 방법을 빨리 쓰는 연습이다.
 * 규칙 찾기는 다르다 — **방법을 찾아내는** 연습이다. 늘어선 것을 보고 "무엇이
 * 되풀이되는가" 를 스스로 알아내야 다음 칸을 채울 수 있다.
 *
 * **시윤이와 라윤이가 같이 쓴다.** 영숙님이 "시윤이부터 라윤이까지 모두 할 수
 * 있는 것" 을 바랐다. 하는 일은 똑같고(빠진 칸 채우기) 줄에 놓이는 것만
 * 달라진다 — 시윤이는 ○△○△, 라윤이는 1, 2, 4, 7, 11.
 *
 * **교재의 차례를 따르지 않는다.** 시윤이는 지면 교재를 따로 푼다. 순서는
 * 종이가 맡으므로 앱은 **유형별로** 나눈다 — 영숙님이 그렇게 정했다.
 */

export type PatternKind =
  /** 그림이 되풀이된다 — 읽을 줄 몰라도 된다 */
  | 'shapeRepeat'
  /** 그림이 하나씩 늘어난다 */
  | 'shapeGrow'
  /** 같은 수만큼 커진다 — 2, 4, 6, 8 */
  | 'stepAdd'
  /** 같은 수만큼 작아진다 — 20, 17, 14, 11 */
  | 'stepSub'
  /** 곱해서 커진다 — 2, 4, 8, 16 */
  | 'stepMul'
  /** 커지는 폭이 늘어난다 — 1, 2, 4, 7, 11 */
  | 'growGap'
  /** 두 줄이 번갈아 나온다 — 1, 10, 2, 20, 3 */
  | 'alternate';

export interface PatternProblem {
  kind: PatternKind;
  /** 화면에 늘어놓을 것. null 이 빈칸이다. */
  items: (string | number | null)[];
  answer: string | number;
  /** 보기. 답이 섞여 있다. */
  choices: (string | number)[];
  /**
   * 3차에 보여줄 실마리. **답을 알려주지 않고 어디를 보라고만 한다.**
   * 규칙을 대신 찾아 주면 이 활동이 할 일이 없어진다.
   */
  hint: string;
}

/** 한 판에 낼 문제 수. 한 문제마다 생각할 시간이 드므로 적게 낸다. */
export const PATTERN_COUNT = 5;

/** 보기 수. */
const CHOICE_COUNT = 4;

const SHAPES = ['🔴', '🔵', '🟡', '🟢', '🟣', '🟠'];

function pick<T>(list: T[], rand: () => number): T {
  return list[Math.floor(rand() * list.length)]!;
}

function between(a: number, b: number, rand: () => number): number {
  return a + Math.floor(rand() * (b - a + 1));
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * 숫자 보기를 만든다.
 *
 * **답 둘레의 수를 섞는다.** 엉뚱하게 먼 수를 넣으면 규칙을 몰라도 어림으로
 * 답이 보인다. 가까운 수끼리 놓아야 줄을 제대로 읽어야만 고를 수 있다.
 */
function numberChoices(answer: number, rand: () => number): number[] {
  const near = new Set<number>([answer]);
  const spread = Math.max(1, Math.round(Math.abs(answer) * 0.15));
  let guard = 0;
  while (near.size < CHOICE_COUNT && guard < 60) {
    guard += 1;
    const delta = between(1, Math.max(2, spread + 2), rand) * (rand() < 0.5 ? -1 : 1);
    const candidate = answer + delta;
    if (candidate > 0) near.add(candidate);
  }
  // 아주 작은 수라 둘레에서 못 채웠으면 위쪽으로 채운다.
  let extra = answer + 1;
  while (near.size < CHOICE_COUNT) {
    near.add(extra);
    extra += 1;
  }
  return shuffle([...near], rand);
}

function shapeChoices(answer: string, rand: () => number): string[] {
  const others = SHAPES.filter((s) => s !== answer);
  return shuffle([answer, ...shuffle(others, rand).slice(0, CHOICE_COUNT - 1)], rand);
}

// ── 유형별로 한 문제씩 ──────────────────────────────────

/** 그림이 되풀이된다. 읽을 줄 몰라도 된다 — 시윤이의 자리다. */
function shapeRepeat(rand: () => number): PatternProblem {
  const how = pick([2, 3], rand);
  const set = shuffle(SHAPES, rand).slice(0, how);
  const items: (string | null)[] = [];
  for (let i = 0; i < 7; i += 1) items.push(set[i % how]!);
  const answer = items[7 - 1]!;
  items[7 - 1] = null;

  return {
    kind: 'shapeRepeat',
    items,
    answer,
    choices: shapeChoices(answer, rand),
    hint: `${how}개가 돌아가며 되풀이돼요. 앞에서 ${how}칸씩 끊어서 보세요.`,
  };
}

/** 그림이 하나씩 늘어난다 — 🔴 / 🔴🔴 / 🔴🔴🔴 */
function shapeGrow(rand: () => number): PatternProblem {
  const shape = pick(SHAPES, rand);
  const start = between(1, 2, rand);
  const items: (string | null)[] = [];
  for (let i = 0; i < 4; i += 1) items.push(shape.repeat(start + i));
  const answer = shape.repeat(start + 4);
  items.push(null);

  return {
    kind: 'shapeGrow',
    items,
    answer,
    choices: shuffle(
      [answer, shape.repeat(start + 3), shape.repeat(start + 5), shape.repeat(start + 6)],
      rand,
    ),
    hint: '한 칸 갈 때마다 몇 개씩 늘어나는지 세어 보세요.',
  };
}

/** 같은 수만큼 커진다. */
function stepAdd(rand: () => number, big: boolean): PatternProblem {
  const step = big ? between(3, 12, rand) : between(1, 3, rand);
  const start = big ? between(5, 40, rand) : between(1, 5, rand);
  const items: (number | null)[] = [];
  for (let i = 0; i < 5; i += 1) items.push(start + step * i);
  const answer = start + step * 5;
  items.push(null);

  return {
    kind: 'stepAdd',
    items,
    answer,
    choices: numberChoices(answer, rand),
    hint: '옆 칸과 얼마나 차이 나는지 빼 보세요. 그 차이가 늘 같아요.',
  };
}

/** 같은 수만큼 작아진다. */
function stepSub(rand: () => number, big: boolean): PatternProblem {
  const step = big ? between(3, 9, rand) : between(1, 3, rand);
  const answer = between(1, big ? 12 : 3, rand);
  const items: (number | null)[] = [];
  for (let i = 5; i >= 1; i -= 1) items.push(answer + step * i);
  items.push(null);

  return {
    kind: 'stepSub',
    items,
    answer,
    choices: numberChoices(answer, rand),
    hint: '수가 줄어들고 있어요. 얼마씩 줄어드는지 보세요.',
  };
}

/** 곱해서 커진다 — 2, 4, 8, 16 */
function stepMul(rand: () => number): PatternProblem {
  const times = pick([2, 3], rand);
  const start = times === 2 ? pick([1, 2, 3], rand) : 1;
  const items: (number | null)[] = [];
  let v = start;
  for (let i = 0; i < 4; i += 1) {
    items.push(v);
    v *= times;
  }
  const answer = v;
  items.push(null);

  return {
    kind: 'stepMul',
    items,
    answer,
    choices: numberChoices(answer, rand),
    hint: '더해서는 안 맞아요. 앞 수에 무엇을 곱하면 다음 수가 될까요?',
  };
}

/** 커지는 폭이 늘어난다 — 1, 2, 4, 7, 11 (+1, +2, +3, +4) */
function growGap(rand: () => number): PatternProblem {
  const start = between(1, 6, rand);
  const first = between(1, 3, rand);
  const items: (number | null)[] = [];
  let v = start;
  let gap = first;
  for (let i = 0; i < 5; i += 1) {
    items.push(v);
    v += gap;
    gap += 1;
  }
  const answer = v;
  items.push(null);

  return {
    kind: 'growGap',
    items,
    answer,
    choices: numberChoices(answer, rand),
    hint: '칸마다 차이를 적어 보세요. 그 차이가 또 규칙을 이뤄요.',
  };
}

/** 두 줄이 번갈아 나온다 — 1, 10, 2, 20, 3, 30 */
function alternate(rand: () => number): PatternProblem {
  const stepA = between(1, 3, rand);
  const stepB = pick([10, 5, 100], rand);
  const items: (number | null)[] = [];
  for (let i = 0; i < 3; i += 1) {
    items.push(stepA * (i + 1));
    items.push(stepB * (i + 1));
  }
  const answer = stepA * 4;
  items.push(null);

  return {
    kind: 'alternate',
    items,
    answer,
    choices: numberChoices(answer, rand),
    hint: '한 줄이 아니라 두 줄이 번갈아 있어요. 하나 건너씩 보세요.',
  };
}

// ── 유형 묶음 ──────────────────────────────────────────

/**
 * 화면에 걸 갈래. **교재의 차례가 아니라 유형으로 나눈다** — 시윤이는 지면
 * 교재를 따로 풀고, 순서는 그쪽이 맡는다.
 */
export interface PatternGroup {
  key: string;
  /** 아이 화면에 보이는 이름 */
  name: string;
  /** 어떤 것인지 한눈에 보이는 본보기 */
  example: string;
  /** 이 갈래에서 낼 문제 만들기 */
  makers: ((rand: () => number) => PatternProblem)[];
}

export const PATTERN_GROUPS: PatternGroup[] = [
  {
    key: 'shape',
    name: '그림 규칙',
    example: '🔴 🔵 🔴 🔵 🔴 ?',
    makers: [shapeRepeat, shapeRepeat, shapeGrow],
  },
  {
    key: 'number',
    name: '수 규칙',
    example: '2 · 4 · 6 · 8 · ?',
    makers: [(r) => stepAdd(r, false), (r) => stepSub(r, false), (r) => stepAdd(r, true)],
  },
  {
    key: 'hard',
    name: '어려운 규칙',
    example: '1 · 2 · 4 · 7 · 11 · ?',
    makers: [stepMul, growGap, alternate, (r) => stepSub(r, true)],
  },
];

export function groupOf(key: string): PatternGroup {
  return PATTERN_GROUPS.find((g) => g.key === key) ?? PATTERN_GROUPS[0]!;
}

/**
 * 한 판 분량.
 *
 * **같은 유형이 잇따르지 않게** 섞는다. 같은 모양이 이어지면 아이가 줄을 읽지
 * 않고 앞 문제의 수법을 그대로 쓴다 — 문장제에서 배운 것과 같다.
 */
export function makeSet(
  key: string,
  count = PATTERN_COUNT,
  rand: () => number = Math.random,
): PatternProblem[] {
  const group = groupOf(key);
  const out: PatternProblem[] = [];
  let last: PatternKind | null = null;

  for (let i = 0; i < count; i += 1) {
    let made = pick(group.makers, rand)(rand);
    for (let retry = 0; retry < 8 && made.kind === last; retry += 1) {
      made = pick(group.makers, rand)(rand);
    }
    out.push(made);
    last = made.kind;
  }
  return out;
}
