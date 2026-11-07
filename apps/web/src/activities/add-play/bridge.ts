/**
 * 10을 만들어 넘기·빼기 — **쪼개는 과정을 눈에 보이게.**
 *
 * 영숙님이 짜 주었다.
 *
 *   ③ 8 + 7 → "8은 2가 있으면 10, 7을 2와 5로 나눠서 → 10 + 5 = 15"
 *   ④ 15 − 7 → "15에서 5 빼면 10, 2 더 빼면 8"
 *            또는 "10에서 7 빼면 3, 남은 5 더하면 8" (두 방법 다)
 *
 * **익숙해지면 과정 없이 답만.** 그것도 영숙님이 정했다. 과정을 늘 보여주면
 * 아이가 그 그림에 기대어 머리로 쪼개는 일을 하지 않는다.
 */

/** 더하기를 쪼갠 모습. */
export interface AddBridge {
  a: number;
  b: number;
  /** a 에 얼마를 더하면 10이 되는가 */
  need: number;
  /** b 를 need 와 몇으로 가르는가 */
  rest: number;
  answer: number;
}

/**
 * 8 + 7 을 8 + 2 + 5 로 쪼갠다.
 *
 * 큰 수를 앞에 둔다 — 3 + 9 를 "3에 7을 더해 10" 으로 가면 9를 7과 2로 갈라야
 * 해서 더 어렵다. 9를 앞에 두면 1만 떼면 된다.
 */
export function bridgeAdd(a: number, b: number): AddBridge {
  const [big, small] = a >= b ? [a, b] : [b, a];
  const need = 10 - big;
  return { a: big, b: small, need, rest: small - need, answer: big + small };
}

/** 빼기를 쪼개는 두 가지 방법. */
export type SubMethod =
  /** 15 − 7 → 15에서 5를 빼 10, 2를 더 뺀다 */
  | 'downToTen'
  /** 15 − 7 → 10에서 7을 빼 3, 남은 5를 더한다 */
  | 'fromTen';

export interface SubBridge {
  method: SubMethod;
  /** 전체 — 15 */
  total: number;
  /** 빼는 수 — 7 */
  take: number;
  /** 첫 걸음에 다루는 수 */
  firstStep: number;
  /** 둘째 걸음에 다루는 수 */
  secondStep: number;
  answer: number;
}

/**
 * 빼기를 쪼갠다.
 *
 * **두 방법을 다 쓴다.** 영숙님이 둘 다 지원하라고 했다. 아이마다 손에 붙는
 * 길이 다르고, 두 길이 같은 답에 닿는다는 것을 아는 것 자체가 배울 거리다.
 *
 *   내려가기(downToTen) — 15 − 5 = 10, 10 − 2 = 8
 *   10에서 빼기(fromTen) — 10 − 7 = 3, 3 + 5 = 8
 */
export function bridgeSub(total: number, take: number, method: SubMethod): SubBridge {
  const ones = total - 10; // 15 → 5
  if (method === 'downToTen') {
    return {
      method,
      total,
      take,
      firstStep: ones, // 먼저 빼서 10을 만드는 수
      secondStep: take - ones, // 10에서 더 빼는 수
      answer: total - take,
    };
  }
  return {
    method,
    total,
    take,
    firstStep: take, // 10에서 빼는 수
    secondStep: ones, // 그 뒤에 더하는 수
    answer: total - take,
  };
}

/** 더하기 쪼개기를 사람 말로. */
export function addBridgeText(br: AddBridge): string[] {
  return [
    `${br.a}에 ${br.need}을 더하면 10이 돼요`,
    `${br.b}을 ${br.need}과 ${br.rest}로 갈라요`,
    `10 + ${br.rest} = ${br.answer}`,
  ];
}

/** 빼기 쪼개기를 사람 말로. */
export function subBridgeText(br: SubBridge): string[] {
  if (br.method === 'downToTen') {
    return [
      `${br.total}에서 ${br.firstStep}을 빼면 10이 돼요`,
      `${br.take}에서 ${br.firstStep}을 뺀 ${br.secondStep}을 더 빼요`,
      `10 − ${br.secondStep} = ${br.answer}`,
    ];
  }
  return [
    `${br.total}을 10과 ${br.secondStep}으로 갈라요`,
    `10에서 ${br.take}을 빼면 ${10 - br.take}이에요`,
    `${10 - br.take} + ${br.secondStep} = ${br.answer}`,
  ];
}
