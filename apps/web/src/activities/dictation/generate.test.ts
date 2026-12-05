import { describe, expect, it } from 'vitest';
import { sourceFor } from '@/activities/worksheet/generate';
import {
  countFor,
  DICTATION_OPTIONS,
  isRuled,
  labelOf,
  makeDictation,
  optionsForStage,
} from './generate';

describe('받아쓰기 갈래', () => {
  it('글자 한 자는 받아쓰기로 내지 않는다', () => {
    // 낱자('ㄱ')는 불러 주면 "기역" 으로 읽혀 쓸 것과 어긋난다.
    //
    // 글자 하나('가')도 빼기로 했다. 영숙님이 정했다 — "그냥 가갸거겨 같은
    // 단순 자음모음은 빼자. 그냥 단어로 받아쓰기를 시작하는걸로 하자."
    // ㅏ/ㅑ, ㅓ/ㅕ 가 귀로 갈라지지 않아 무엇을 덧붙여도 그 덧붙인 것이 짐이
    // 된다. 빼도 잃는 것이 없다 — '나무'를 받아쓰면 나와 무를 둘 다 쓴다.
    const kinds = DICTATION_OPTIONS.map((o) => o.kind);
    expect(kinds).not.toContain('letter');
    expect(kinds).not.toContain('consonant');
    expect(kinds).not.toContain('vowel');
  });

  it('글자 하나부터 시작한다 — 진짜 기초', () => {
    // 2단계는 아직 받아쓸 낱말이 없다. 3단계부터 열린다.
    expect(optionsForStage(2).map((o) => o.kind)).toEqual([]);
    expect(optionsForStage(3).map((o) => o.kind)).toEqual(['word']);
  });

  it('맞춤법 받아쓰기는 학년으로 연다 — 한글 단계가 아니라', () => {
    // 한글을 다 뗀 뒤의 일이다. 시윤이(미취학)에게는 안 보이고
    // 라윤이(초3)에게는 보인다.
    expect(optionsForStage(35, 0).map((o) => o.kind)).not.toContain('spelling');
    expect(optionsForStage(35, 3).map((o) => o.kind)).toContain('spelling');
    expect(optionsForStage(1, 3).map((o) => o.kind)).toContain('spelling');
  });

  it('1단계에는 아직 받아쓸 것이 없다', () => {
    // 자음·모음만 아는 아이에게 낼 것이 없다.
    expect(optionsForStage(1)).toHaveLength(0);
  });

  it('낱말은 3단계부터, 문장은 14단계부터 열린다', () => {
    // 2단계까지는 받아쓸 낱말이 없고, 3단계에 오이·우유·여우가 생긴다.
    expect(optionsForStage(2).map((o) => o.kind)).not.toContain('word');
    expect(optionsForStage(3).map((o) => o.kind)).toContain('word');
    expect(optionsForStage(13).map((o) => o.kind)).not.toContain('sentence');
    expect(optionsForStage(14).map((o) => o.kind)).toContain('sentence');
  });

  it('문장까지 열리면 두 갈래가 나온다', () => {
    expect(optionsForStage(22).map((o) => o.kind)).toEqual(['word', 'sentence']);
  });

  it('문장과 맞춤법은 칸이 아니라 줄에 쓴다', () => {
    // 칸에 가두면 띄어쓰기가 사라진다.
    expect(isRuled('spelling')).toBe(true);
    expect(isRuled('sentence')).toBe(true);
    expect(isRuled('word')).toBe(false);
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
    const rows = makeDictation('word', 5);
    expect(rows.length).toBeLessThanOrEqual(countFor('word'));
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

  it('맞춤법 받아쓰기는 빈칸이 아니라 완성된 문장을 낸다', () => {
    // 보기를 고르는 것이 아니라 통째로 쓰는 것이라, 아는 사람만 쓸 수 있다.
    for (const row of makeDictation('spelling', 1)) {
      expect(row.text).not.toContain('___');
      expect(row.text.length).toBeGreaterThan(5);
      // 부를 말과 쓸 글자가 같다 — 들은 그대로 쓰는 것이 문제다.
      expect(row.sound).toBe(row.text);
    }
  });

  it('맞춤법 받아쓰기에 띄어쓰기가 있는 문장이 들어 있다', () => {
    // 띄어쓰기도 여기서 본다.
    const rows = makeDictation('spelling', 1);
    expect(rows.some((r) => r.text.includes(' '))).toBe(true);
  });

  it('낼 때마다 다른 것이 나온다', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      seen.add(makeDictation('word', 22).map((r) => r.text).join('|'));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  // ── 글자는 낱말을 붙여 불러 준다 ────────────────────
  //
  // 영숙님이 짚었다 — "조 죠 가 갸 이런 것들이 다 헷갈리네. 실제로 절반 정도
});

describe('soundsMushy', () => {
  it('어색한 문장은 받아쓰기에 내지 않는다', () => {
    // 맞춤법 탐험대 문장은 빈칸을 고르는 문제로 쓰려고 쓴 것이다. 받아쓰기로
    // 쓰면 그 어색함이 드러난다. 영숙님이 읽고 짚어 준 것들을 뺐다.
    const 뺀것 = [
      '저는 커서 상상력을 계발하고 싶어요.',
      '일찍이부터 서둘러 준비했어요.',
      '저는 오늘 일찍이 일어났어요.',
      '짝꿍이랑 새로 사귀었어요.',
      '날씨가 웬만하면 좋으면 소풍을 가요.',
      '이게 웬 일이니?',
    ];
    for (let i = 0; i < 50; i += 1) {
      for (const row of makeDictation('spelling', 1)) {
        expect(뺀것).not.toContain(row.text);
      }
    }
  });

  it('같은 문장이 두 번 나오지 않는다', () => {
    // '웬' 과 '웬일' 이 같은 문장을 쓰고 있어 띄어쓰기만 다른 짝이 나왔다.
    for (let i = 0; i < 100; i += 1) {
      const rows = makeDictation('spelling', 1);
      expect(new Set(rows.map((r) => r.text)).size).toBe(rows.length);
    }
  });

  it('맞춤법 받아쓰기에는 정답만 나온다', () => {
    // 틀린 쪽을 받아쓰게 하면 아이가 틀린 표기를 익힌다.
    const 틀린표기 = ['웬지', '일찍히', '사겼', '어쨋든', '왠일', '몇일'];
    for (let i = 0; i < 100; i += 1) {
      for (const row of makeDictation('spelling', 1)) {
        for (const bad of 틀린표기) {
          expect(row.text).not.toContain(bad);
        }
      }
    }
  });
});
