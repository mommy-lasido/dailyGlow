import { describe, expect, it } from 'vitest';
import { HINT_WORDS } from './hintWords';
import { sourceFor } from '@/activities/worksheet/generate';
import {
  countFor,
  DICTATION_OPTIONS,
  isRuled,
  labelOf,
  makeDictation,
  optionsForStage,
  soundsAlike,
  soundsMushy,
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

  it('낱말은 5단계부터, 문장은 14단계부터 열린다', () => {
    expect(optionsForStage(4).map((o) => o.kind)).not.toContain('word');
    expect(optionsForStage(5).map((o) => o.kind)).toContain('word');
    expect(optionsForStage(13).map((o) => o.kind)).not.toContain('sentence');
    expect(optionsForStage(14).map((o) => o.kind)).toContain('sentence');
  });

  it('문장까지 열리면 세 갈래가 다 나온다', () => {
    expect(optionsForStage(22).map((o) => o.kind)).toEqual(['letter', 'word', 'sentence']);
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
  // 정답률." 글자 한 자만 읽으면 ㅏ/ㅑ, ㅓ/ㅕ, ㅗ/ㅛ, ㅜ/ㅠ 가 갈라지지 않는다.
  //
  // 전에는 헷갈리는 글자를 **빼는** 것으로 막으려 했지만 그래도 절반이었다.
  // 이제 낱말을 붙여 못 박는다 — "가방의 가".

  it('글자는 낱말을 붙여서 불러 준다', () => {
    for (let i = 0; i < 100; i += 1) {
      for (const row of makeDictation('letter', 22)) {
        expect(row.sound).toMatch(new RegExp(`^.+의 ${row.text}$`));
        // 쓰는 것은 글자 한 자다. 낱말을 쓰라는 것이 아니다.
        expect(row.text).toHaveLength(1);
      }
    }
  });

  it('아이가 이미 배운 낱말을 먼저 쓴다', () => {
    // 영숙님이 짚었다 — "모르는 단어가 나오면 그 단어가 뭔지부터 설명해야 해서
    // 아이가 배워야 하는 게 추가되어서 조금 어려워하더라고."
    //
    // 낱말 읽기에서 이미 배운 말이면 설명할 일이 없다.
    const learned = new Set(sourceFor('word', 22).map((r) => r.text));
    for (let i = 0; i < 200; i += 1) {
      for (const row of makeDictation('letter', 22)) {
        const word = row.sound.replace(`의 ${row.text}`, '');
        // 배운 낱말로 덮을 수 있는 글자인데 엉뚱한 말을 붙이면 안 된다.
        const fromLessons = [...learned].some((w) => w.length > 1 && w.startsWith(row.text));
        if (fromLessons) expect(learned.has(word)).toBe(true);
      }
    }
  });

  it('헷갈리던 짝도 이제 그대로 낸다', () => {
    // 빼는 대신 낱말로 가르므로 더는 숨길 까닭이 없다. 오히려 짝이 둘 다
    // 나와야 아이가 찍지 않고 듣는다.
    const seen = new Set<string>();
    for (let i = 0; i < 400; i += 1) {
      for (const row of makeDictation('letter', 35)) seen.add(row.text);
    }
    for (const letter of ['가', '갸', '거', '겨', '고', '교', '구', '규']) {
      expect(seen.has(letter)).toBe(true);
    }
  });

  it('불러 줄 낱말이 없는 글자는 내지 않는다', () => {
    // 댜·뎌·됴 같은 글자는 쓰이는 말이 없어서 불러 줄 방법이 없다. 읽기
    // 연습지에는 그대로 나온다 — 거기서는 눈으로 보니 헷갈릴 일이 없다.
    for (let i = 0; i < 200; i += 1) {
      for (const row of makeDictation('letter', 35)) {
        expect(HINT_WORDS[row.text]).toBeTruthy();
      }
    }
  });

  it('붙이는 낱말은 그 글자로 시작한다', () => {
    // "사과의 과" 처럼 낱말 가운데 글자를 가리키면 아이가 어디를 말하는지
    // 찾아야 해서 더 어려워진다.
    for (const [letter, word] of Object.entries(HINT_WORDS)) {
      expect(word.startsWith(letter)).toBe(true);
    }
  });
});

describe('soundsAlike', () => {
  it('가운뎃소리가 같고 첫소리가 울리는 소리끼리면 헷갈린다', () => {
    // 기계 목소리로는 ㅇ 과 ㄴ 이 잘 안 갈린다.
    expect(soundsAlike('야', '냐')).toBe(true);
    expect(soundsAlike('여', '녀')).toBe(true);
    expect(soundsAlike('마', '나')).toBe(true);
  });

  it('첫소리가 같고 모음이 반모음 짝이면 헷갈린다', () => {
    expect(soundsAlike('아', '야')).toBe(true);
    expect(soundsAlike('어', '여')).toBe(true);
    expect(soundsAlike('고', '교')).toBe(true);
    expect(soundsAlike('두', '듀')).toBe(true);
  });

  it('또렷이 갈리는 것은 함께 내도 된다', () => {
    expect(soundsAlike('가', '도')).toBe(false);
    expect(soundsAlike('바', '수')).toBe(false);
    // 받침이 다르면 갈린다.
    expect(soundsAlike('아', '안')).toBe(false);
  });

  it('낱말과 문장은 앞뒤 말이 있어 따지지 않는다', () => {
    expect(soundsAlike('나무', '너무')).toBe(false);
  });

});

describe('soundsMushy', () => {
  it('거센소리 + 반모음은 기계가 뭉갠다', () => {
    // 영숙님이 짚었다 — "튜 퍄 펴 같은 글자가 목소리에 따라 뭉개진다."
    expect(soundsMushy('튜')).toBe(true);
    expect(soundsMushy('퍄')).toBe(true);
    expect(soundsMushy('펴')).toBe(true);
    expect(soundsMushy('츄')).toBe(true);
    expect(soundsMushy('켜')).toBe(true);
  });

  it('또렷한 글자는 그대로 낸다', () => {
    expect(soundsMushy('가')).toBe(false);
    expect(soundsMushy('나')).toBe(false);
    expect(soundsMushy('파')).toBe(false);
    expect(soundsMushy('뉴')).toBe(false);
  });

  it('낱말·문장에서는 따지지 않는다', () => {
    // 앞뒤 말이 있어 또렷이 들린다.
    expect(soundsMushy('튜브')).toBe(false);
  });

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
