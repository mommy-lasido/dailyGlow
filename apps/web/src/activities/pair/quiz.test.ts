import { describe, expect, it } from 'vitest';
import {
  FAST_MS,
  isFast,
  makeBlankProblem,
  makeDailyProblem,
  makeQuizSet,
  numberOfDay,
  pairKeyOf,
  QUIZ_COUNT,
  TRICKS,
} from './quiz';

function seeded(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

describe('② 빈칸 채우기', () => {
  it('어느 단계든 식의 빈칸을 채우면 맞는다', () => {
    for (const level of ['five', 'ten', 'big'] as const) {
      for (let i = 0; i < 200; i += 1) {
        const p = makeBlankProblem(level, seeded(i + 1));
        const [, left, right] = p.question.match(/(\d+) \+ □ = (\d+)/)!;
        expect(Number(left) + p.answer).toBe(Number(right));
      }
    }
  });

  it('5 단계는 5만 묻는다', () => {
    // 영숙님이 짚었다 — "빈칸 채우기는 시윤이가 하기 어려울 것 같은데." 늘
    // 10을 물어서였다. 시윤이는 아직 10 가르기가 안 된다.
    for (let i = 0; i < 200; i += 1) {
      const p = makeBlankProblem('five', seeded(i + 1));
      expect(p.question).toContain('= 5');
      expect(p.answer).toBeGreaterThan(0);
      expect(p.answer).toBeLessThan(5);
    }
  });

  it('5·10 단계는 그림틀을 함께 준다', () => {
    // 식만 보여 주면 세어 볼 데가 없다. 아는 쪽을 그림으로 채워 준다.
    const five = makeBlankProblem('five', seeded(1));
    expect(five.frame).toEqual({ total: 5, known: 5 - five.answer });

    const ten = makeBlankProblem('ten', seeded(2));
    expect(ten.frame).toEqual({ total: 10, known: 10 - ten.answer });
  });

  it('두 자리 수 단계에는 그림틀이 없다', () => {
    // 30칸짜리 틀은 세는 데 더 오래 걸려서 도움이 되지 않는다.
    expect(makeBlankProblem('big', seeded(3)).frame).toBeUndefined();
  });

  it('두 자리 수로 넓혀도 묻는 것은 10 만들기다', () => {
    // 27 + □ = 30 — 십의 자리는 그대로고 일의 자리만 10을 만든다.
    for (let i = 0; i < 200; i += 1) {
      const p = makeBlankProblem('big', seeded(i + 3));
      const [, , right] = p.question.match(/(\d+) \+ □ = (\d+)/)!;
      expect(Number(right) % 10).toBe(0);
      expect(p.answer).toBeLessThan(10);
    }
  });

  it('두 자리 수여도 짝 이름은 10 만들기로 남는다', () => {
    // 기록에서 "3↔7" 하나로 모여야 어디가 약한지 보인다.
    const p = makeBlankProblem('big', seeded(5));
    expect(p.pairKey).toMatch(/^10:\d+-\d+$/);
  });

  it('힌트에 답이 적혀 있지 않다', () => {
    for (const level of ['five', 'ten'] as const) {
      for (let i = 0; i < 200; i += 1) {
        const p = makeBlankProblem(level, seeded(i + 7));
        expect(new RegExp(`(^|[^0-9])${p.answer}([^0-9]|$)`).test(p.hint)).toBe(false);
      }
    }
  });
});

describe('⑤ 오늘의 숫자', () => {
  it('같은 날에는 같은 수가 나온다', () => {
    const day = new Date(2026, 10, 7);
    expect(numberOfDay(day)).toBe(numberOfDay(day));
  });

  it('날이 바뀌면 수가 바뀐다', () => {
    const seen = new Set<number>();
    for (let d = 1; d <= 28; d += 1) seen.add(numberOfDay(new Date(2026, 10, d)));
    expect(seen.size).toBeGreaterThan(3);
  });

  it('3에서 9 사이의 수만 고른다', () => {
    // 1·2 는 요령을 쓸 것이 없어 하루를 파고들 거리가 못 된다.
    for (let d = 1; d <= 60; d += 1) {
      const n = numberOfDay(new Date(2026, 0, d));
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(9);
    }
  });

  it('수마다 요령이 있다', () => {
    for (let n = 1; n <= 9; n += 1) {
      expect(TRICKS[n]!.length).toBeGreaterThan(5);
    }
    // 영숙님이 짚어 준 것 — "+9는 10 더하고 1 빼기".
    expect(TRICKS[9]).toContain('10');
    expect(TRICKS[9]).toContain('1');
  });

  it('하루 안에는 같은 수만 더한다', () => {
    for (let i = 0; i < 100; i += 1) {
      const p = makeDailyProblem(9, false, seeded(i + 1));
      expect(p.question).toContain('+ 9');
      expect(p.pairKey).toBe('+9');
    }
  });

  it('답이 맞다', () => {
    for (const big of [false, true]) {
      for (let i = 0; i < 200; i += 1) {
        const p = makeDailyProblem(7, big, seeded(i + 1));
        const [, a, n] = p.question.match(/(\d+) \+ (\d+)/)!;
        expect(Number(a) + Number(n)).toBe(p.answer);
      }
    }
  });
});

describe('짝 이름', () => {
  it('3↔7 과 7↔3 은 같은 짝이다', () => {
    // 기록에서 하나로 모여야 "3↔7에서만 느림" 을 볼 수 있다.
    expect(pairKeyOf(10, 3)).toBe(pairKeyOf(10, 7));
    expect(pairKeyOf(10, 3)).toBe('10:3-7');
  });

  it('5의 짝과 10의 짝을 섞지 않는다', () => {
    expect(pairKeyOf(5, 2)).not.toBe(pairKeyOf(10, 2));
  });
});

describe('한 판', () => {
  it('열 문제를 낸다', () => {
    expect(
      makeQuizSet({ mode: 'blank', blankLevel: 'ten', big: false, dayNumber: 9 }),
    ).toHaveLength(QUIZ_COUNT);
  });

  it('같은 짝이 잇따라 나오지 않는다', () => {
    // 바로 앞에 본 것이 또 나오면 기억이 아니라 잔상으로 맞힌다.
    for (let i = 0; i < 100; i += 1) {
      const set = makeQuizSet(
        { mode: 'blank', blankLevel: 'ten', big: false, dayNumber: 9 },
        QUIZ_COUNT,
        seeded(i + 1),
      );
      for (let j = 1; j < set.length; j += 1) {
        expect(set[j]!.pairKey).not.toBe(set[j - 1]!.pairKey);
      }
    }
  });
});

describe('빠르기', () => {
  it('3초 안이면 아는 것으로 본다', () => {
    expect(isFast(1200)).toBe(true);
    expect(isFast(FAST_MS)).toBe(true);
    expect(isFast(FAST_MS + 1)).toBe(false);
  });
});
