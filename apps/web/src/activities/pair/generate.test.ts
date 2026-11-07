import { describe, expect, it } from 'vitest';
import { isPair, makeRound, PAIRS_PER_ROUND, type PairTarget } from './generate';

/** 늘 같은 차례를 내주는 난수. */
function seeded(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

describe('짝 찾기 판 만들기', () => {
  it('카드가 모두 짝을 이룬다', () => {
    // 짝이 없는 카드가 하나라도 있으면 판을 끝낼 수 없다.
    for (const target of [5, 10] as PairTarget[]) {
      for (let i = 0; i < 200; i += 1) {
        const round = makeRound(target, seeded(i + target));
        expect(round.cards).toHaveLength(PAIRS_PER_ROUND * 2);

        // 모든 카드가 짝을 하나씩 갖는다 — 그리디로 다 짝지어지는지 본다.
        const left = [...round.cards];
        let pairs = 0;
        while (left.length > 0) {
          const a = left.shift()!;
          const at = left.findIndex((b) => a.value + b.value === target);
          expect(at).toBeGreaterThanOrEqual(0);
          left.splice(at, 1);
          pairs += 1;
        }
        expect(pairs).toBe(PAIRS_PER_ROUND);
      }
    }
  });

  it('0이 들어가지 않는다', () => {
    // "0과 10" 은 가르기 연습이 되지 않는다.
    for (const target of [5, 10] as PairTarget[]) {
      for (let i = 0; i < 100; i += 1) {
        for (const card of makeRound(target, seeded(i + 3)).cards) {
          expect(card.value).toBeGreaterThan(0);
          expect(card.value).toBeLessThan(target);
        }
      }
    }
  });

  it('카드마다 이름이 다르다', () => {
    // 같은 수가 여러 장 있어도 서로 섞이지 않아야 한다.
    for (let i = 0; i < 100; i += 1) {
      const round = makeRound(10, seeded(i + 1));
      expect(new Set(round.cards.map((c) => c.id)).size).toBe(round.cards.length);
    }
  });

  it('10 만들기는 여러 가지 짝이 나온다', () => {
    // 3+7 만 다섯 번 나오면 한 번 맞힌 아이가 나머지를 생각 없이 맞힌다.
    const seen = new Set<string>();
    for (let i = 0; i < 100; i += 1) {
      for (const card of makeRound(10, seeded(i + 1)).cards) {
        seen.add(String(Math.min(card.value, 10 - card.value)));
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });

  it('판마다 카드 차례가 달라진다', () => {
    const orders = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      orders.add(makeRound(10, seeded(i + 1)).cards.map((c) => c.value).join(','));
    }
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('isPair', () => {
  it('더해서 목표가 되면 짝이다', () => {
    expect(isPair({ value: 3, id: 'a' }, { value: 7, id: 'b' }, 10)).toBe(true);
    expect(isPair({ value: 2, id: 'a' }, { value: 3, id: 'b' }, 5)).toBe(true);
  });

  it('안 되면 짝이 아니다', () => {
    expect(isPair({ value: 3, id: 'a' }, { value: 5, id: 'b' }, 10)).toBe(false);
  });

  it('같은 카드를 두 번 누른 것은 짝이 아니다', () => {
    // 5 만들기에서 한 장을 두 번 누르면 2+2=4 라 어차피 안 되지만,
    // 10 만들기에서 5 를 두 번 누르면 10 이 되어 버린다.
    expect(isPair({ value: 5, id: 'x' }, { value: 5, id: 'x' }, 10)).toBe(false);
    expect(isPair({ value: 5, id: 'x' }, { value: 5, id: 'y' }, 10)).toBe(true);
  });
});
