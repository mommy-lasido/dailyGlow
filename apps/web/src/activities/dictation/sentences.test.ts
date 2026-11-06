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
    // 맞춤법이 걸리는 자리들 — 2022 개정 교육과정 3~4학년군 기준을 따른다.
    //   [4국04-04] 높임 표현 · 지시·접속 표현
    //   (신설) 단어와 문장의 정확한 표기와 사용
    const 자리 = [
      '안 ', '않', '되었', '됐', '돼', '바라',
      '할 수', '갈 수', '지 ', '것', '명 ', '그루', '마리',
      '께', '께서', '드렸', '여쭈', '말씀',
      '그래서', '그러나', '그런데',
      '며칠', '맑', '따뜻', '흐려', '시원', '불어',
      '같이', '함께', '굳이', '깊이', '많이', '빨리', '천천히',
      '깨뜨', '밟', '넘겼',
      '크고', '먹고', '덥고',
    ];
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

  it('어순이 어긋나지 않는다', () => {
    // 영숙님이 어순을 검토해 달라고 해서 자동으로 검사한다.
    //   - 까닭(목이 말라서)은 맨 앞에 올 수 없다 — 누가 그런지 흐려진다
    //   - 어떻게(조용히)는 맨 앞에 올 수 없다 — 주어를 꾸미는 것처럼 읽힌다
    //   - 어떻게는 서술어 바로 앞이어야 한다 — "훨훨 하늘로 날아가요" 는 틀렸다
    const HOW = [
      '훨훨', '조용히', '쿨쿨', '맛있게', '꿀꺽꿀꺽', '헤엄쳐', '신나게', '열심히',
      '또박또박', '펑펑', '주룩주룩', '밝게', '반짝반짝', '쑥쑥', '활짝', '걸어서',
      '뛰어서', '천천히', '높이', '오물오물', '다정하게', '아주', '무척',
    ];
    const WHY = ['목이 말라서', '배가 고파서', '졸려서', '몸이 아파서'];
    /** 갈라서는 안 되는 덩어리 — 이 뒤에 오는 것은 서술어 하나로 센다. */
    const CHUNK = '잠이 들어요';

    const all = [
      ...buildSentences(35, 1200, seeded(21)),
      ...buildSpellingSentences(400, seeded(23)),
    ];
    expect(all.length).toBeGreaterThan(200);

    for (const whole of all) {
      // 접속 표현 문제는 두 문장이다 — "열심히 했어요. 그러나 아쉬웠어요".
      // 마침표로 갈라 각각을 따진다.
      const 조각들 = whole.split('. ').map((t) => t.trim()).filter(Boolean);
      for (const sentence of 조각들) {
      for (const why of WHY) {
        expect(sentence.startsWith(why)).toBe(false);
      }
      const words = sentence.split(' ');
      for (const how of HOW) {
        expect(sentence.startsWith(`${how} `)).toBe(false);

        const at = words.indexOf(how);
        if (at === -1) continue;
        const tail = words.slice(at + 1).join(' ');
        // 서술어 하나만 남아야 한다. "잠이 들어요" 는 한 덩어리로 본다.
        expect(tail === CHUNK || words.length - at - 1 <= 1).toBe(true);
      }
      }
      expect(whole).not.toContain('  ');
    }
  });

  it('교육과정이 다루라고 한 자리가 들어 있다', () => {
    // 교과서를 베끼지 않고 **교과서와 같은 것을 가르친다.**
    // 2022 개정 교육과정 3~4학년군 성취기준에서 가져왔다.
    const all = buildSpellingSentences(600, seeded(31)).join('\n');

    // [4국04-04] 높임 표현 — 께서 · 드리다 · 여쭙다
    expect(all).toContain('께서');
    expect(all).toContain('드렸어요');
    expect(all).toContain('여쭈어보았어요');

    // [4국04-04] 지시·접속 표현
    expect(all).toContain('그래서');
    expect(all).toContain('그러나');

    // 띄어쓰기 — 의존명사와 세는 말
    expect(all).toContain('할 수');
    expect(all).toContain('한 그루');

    // 소리 나는 대로 쓰지 않는 것
    expect(all).toContain('같이');
    expect(all).toContain('굳이');
  });

  it('앞뒤가 엇갈리지 않는다', () => {
    // "언니는 밥을 많이 먹고 동생은 키가 작아요" 같은 말이 나오면 안 된다.
    const all = buildSpellingSentences(600, seeded(37));
    for (const sentence of all) {
      expect(sentence).not.toContain('많이 먹고 동생은 키가');
      expect(sentence).not.toContain('키가 크고 나는 조금');
      // "~해서 그래서" 겹말
      expect(/서 그래서/.test(sentence)).toBe(false);
    }
  });
});
