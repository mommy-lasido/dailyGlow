/**
 * 5·10 짝 찾기.
 *
 * 영숙님이 둘을 한 자리에 두자고 했다 — "시윤이는 그림을 보면서 짝을 찾게
 * 5, 10 연습시키고, 라윤이 단계로 넘어가면 될 것 같은 막연한 생각은 있어."
 *
 * **왜 따로 만드는가.** 더하기 놀이 안의 가르기는 한 문제씩 보기에서 고른다.
 * 그것으로는 **빨라지지 않는다.** 받아올림은 7을 보면 3이 *생각하지 않고*
 * 떠올라야 빨라지는데, 그러려면 짧은 시간에 여러 번 만나야 한다.
 *
 * 그래서 **카드를 늘어놓고 짝을 이어 붙이는** 놀이로 만든다. 한 판에 다섯 쌍을
 * 다 맞추면 끝난다. 틀려도 그 자리에 남으므로 멈추지 않고 이어진다.
 *
 * **두 아이가 같은 놀이를 한다.** 다른 것은 카드에 무엇이 적혀 있는지뿐이다.
 *   - 시윤이 — 그림(●●●)과 숫자를 함께. 세어서 찾는다
 *   - 라윤이 — 숫자만. 외워서 찾는다
 */

/** 무엇을 만들어야 하는가. */
export type PairTarget = 5 | 10;

export interface PairCard {
  /** 카드에 적힌 수 */
  value: number;
  /** 카드를 가리키는 이름. 같은 수가 둘 있어도 섞이지 않게. */
  id: string;
}

export interface PairRound {
  target: PairTarget;
  /** 섞어 놓은 카드들. 둘씩 짝지으면 target 이 된다. */
  cards: PairCard[];
}

/** 한 판에 맞출 짝의 수. */
export const PAIRS_PER_ROUND = 5;

function shuffle<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * 한 판을 만든다.
 *
 * **같은 짝이 두 번 나오지 않는다.** 3+7 을 두 번 내면 한 번 맞힌 아이가
 * 나머지를 생각 없이 맞춘다.
 *
 * 10을 만들 때는 1+9 부터 9+1 까지 아홉 가지가 있지만, 3+7 과 7+3 은 같은
 * 짝이므로 실제로는 다섯 가지다(1·2·3·4·5 로 시작하는 것). 5를 만들 때는
 * 두 가지뿐이라 짝을 두 벌 낸다.
 */
export function makeRound(
  target: PairTarget,
  rand: () => number = Math.random,
): PairRound {
  /** 가능한 짝 — 작은 수를 앞에 둔다. 1부터 시작해 0은 쓰지 않는다. */
  const pairs: [number, number][] = [];
  for (let a = 1; a * 2 <= target; a += 1) pairs.push([a, target - a]);

  const picked: [number, number][] = [];
  const pool = shuffle(pairs, rand);
  // 짝이 모자라면 한 바퀴 더 돈다 — 5는 두 가지뿐이다.
  while (picked.length < PAIRS_PER_ROUND) {
    for (const pair of pool) {
      if (picked.length >= PAIRS_PER_ROUND) break;
      picked.push(pair);
    }
  }

  const cards: PairCard[] = [];
  picked.forEach(([a, b], i) => {
    cards.push({ value: a, id: `${i}a` });
    cards.push({ value: b, id: `${i}b` });
  });

  return { target, cards: shuffle(cards, rand) };
}

/** 두 카드가 짝인가. */
export function isPair(a: PairCard, b: PairCard, target: PairTarget): boolean {
  return a.id !== b.id && a.value + b.value === target;
}
