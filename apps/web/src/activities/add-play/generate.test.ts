import { describe, expect, it } from 'vitest';
import {
  ADD_SETTINGS,
  addHint,
  equationOf,
  makeAddProblem,
  makeAddSet,
  PROBLEM_COUNT,
  showsIcons,
  toSubtraction,
  usesTenFrame,
  type AddSetting,
} from './generate';

const ALL = ADD_SETTINGS.map((s) => s.setting);

/** 늘 같은 차례를 내주는 난수 — 같은 문제를 두고 따져볼 수 있게. */
function seeded(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

describe('단계', () => {
  it('열네 단계가 차례대로 있다', () => {
    // 기탄 + IXL + 2022 교육과정이 가리키는 공통된 차례다.
    // 13·14 는 쪼개는 과정을 보여주는 단계 — 영숙님이 짜 주었다.
    expect(ALL).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  });

  it('단계마다 이름과 설명이 있다', () => {
    for (const level of ADD_SETTINGS) {
      expect(level.name.length).toBeGreaterThan(1);
      expect(level.desc.length).toBeGreaterThan(3);
    }
  });

  it('세는 그림은 8단계까지만 쓴다', () => {
    // 세어서 푸는 버릇이 남으면 받아올림으로 넘어가지 못한다.
    expect(showsIcons(3)).toBe(true);
    expect(showsIcons(8)).toBe(true);
    expect(showsIcons(9)).toBe(false);
    expect(showsIcons(10)).toBe(false);
  });

  it('가르기와 10을 넘나드는 단계에서 십틀을 쓴다', () => {
    expect(usesTenFrame(4)).toBe(true);
    expect(usesTenFrame(5)).toBe(true);
    expect(usesTenFrame(9)).toBe(true);
    expect(usesTenFrame(10)).toBe(true);
    expect(usesTenFrame(1)).toBe(false);
  });

  it('짝 찾기에는 십틀을 쓰지 않는다', () => {
    // 이미 아는 아이가 빠르게 되뇌는 자리다. 세기 시작하면 느려진다.
    expect(usesTenFrame(12)).toBe(false);
  });
});

describe('문제 만들기', () => {
  it('모든 단계에서 답이 맞다', () => {
    for (const setting of ALL) {
      for (let i = 0; i < 200; i += 1) {
        const p = makeAddProblem(setting, seeded(i + setting * 97));
        if (p.shape === 'add') expect(p.a + p.b).toBe(p.answer);
        if (p.shape === 'sub') expect(p.a - p.b).toBe(p.answer);
        // 가르기는 전체가 10이 아닐 수도 있다 — 5까지 가르기, 짝 찾기.
        if (p.shape === 'split') expect(p.b + p.answer).toBe(p.a);
        if (p.shape === 'missing') expect(p.a + p.answer).toBe(p.b);
      }
    }
  });

  it('답이 0보다 작아지지 않는다', () => {
    for (const setting of ALL) {
      for (let i = 0; i < 200; i += 1) {
        expect(makeAddProblem(setting, seeded(i + 7)).answer).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('보기는 셋이고 정답이 하나만 들어 있다', () => {
    for (const setting of ALL) {
      for (let i = 0; i < 100; i += 1) {
        const p = makeAddProblem(setting, seeded(i + setting * 31));
        expect(p.choices).toHaveLength(3);
        expect(new Set(p.choices).size).toBe(3);
        expect(p.choices.filter((c) => c === p.answer)).toHaveLength(1);
      }
    }
  });

  it('오답이 정답에서 멀지 않다', () => {
    // 엉뚱하게 먼 수를 섞으면 셈을 안 해도 어림으로 답이 보인다.
    for (const setting of ALL) {
      for (let i = 0; i < 100; i += 1) {
        const p = makeAddProblem(setting, seeded(i + 13));
        for (const c of p.choices) {
          expect(Math.abs(c - p.answer)).toBeLessThanOrEqual(5);
        }
      }
    }
  });
});

describe('가르기 — 작은 수부터', () => {
  it('4단계는 5까지만 가른다', () => {
    // 영숙님이 알려주었다 — "시윤이는 지금 가르기에서 10까지는 안 됨."
    // 5를 가를 줄 알아야 10을 가를 수 있다.
    for (let i = 0; i < 200; i += 1) {
      const p = makeAddProblem(4, seeded(i + 1));
      expect(p.shape).toBe('split');
      expect(p.a).toBeLessThanOrEqual(5);
      expect(p.a).toBeGreaterThanOrEqual(3);
      expect(p.b + p.answer).toBe(p.a);
    }
  });

  it('4단계는 5만 반복하지 않는다', () => {
    // 5만 나오면 아이가 답을 외워 버리고 가르기가 무엇인지는 모른다.
    const totals = new Set<number>();
    for (let i = 0; i < 200; i += 1) totals.add(makeAddProblem(4, seeded(i + 1)).a);
    expect(totals.size).toBeGreaterThan(1);
  });

  it('5단계는 10 가르기다', () => {
    // 받아올림의 뿌리. 기탄의 "10의 보수", IXL 의 number bonds.
    for (let i = 0; i < 100; i += 1) {
      const p = makeAddProblem(5, seeded(i + 1));
      expect(p.shape).toBe('split');
      expect(p.a).toBe(10);
      expect(p.b + p.answer).toBe(10);
      expect(p.tenFrame).toBe(true);
    }
  });

  it('12단계 짝 찾기는 5와 10을 섞는다', () => {
    // 라윤이 자리. 받아올림은 5와 10의 짝이 생각하지 않고 나와야 빨라진다.
    const totals = new Set<number>();
    for (let i = 0; i < 300; i += 1) {
      const p = makeAddProblem(12, seeded(i + 1));
      expect(p.shape).toBe('split');
      expect(p.b + p.answer).toBe(p.a);
      totals.add(p.a);
    }
    expect([...totals].sort((a, b) => a - b)).toEqual([5, 10]);
  });
});

describe('나머지 단계', () => {
  it('6단계는 같은 수끼리다', () => {
    for (let i = 0; i < 100; i += 1) {
      const p = makeAddProblem(6, seeded(i + 1));
      expect(p.a).toBe(p.b);
    }
  });

  it('7단계는 같은 수보다 하나 더다', () => {
    for (let i = 0; i < 100; i += 1) {
      const p = makeAddProblem(7, seeded(i + 1));
      expect(Math.abs(p.a - p.b)).toBe(1);
    }
  });

  it('9단계는 반드시 10을 넘는다', () => {
    // 10을 만들려면 둘째 수를 쪼개야 하게 만든다. 받아올림의 전부가 여기 있다.
    for (let i = 0; i < 200; i += 1) {
      const p = makeAddProblem(9, seeded(i + 1));
      expect(p.a + p.b).toBeGreaterThan(10);
      expect(p.a).toBeGreaterThanOrEqual(7);
    }
  });

  it('8단계는 10을 넘지 않는다', () => {
    for (let i = 0; i < 200; i += 1) {
      expect(makeAddProblem(8, seeded(i + 1)).answer).toBeLessThanOrEqual(10);
    }
  });
});

describe('뺄셈 — 덧셈의 거꾸로', () => {
  it('더한 것을 되돌린다', () => {
    // IXL 의 related facts, 교육과정 [2수01-07] 의 자리다.
    for (let i = 0; i < 200; i += 1) {
      const add = makeAddProblem(7, seeded(i + 1));
      const sub = toSubtraction(add, seeded(i + 5));
      if (sub.shape !== 'sub') continue;
      // 뺄셈의 첫 수는 덧셈의 답이고, 빼는 수는 더했던 둘 중 하나다.
      expect(sub.a).toBe(add.answer);
      expect([add.a, add.b]).toContain(sub.b);
      expect(sub.answer).toBe(sub.a - sub.b);
    }
  });

  it('가르기와 빈칸은 이미 거꾸로라 그대로 둔다', () => {
    const split = makeAddProblem(4, seeded(3));
    expect(toSubtraction(split, seeded(9))).toEqual(split);
    const missing = makeAddProblem(11, seeded(3));
    expect(toSubtraction(missing, seeded(9))).toEqual(missing);
  });

  it('1~4단계에는 빼기를 섞지 않는다', () => {
    // 더하기가 익지 않았는데 빼기를 섞으면 두 가지를 한꺼번에 배우게 된다.
    for (const setting of [1, 2, 3, 4] as AddSetting[]) {
      for (let i = 0; i < 50; i += 1) {
        for (const p of makeAddSet(setting, PROBLEM_COUNT, seeded(i + 1))) {
          expect(p.shape).not.toBe('sub');
        }
      }
    }
  });

  it('5단계부터는 빼기가 섞여 나온다', () => {
    const shapes = new Set<string>();
    for (let i = 0; i < 100; i += 1) {
      for (const p of makeAddSet(8, PROBLEM_COUNT, seeded(i + 1))) shapes.add(p.shape);
    }
    expect(shapes.has('sub')).toBe(true);
    expect(shapes.has('add')).toBe(true);
  });
});

describe('equationOf', () => {
  it('생김새마다 다르게 적는다', () => {
    expect(equationOf({ ...base(), shape: 'add', a: 3, b: 2 })).toBe('3 + 2 = ?');
    expect(equationOf({ ...base(), shape: 'sub', a: 5, b: 2 })).toBe('5 - 2 = ?');
    expect(equationOf({ ...base(), shape: 'split', a: 10, b: 7 })).toBe('10은 7과 ?');
    // 가르기는 10이 아닐 수도 있다 — 5까지 가르기.
    expect(equationOf({ ...base(), shape: 'split', a: 5, b: 2 })).toBe('5은 2과 ?');
    expect(equationOf({ ...base(), shape: 'missing', a: 7, b: 10 })).toBe('7 + ? = 10');
  });
});

describe('addHint', () => {
  it('답을 알려주지 않고 생각할 길만 짚어 준다', () => {
    for (const setting of ALL) {
      for (let i = 0; i < 50; i += 1) {
        const p = makeAddProblem(setting, seeded(i + setting));
        const hint = addHint(p);
        expect(hint.length).toBeGreaterThan(5);
        // 힌트 안에 답이 그대로 적혀 있으면 생각할 일이 없어진다.
        expect(new RegExp(`(^|[^0-9])${p.answer}([^0-9]|$)`).test(hint)).toBe(false);
      }
    }
  });

  it('10을 넘는 덧셈에는 10 만들기를 짚어 준다', () => {
    const hint = addHint({ ...base(), shape: 'add', a: 8, b: 5, answer: 13 });
    expect(hint).toContain('10');
  });

  it('같은 수끼리는 두 번 세라고 한다', () => {
    expect(addHint({ ...base(), shape: 'add', a: 6, b: 6, answer: 12 })).toContain('두 번');
  });
});

function base() {
  return {
    a: 1,
    b: 1,
    answer: 2,
    shape: 'add' as const,
    icon: '⭐',
    tenFrame: false,
    choices: [1, 2, 3],
  };
}
