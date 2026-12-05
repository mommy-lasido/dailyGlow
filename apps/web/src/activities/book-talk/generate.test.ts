import { describe, expect, it } from 'vitest';
import { TALK_CARDS, TALK_LEVELS, STARTERS, readRate } from './content';
import { bookKey, cardId, drawCard, freshOf, poolOf, startLevel } from './generate';

function seeded(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

describe('카드 자료', () => {
  it('영숙님이 고른 51장이 그대로 있다', () => {
    expect(TALK_CARDS).toHaveLength(51);
  });

  it('다섯 단계가 모두 질문을 가지고 있다', () => {
    // 아이가 고를 수 있는 단계인데 빈칸이면 "Pick a card" 가 아무것도 안 낸다.
    for (const lv of TALK_LEVELS) {
      expect(poolOf(lv.level).length).toBeGreaterThan(0);
    }
  });

  it('단계마다 말문 틔우기 틀이 있다', () => {
    for (const lv of TALK_LEVELS) {
      expect((STARTERS[lv.level] ?? []).length).toBeGreaterThan(0);
    }
  });

  it('틀은 답을 알려 주지 않는다 — 채울 자리를 남긴다', () => {
    for (const list of Object.values(STARTERS)) {
      for (const s of list) expect(s).toContain('___');
    }
  });

  it('질문은 영어로만 적는다', () => {
    // 영숙님이 영어 활동에 정해 둔 규칙 — 한국어로 거들지 않는다.
    for (const c of TALK_CARDS) expect(c.q).not.toMatch(/[가-힣]/);
    for (const lv of TALK_LEVELS) {
      expect(lv.name).not.toMatch(/[가-힣]/);
      expect(lv.about).not.toMatch(/[가-힣]/);
    }
  });

  it('카드 이름이 겹치지 않는다', () => {
    // 겹치면 "이미 한 질문" 을 엉뚱하게 가린다.
    const ids = TALK_CARDS.map(cardId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('낮은 단계는 천천히 읽어 준다', () => {
    expect(readRate(1)).toBeLessThan(readRate(3));
  });
});

describe('단계는 사다리 하나다', () => {
  // 영숙님이 바로잡았다 — "시윤이 단계가 오르면 지금 라윤이 난이도의 질문으로
  // 넘어가야 하고 도윤이는 처음부터 시작해야 하고 그런 거거든."

  it('아이 이름이 아니라 단계로 가른다', () => {
    // 덱이 없다. 단계만 있다. 셋이 같은 사다리를 오른다.
    expect(TALK_LEVELS.map((l) => l.level)).toEqual([1, 2, 3, 4, 5]);
  });

  it('처음 들어오면 읽기 수준에 맞는 자리에 선다', () => {
    expect(startLevel('pre_reader')).toBe(1);
    expect(startLevel('fluent')).toBe(3);
    expect(startLevel(null)).toBe(2);
  });

  it('어느 아이든 다섯 단계를 다 고를 수 있다', () => {
    // "본인이 더 높은 수준의 문제를 풀고 싶다는 도전을 하면 보여 줄 수 있는
    // 거니까" — 앱이 막지 않는다.
    for (const lv of TALK_LEVELS) expect(poolOf(lv.level).length).toBeGreaterThan(0);
  });
});

describe('카드 뽑기', () => {
  it('고른 단계의 카드만 나온다', () => {
    for (let i = 0; i < 100; i += 1) {
      const c = drawCard(poolOf(4), [], seeded(i + 1));
      expect(c!.level).toBe(4);
    }
  });

  it('이 책으로 이미 한 질문은 비켜 간다', () => {
    const pool = poolOf(1);
    const done = pool.slice(0, pool.length - 1).map(cardId);
    for (let i = 0; i < 50; i += 1) {
      expect(cardId(drawCard(pool, done, seeded(i + 1))!)).toBe(cardId(pool.at(-1)!));
    }
  });

  it('다 했어도 멈추지 않는다', () => {
    // 더 하고 싶어 하는 아이를 "오늘은 끝" 으로 막을 까닭이 없다.
    const pool = poolOf(5);
    expect(drawCard(pool, pool.map(cardId), seeded(1))).not.toBeNull();
  });

  it('"다른 카드" 를 누르면 다른 것이 나온다', () => {
    const pool = poolOf(4);
    for (let i = 0; i < 100; i += 1) {
      const first = pool[0]!;
      expect(drawCard(pool, [], seeded(i + 1), first)).not.toBe(first);
    }
  });

  it('남은 카드를 셀 수 있다', () => {
    const pool = poolOf(2);
    expect(freshOf(pool, [cardId(pool[0]!)])).toHaveLength(pool.length - 1);
  });
});

describe('책 이름', () => {
  it('대소문자와 빈칸이 달라도 같은 책으로 본다', () => {
    // 아니면 "안 해 본 카드" 세는 것이 어긋난다.
    expect(bookKey('Frog and Toad')).toBe(bookKey('  frog  and toad '));
  });
});

describe('카드 뽑기를 막지 않는다', () => {
  it('책 제목이 없어도 뽑을 수 있다', () => {
    // 영숙님이 눌러 보고 알려 주었다 — "지금 pick a card를 클릭하면 안되는데."
    // 제목을 쳐야 뽑히게 막아 두었던 것이 잘못이었다. 원본 앱도 막지 않는다.
    expect(drawCard(poolOf(3), [], seeded(1))).not.toBeNull();
  });
});
