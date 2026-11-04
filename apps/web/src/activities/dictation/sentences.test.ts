import { describe, expect, it } from 'vitest';
import { minStageFor } from '@dailyglow/utils';
import {
  buildSentences,
  buildSpellingSentences,
  countPossible,
  countSpellingPossible,
} from './sentences';

/** 늘 같은 차례를 내주는 난수. */
function seeded(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

describe('문장 조립', () => {
  it('미리 써 둔 서른 개보다 훨씬 많이 만들 수 있다', () => {
    // 라윤이는 받아쓰기를 계속해야 하므로 서른 개는 금방 다 돈다.
    expect(countPossible()).toBeGreaterThan(300);
    expect(countSpellingPossible()).toBeGreaterThan(50);
  });

  it('아이가 배운 글자로만 이루어진 문장만 낸다', () => {
    // 읽지 못하는 글자가 든 문장을 받아쓰는 것은 소리를 그림으로 옮기는 일이다.
    for (const stage of [14, 22, 30, 35]) {
      for (const sentence of buildSentences(stage, 200, seeded(stage))) {
        const need = minStageFor(sentence);
        expect(need).not.toBeNull();
        expect(need!).toBeLessThanOrEqual(stage);
      }
    }
  });

  it('단계가 올라가면 낼 수 있는 문장이 늘어난다', () => {
    const counts = [14, 22, 30, 35].map((s) => buildSentences(s, 600, seeded(7)).length);
    for (let i = 1; i < counts.length; i += 1) {
      expect(counts[i]!).toBeGreaterThanOrEqual(counts[i - 1]!);
    }
    // 35단계에서는 적어도 이백 개는 나온다.
    expect(counts[counts.length - 1]!).toBeGreaterThan(200);
  });

  it('같은 문장이 두 번 나오지 않는다', () => {
    const list = buildSentences(35, 300, seeded(3));
    expect(new Set(list).size).toBe(list.length);
  });

  it('문장마다 띄어쓰기가 있다', () => {
    // 받아쓰기에서 띄어쓰기도 함께 본다.
    for (const sentence of buildSentences(35, 100, seeded(11))) {
      expect(sentence).toContain(' ');
    }
  });

  it('말이 어그러지지 않는다 — 무엇을·어떻게가 통째로 붙어 있다', () => {
    // 목적어와 서술어를 따로 뽑으면 "나는 공을 해요" 같은 말이 나온다.
    const list = buildSentences(35, 400, seeded(5));
    const 어그러진말 = [
      '공을 해요',
      '줄넘기를 차요',
      '그네를 차요',
      '이야기를 불러줘요',
      '노래를 들려줘요',
      '책을 먹',
      '도토리를 마셔',
    ];
    for (const sentence of list) {
      for (const bad of 어그러진말) {
        expect(sentence).not.toContain(bad);
      }
    }
  });

  it('맞춤법 문장에는 걸리는 자리가 들어 있다', () => {
    const list = buildSpellingSentences(200, seeded(9));
    // 맞춤법이 걸리는 자리들 — 받침·띄어쓰기·소리가 같은 말.
    const 자리 = ['안 ', '않', '되었', '됐', '바라', '할 수', '갈 수', '지 ', '께서', '것', '며칠', '맑', '따뜻', '시원'];
    for (const sentence of list) {
      expect(자리.some((p) => sentence.includes(p))).toBe(true);
    }
  });

  it('맞춤법 문장도 같은 것이 두 번 나오지 않는다', () => {
    const list = buildSpellingSentences(80, seeded(13));
    expect(new Set(list).size).toBe(list.length);
  });

  it('문장 끝이 제대로 맺힌다', () => {
    for (const sentence of [...buildSentences(35, 100, seeded(17)), ...buildSpellingSentences(80, seeded(19))]) {
      expect(sentence.trim()).toBe(sentence);
      expect(sentence).not.toContain('  ');
      expect(/[요다까]$|\?$/.test(sentence)).toBe(true);
    }
  });
});
