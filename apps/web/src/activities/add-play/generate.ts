/**
 * 더하기·빼기 놀이.
 *
 * **단계를 교재의 차례에서 가져왔다.** 내가 지어내지 않았다 —
 *
 *   「기탄수학」 C·D단계 — +1 → +2 → +3 → +4 → **10의 보수** → 받아올림
 *   **IXL** Grade K~1 — 가르기(number bonds) → **더블** → 더블±1 →
 *                        **십틀로 10 만들기** → 20까지
 *   **2022 개정 교육과정** [2수01-05]~[2수01-09] — 덧셈의 뜻 → 두 자리 수 →
 *                        **덧셈과 뺄셈의 관계** → 세 수 → **□ 구하기**
 *
 * 세 곳이 같은 길을 가리킨다. 그 공통된 차례를 그대로 쓴다.
 *
 * **덧셈과 뺄셈을 짝으로 낸다.** 교육과정이 둘을 한 묶음으로 본다
 * ([2수01-07] 덧셈과 뺄셈의 관계를 이해한다). `7+3=10` 을 아는 아이는
 * `10-3=7` 도 아는 것이고, 따로 가르치면 그 이음이 끊긴다.
 *
 * 시윤이가 +2까지 잘한다고 영숙님이 알려주었다. 예전에는 단계가 넷뿐이고
 * 첫 수가 1~5로 묶여 있어 거기서 막혔다. 이제 **10 가르기부터** 이어 간다.
 */

/** 단계 — 숫자가 곧 차례다. */
export type AddSetting = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

/** 문제의 생김새. 화면이 무엇을 그릴지 정한다. */
export type AddShape =
  /** 더하기 — 3 + 2 = ? */
  | 'add'
  /** 빼기 — 5 - 2 = ? */
  | 'sub'
  /** 가르기 — 10은 7과 □ */
  | 'split'
  /** 빈칸 — 7 + □ = 10 */
  | 'missing';

export interface AddProblem {
  a: number;
  b: number;
  answer: number;
  shape: AddShape;
  /** 세는 그림. 십틀을 쓰는 단계에서는 쓰이지 않는다. */
  icon: string;
  /** 십틀(10칸 틀)로 보여줄 것인가. 10을 넘나드는 단계에서 켠다. */
  tenFrame: boolean;
  choices: number[];
}

export interface AddLevel {
  setting: AddSetting;
  name: string;
  icon: string;
  art: string;
  desc: string;
}

/**
 * 열 단계.
 *
 * 4·5·6·8 단계가 이번에 새로 들어온 것이다. 셋 다 교재에 있는데 우리에게는
 * 없던 자리다 — **10 가르기 · 더블 · 더블 옆 · 10 만들어 넘기기.**
 * 받아올림은 이 넷을 딛고 서야 손에 붙는다.
 */
