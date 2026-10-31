import { describe, expect, it } from 'vitest';
import {
  countFor,
  DICTATION_OPTIONS,
  labelOf,
  makeDictation,
  optionsForStage,
} from './generate';
import { sourceFor } from '@/activities/worksheet/generate';

describe('받아쓰기 갈래', () => {
  it('자음·모음 낱자는 받아쓰기로 내지 않는다', () => {
    // 'ㄱ' 을 불러 주면 "기역" 이라고 읽히는데 써야 할 것은 'ㄱ' 한 글자다.
    // 소리와 쓸 것이 어긋나 받아쓰기가 되지 않는다.
    const kinds = DICTATION_OPTIONS.map((o) => o.kind);
    expect(kinds).not.toContain('consonant');
    expect(kinds).not.toContain('vowel');
  });

  it('글자 하나부터 시작한다 — 진짜 기초', () => {
    expect(optionsForStage(2).map((o) => o.kind)).toEqual(['letter']);
  });

  it('1단계에는 아직 받아쓸 것이 없다', () => {
    // 자음·모음만 아는 아이에게 낼 것이 없다.
    expect(optionsForStage(1)).toHaveLength(0);
  });

  it('낱말은 5단계부터, 문장은 14단계부터 열린다', () => {
    expect(optionsForStage(4).map((o) => o.kind)).not.toContain('word');
    expect(optionsForStage(5).map((o) => o.kind)).toContain('word');
    expect(optionsForStage(13).map((o) => o.kind)).not.toContain('sentence');
    expect(optionsForStage(14).map((o) => o.kind)).toContain('sentence');
  });

  it('문장까지 열리면 세 갈래가 다 나온다', () => {
    expect(optionsForStage(22).map((o) => o.kind)).toEqual(['letter', 'word', 'sentence']);
  });

  it('쓰기 연습지와 같은 이름을 쓴다', () => {
    // 두 곳이 어긋나면 아이가 다른 것인 줄 안다.
    expect(labelOf('word')).toBe('낱말 쓰기');
    expect(labelOf('sentence')).toBe('문장 쓰기');
  });
});

describe('makeDictation', () => {
  it('글자·낱말은 열 문제를 낸다', () => {
    expect(makeDictation('word', 22)).toHaveLength(countFor('word'));
    expect(countFor('word')).toBe(10);
  });

  it('문장은 길어서 다섯 문제만 낸다', () => {
    expect(countFor('sentence')).toBe(5);
    expect(makeDictation('sentence', 30)).toHaveLength(5);
  });

  it('한 장 안에서 같은 것이 두 번 나오지 않는다', () => {
    // 억지로 채우면 같은 낱말을 두 번 받아쓰게 된다.
    for (let i = 0; i < 50; i += 1) {
      const rows = makeDictation('word', 22);
      expect(new Set(rows.map((r) => r.text)).size).toBe(rows.length);
    }
  });

  it('낼 것이 모자라면 있는 만큼만 낸다', () => {
    const rows = makeDictation('letter', 2);
    expect(rows.length).toBeLessThanOrEqual(countFor('letter'));
    expect(rows.length).toBeGreaterThan(0);
  });

  it('아이가 읽을 수 있는 것만 불러 준다', () => {
    // 읽지 못하는 낱말을 받아쓰는 것은 소리를 그림으로 옮기는 일일 뿐이다.
    const stage = 22;
    const canRead = new Set(sourceFor('word', stage).map((r) => r.text));
    for (const row of makeDictation('word', stage)) {
      expect(canRead.has(row.text)).toBe(true);
    }
  });

  it('부를 말과 쓸 글자가 둘 다 있다', () => {
    for (const row of makeDictation('word', 22)) {
      expect(row.text.length).toBeGreaterThan(0);
      expect(row.sound.length).toBeGreaterThan(0);
    }
  });

  it('낼 때마다 다른 것이 나온다', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      seen.add(makeDictation('word', 22).map((r) => r.text).join('|'));
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});