export const ADD_SETTINGS: readonly AddLevel[] = [
  { setting: 1, name: '하나 더하기', icon: '⭐', art: 'add-1', desc: '1을 더해요' },
  { setting: 2, name: '둘 더하기', icon: '🍎', art: 'add-2', desc: '2를 더해요' },
  { setting: 3, name: '셋 더하기', icon: '🎈', art: 'add-3', desc: '3을 더해요' },
  // 영숙님이 알려주었다 — "시윤이는 지금 가르기에서 10까지는 안 됨."
  // 그래서 작은 수부터 간다. 5를 가를 줄 알아야 10을 가를 수 있다.
  { setting: 4, name: '5까지 가르기', icon: '✋', art: 'add-1', desc: '5는 2와 몇일까요?' },
  { setting: 5, name: '10 가르기', icon: '🔟', art: 'add-mix', desc: '10은 7과 몇일까요?' },
  { setting: 6, name: '같은 수 더하기', icon: '👯', art: 'add-2', desc: '6 + 6 처럼 같은 수끼리' },
  { setting: 7, name: '같은 수 옆', icon: '🧸', art: 'add-3', desc: '6 + 7 은 6 + 6 보다 하나 더' },
  { setting: 8, name: '10까지 더하기', icon: '🍊', art: 'add-1', desc: '다 더해도 10을 넘지 않아요' },
  { setting: 9, name: '10 만들어 넘기기', icon: '🌉', art: 'add-mix', desc: '8 + 5 는 8 + 2 + 3' },
  { setting: 10, name: '20까지 더하기', icon: '🚀', art: 'add-3', desc: '10을 넘어가요' },
  { setting: 11, name: '빈칸 채우기', icon: '🔍', art: 'add-mix', desc: '7 + □ = 10' },
  /**
   * **5·10 짝 찾기 — 라윤이 자리.**
   *
   * 영숙님이 짚었다 — "이건 라윤이도 5, 10 짝 찾기 해서 계속 연습을 시켜야
   * 할 것 같아."
   *
   * 맞는 말이다. 받아올림·받아내림은 5와 10의 짝이 **생각하지 않고 나와야**
   * 빨라진다. 7을 보면 3이 바로 떠올라야 8+5 를 멈칫하지 않고 푼다.
   *
   * 앞의 가르기 단계와 무엇이 다른가 — **이미 아는 아이가 빠르게 되뇌는
   * 자리**다. 그래서 십틀을 보여주지 않고(세기 시작하면 느려진다) 5와 10을
   * 섞어 낸다.
   */
  { setting: 12, name: '5·10 짝 찾기', icon: '⚡', art: 'add-mix', desc: '7과 짝은? 빠르게 10 만들기' },
  /**
   * **쪼개는 과정을 보여주는 두 단계.** 영숙님이 짜 주었다.
   *
   * 9단계(10 만들어 넘기기)와 묻는 것은 같은데, 여기서는 **어떻게 쪼개는지를
   * 화면이 보여준다.** 8 + 7 을 8 + 2 + 5 로 가르는 길이 눈에 보이면 아이가
   * 그 길을 따라 걷게 된다. 익숙해지면 9단계로 돌아가 과정 없이 푼다.
   */
  { setting: 13, name: '쪼개서 더하기', icon: '🪄', art: 'add-mix', desc: '8 + 7 = 8 + 2 + 5' },
  { setting: 14, name: '쪼개서 빼기', icon: '✂️', art: 'add-mix', desc: '15 − 7 = 15 − 5 − 2' },
] as const;

/** 단계마다 세는 그림. 단계가 올라가면 그림 없이 숫자로만 푼다. */
const ICONS: Record<AddSetting, string> = {
  1: '⭐',
  2: '🍎',
  3: '🎈',
  4: '🔵',
  5: '🔵',
  6: '🟡',
  7: '🟢',
  8: '🍊',
  9: '🔵',
  10: '🚀',
  11: '🔍',
  12: '⚡',
  13: '🪄',
  14: '✂️',
};

/**
 * 그림을 하나하나 세어 볼 수 있는 단계인가.
 *
 * **세는 것은 7단계까지다.** 그 위는 수가 커서 그림을 세다가 놓치고, 무엇보다
 * 세어서 푸는 버릇이 남으면 받아올림으로 넘어가지 못한다. 10을 넘나드는
 * 단계에서는 그림 대신 **십틀**을 보여준다.
 */
export function showsIcons(setting: AddSetting): boolean {
  return setting <= 3 || setting === 8;
}

/**
 * 가르기와 10을 넘나드는 단계에서 십틀을 보여준다.
 *
 * **짝 찾기(12단계)에는 십틀을 쓰지 않는다.** 그 단계는 이미 아는 아이가
 * 빠르게 되뇌는 자리라, 그림을 세기 시작하면 오히려 느려진다.
 */
export function usesTenFrame(setting: AddSetting): boolean {
  return setting === 4 || setting === 5 || setting === 9 || setting === 10;
}

/**
 * 쪼개는 과정을 보여주는 단계인가.
 *
 * 영숙님이 정했다 — "화면에 쪼개는 과정을 보여주고, 익숙해지면 과정 없이
 * 답만." 그래서 과정을 보여주는 단계와 안 보여주는 단계를 따로 둔다.
 */
export function showsBridge(setting: AddSetting): boolean {
  return setting === 13 || setting === 14;
}

/**
 * 가르기 단계에서 전체가 얼마인가.
 *
 * 5까지 가르기는 **5가 아니라 3·4·5를 두루 가른다.** 5만 반복하면 아이가
 * 답을 외워 버리고, 가르기가 무엇인지는 모른 채 넘어간다.
 */
export function splitTotalOf(setting: AddSetting, rand: () => number): number {
  if (setting === 4) return 3 + Math.floor(rand() * 3); // 3 · 4 · 5
  // 짝 찾기는 5와 10을 섞는다 — 둘 다 받아올림에 쓰인다.
  if (setting === 12) return rand() < 0.4 ? 5 : 10;
  return 10;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function between(lo: number, hi: number, rand: () => number): number {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/**
 * 보기를 만든다.
 *
 * **정답 둘레의 수만 쓴다.** 엉뚱하게 먼 수를 섞으면 셈을 안 해도 어림으로
 * 답이 보인다. 가까운 수끼리 놓아야 제대로 세거나 셈해야만 고를 수 있다.
 */
function choicesFor(answer: number, max: number, rand: () => number): number[] {
  const pool = [-2, -1, 1, 2]
    .map((d) => answer + d)
    .filter((c) => c >= 0 && c <= max && c !== answer);
  const wrong = shuffle(pool, rand).slice(0, 2);
  // 둘레에서 둘을 못 채우면 위쪽에서 채운다 (0 이나 끝수일 때).
  let extra = answer + 3;
  while (wrong.length < 2) {
    if (extra <= max && extra !== answer && !wrong.includes(extra)) wrong.push(extra);
    extra += 1;
    if (extra > max + 5) break;
  }
  return shuffle([answer, ...wrong], rand);
}

export function makeAddProblem(
  setting: AddSetting,
  rand: () => number = Math.random,
): AddProblem {
  const icon = ICONS[setting];
  const tenFrame = usesTenFrame(setting);

  // ① ② ③ — 1·2·3 을 더한다. 첫 수는 1~6 이라 답이 10을 넘지 않는다.
  if (setting <= 3) {
    const a = between(1, 6, rand);
    const b = setting;
    const answer = a + b;
    return { a, b, answer, shape: 'add', icon, tenFrame, choices: choicesFor(answer, 10, rand) };
  }

  // ④ ⑤ 가르기 — "5는 2와 몇일까요?" / "10은 7과 몇일까요?"
  //
  // 받아올림의 뿌리다. 수를 몇과 몇으로 가를 수 있어야 8+5 를 8+2+3 으로
  // 쪼갤 수 있다. 기탄의 "10의 보수", IXL 의 number bonds 자리다.
  //
  // **작은 수부터 간다.** 영숙님이 알려주었다 — 시윤이는 아직 10을 못 가른다.
  // 5를 가를 줄 알아야 10을 가를 수 있다.
  if (setting === 4 || setting === 5 || setting === 12) {
    const total = splitTotalOf(setting, rand);
    const a = between(1, total - 1, rand);
    const answer = total - a;
    return {
      a: total,
      b: a,
      answer,
      shape: 'split',
      icon,
      tenFrame,
      choices: choicesFor(answer, total, rand),
    };
  }

  // ⑥ 같은 수 더하기 (더블) — 6+6, 8+8
  //
  // 더블은 외워 두는 것이다. 외워 두면 그 옆(6+7)이 공짜로 따라온다.
  if (setting === 6) {
    const a = between(2, 9, rand);
    const answer = a + a;
    return { a, b: a, answer, shape: 'add', icon, tenFrame, choices: choicesFor(answer, 20, rand) };
  }

  // ⑦ 같은 수 옆 (더블 ±1) — 6+7 은 6+6 보다 하나 더
  if (setting === 7) {
    const a = between(2, 8, rand);
    const b = a + 1;
    const answer = a + b;
    return { a, b, answer, shape: 'add', icon, tenFrame, choices: choicesFor(answer, 20, rand) };
  }

  // ⑧ 10까지 더하기 — 다 더해도 10을 넘지 않는다. 여기까지가 세어서 풀 수 있는 자리다.
  if (setting === 8) {
    const a = between(1, 8, rand);
    const b = between(1, 9 - a, rand);
    const answer = a + b;
    return { a, b, answer, shape: 'add', icon, tenFrame, choices: choicesFor(answer, 10, rand) };
  }

  // ⑨ 10 만들어 넘기기 — 8+5 = 8+2+3
  //
  // **받아올림의 전부가 여기 있다.** 첫 수를 7~9 로 두어 10 을 만들려면 반드시
  // 둘째 수를 쪼개야 하게 만든다. 십틀을 함께 보여주면 왜 10+3 이 되는지 보인다.
  if (setting === 9) {
    const a = between(7, 9, rand);
    const b = between(11 - a, 9, rand); // 합이 반드시 10을 넘는다
    const answer = a + b;
    return { a, b, answer, shape: 'add', icon, tenFrame, choices: choicesFor(answer, 20, rand) };
  }

  // ⑩ 20까지 더하기 — 10을 넘는 여러 가지
  if (setting === 10) {
    const a = between(4, 9, rand);
    const b = between(Math.max(2, 11 - a), 9, rand);
    const answer = a + b;
    return { a, b, answer, shape: 'add', icon, tenFrame, choices: choicesFor(answer, 20, rand) };
  }

  // ⑬ 쪼개서 더하기 — 과정을 보여주는 것 말고는 ⑨와 같다.
  if (setting === 13) {
    const a = between(6, 9, rand);
    const b = between(11 - a, 9, rand); // 합이 반드시 10을 넘는다
    const answer = a + b;
    return { a, b, answer, shape: 'add', icon, tenFrame, choices: choicesFor(answer, 20, rand) };
  }

  // ⑭ 쪼개서 빼기 — 15 − 7. 전체는 11~18, 빼는 수는 일의 자리보다 크다.
  //
  // 일의 자리보다 작게 빼면(15 − 3) 쪼갤 까닭이 없다. 받아내림이 일어나는
  // 자리만 낸다.
  if (setting === 14) {
    const total = between(11, 18, rand);
    const ones = total - 10;
    const take = between(ones + 1, 9, rand);
    const answer = total - take;
    return {
      a: total,
      b: take,
      answer,
      shape: 'sub',
      icon,
      tenFrame,
      choices: choicesFor(answer, 20, rand),
    };
  }

  // ⑪ 빈칸 채우기 — 7 + □ = 10
  //
  // 교육과정 [2수01-09] 의 자리다. 식을 거꾸로 읽어야 풀리므로 덧셈과 뺄셈이
  // 같은 일이라는 것을 알아야 한다.
  const total = between(6, 15, rand);
  const a = between(1, total - 1, rand);
  const answer = total - a;
  return { a, b: total, answer, shape: 'missing', icon, tenFrame, choices: choicesFor(answer, 20, rand) };
}

/**
 * 빼기 문제. 더하기와 **짝**으로 낸다.
 *
 * 교육과정 [2수01-07] 이 덧셈과 뺄셈의 관계를 다루라고 한다. `7+3=10` 을
 * 아는 아이는 `10-3=7` 도 아는 것이고, 따로 가르치면 그 이음이 끊긴다.
 * 그래서 같은 수로 뺄셈을 만든다 — 방금 더한 것을 되돌리는 셈이다.
 */
export function toSubtraction(p: AddProblem, rand: () => number = Math.random): AddProblem {
  // 가르기와 빈칸은 이미 거꾸로 묻는 꼴이라 그대로 둔다.
  if (p.shape !== 'add') return p;

  const total = p.answer;
  // 더했던 두 수 중 하나를 뺀다. 어느 쪽을 뺄지는 그때그때 다르다.
  const take = rand() < 0.5 ? p.a : p.b;
  const answer = total - take;

  return {
    a: total,
    b: take,
    answer,
    shape: 'sub',
    icon: p.icon,
    tenFrame: p.tenFrame,
    choices: choicesFor(answer, 20, rand),
  };
}

/** 한 판에 낼 문제 수. */
export const PROBLEM_COUNT = 5;

/**
 * 한 판 분량.
 *
 * **더하기와 빼기를 섞어 낸다.** 5단계부터는 셋 중 하나꼴로 빼기가 나온다.
 * 1~4 단계는 아직 더하기와 가르기만 한다 — 더하기 자체가 익지 않았는데 빼기를
 * 섞으면 두 가지를 한꺼번에 배우게 된다.
 */
export function makeAddSet(
  setting: AddSetting,
  count = PROBLEM_COUNT,
  rand: () => number = Math.random,
): AddProblem[] {
  const out: AddProblem[] = [];
  for (let i = 0; i < count; i += 1) {
    const made = makeAddProblem(setting, rand);
    // 13·14 는 그 자체로 꼴이 정해져 있어 섞지 않는다.
    const mix = setting >= 5 && setting < 13 && rand() < 0.34;
    const withSub = mix ? toSubtraction(made, rand) : made;
    out.push(withSub);
  }
  return out;
}

/** 화면에 쓸 식. "3 + 2 = ?" / "10은 7과 ?" / "7 + ? = 10" */
export function equationOf(p: AddProblem): string {
  // 가르기는 전체가 10이 아닐 수도 있다 — 5까지 가르기에서는 3·4·5 가 온다.
  if (p.shape === 'split') return `${p.a}은 ${p.b}과 ?`;
  if (p.shape === 'missing') return `${p.a} + ? = ${p.b}`;
  if (p.shape === 'sub') return `${p.a} - ${p.b} = ?`;
  return `${p.a} + ${p.b} = ?`;
}

/**
 * 3차(힌트)에 보여줄 말. **답을 알려주지 않고 어떻게 생각할지만 짚어 준다.**
 */
export function addHint(p: AddProblem): string {
  if (p.shape === 'split') {
    // 숫자를 적지 않는다. "10은 5와 5" 처럼 둘이 같은 자리에서는 가리키는
    // 수가 곧 답이 되어 버린다. 칸을 보라고만 짚어 준다.
    return '채워진 칸을 세어 보세요. 다 채우려면 몇 칸이 더 있어야 할까요?';
  }
  if (p.shape === 'missing') {
    return `${p.a}에서 ${p.b}까지 가려면 얼마나 더 가야 할까요? 하나씩 세어 보세요.`;
  }
  if (p.shape === 'sub') {
    // 10을 넘는 빼기는 쪼개는 길을 짚어 준다. 답은 적지 않는다.
    if (p.a > 10) {
      const ones = p.a - 10;
      return `${p.a}에서 ${ones}을 먼저 빼면 10이 돼요. 거기서 얼마를 더 빼야 할까요?`;
    }
    return `${p.a}개에서 ${p.b}개를 덜어내면 몇 개가 남을까요?`;
  }
  if (p.a === p.b) {
    return `같은 수끼리예요. ${p.a}을 두 번 세어 보세요.`;
  }
  if (Math.abs(p.a - p.b) === 1) {
    const small = Math.min(p.a, p.b);
    return `${small} + ${small} 보다 하나 더예요.`;
  }
  if (p.a + p.b > 10) {
    // **답을 적지 않는다.** 10을 만들라고만 짚어 준다 — 쪼개는 일은 아이가 한다.
    return `${p.a}에 몇을 더하면 10이 될까요? ${p.b}을 그만큼과 나머지로 갈라 보세요.`;
  }
  return `${p.a}개에서 시작해서 ${p.b}개를 이어 세어 보세요.`;
}
