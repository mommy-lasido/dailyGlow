/**
 * 받아쓰기.
 *
 * 영숙님이 뿌리깊은 독해 교재를 보고 말했다 — "받아쓰기 읽어주고 쓰게 시키더라고."
 * 종이 교재에서는 부모가 읽어 주어야 하는데, **그 읽어 주는 일을 앱이 맡는다.**
 * 부모가 옆에 없어도 아이 혼자 받아쓰기를 할 수 있다.
 *
 * **화면에서 쓰지 않는다.** 쓰기 연습지와 같다 — 인쇄한 종이에 연필로 쓴다.
 * 그리고 **받아쓰는 동안 화면에 글자가 보이면 안 된다.** 보이면 받아쓰기가
 * 아니라 베껴쓰기가 된다. 화면에는 번호와 스피커만 둔다.
 *
 * 무엇을 불러 줄지는 쓰기 연습지와 같은 자료에서 가져온다. 아이가 **읽을 수
 * 있는 것**만 불러 주게 된다 — 읽지 못하는 낱말을 받아쓰는 것은 소리를 그림으로
 * 옮기는 일일 뿐이다.
 */

import {
  type SheetKind,
  type SheetRow,
  sourceFor,
  SHEET_OPTIONS,
} from '@/activities/worksheet/generate';
import { SPELLING_ITEMS } from '@/activities/spelling/content';
import { filledSentence } from '@/activities/spelling/generate';
import { buildSentences, buildSpellingSentences } from './sentences';

/**
 * 받아쓰기로 낼 수 있는 갈래.
 *
 * 앞의 셋은 한글 35단계 자료를 쓴다 — 시윤이 자리다.
 * **`spelling` 은 맞춤법 탐험대 자료를 쓴다 — 라윤이 자리다.**
 */
export type DictationKind = Extract<SheetKind, 'word' | 'sentence'> | 'spelling';

export interface DictationOption {
  kind: DictationKind;
  label: string;
  /** 이 단계부터 고를 수 있다 (한글 단계) */
  minStage: number;
  /** 이 학년부터 고를 수 있다. 없으면 학년을 따지지 않는다. */
  minGrade?: number;
  /** 메뉴에 보여줄 한 줄 */
  hint: string;
}

/**
 * **자음·모음 낱자는 받아쓰기로 내지 않는다.**
 *
 * 'ㄱ' 을 소리로 불러 주면 "기역" 이라고 읽히는데, 아이가 받아써야 하는 것은
 * 'ㄱ' 한 글자다. 소리와 쓸 것이 어긋나서 받아쓰기가 되지 않는다. 낱자는
 * 쓰기 연습지에서 따라 쓰는 것으로 익힌다.
 *
 * ## 글자 하나는 받아쓰기로 내지 않는다
 *
 * 한동안 '가 갸 거 겨' 를 한 자씩 불러 주는 갈래를 두었다. 영숙님이 걷어냈다 —
 * **"그냥 가갸거겨 같은 단순 자음모음은 빼자. 그냥 단어로 받아쓰기를 시작하는
 * 걸로 하자."**
 *
 * 그 전에 두 번 고쳐 보았다. 처음에는 헷갈리는 글자를 안 내는 것으로 막았는데
 * 정답률이 절반이었다. 다음에는 낱말을 붙여 불러 주었는데("가방의 가"), 이번에는
 * 그 낱말을 모르면 **낱말 뜻부터 가르쳐야 했다** — 영숙님 말로 "아이가 배워야
 * 하는 게 추가되어서 조금 어려워하더라고."
 *
 * 두 번 다 같은 자리에서 걸렸다. **글자 하나는 소리만으로 가릴 수가 없다.**
 * ㅏ/ㅑ, ㅓ/ㅕ, ㅗ/ㅛ, ㅜ/ㅠ 가 귀로는 갈라지지 않아서, 무엇을 덧붙이든 그
 * 덧붙인 것이 새 짐이 된다.
 *
 * **그리고 빼도 잃는 것이 없다.** '나무' 를 받아쓰면 나와 무를 둘 다 쓴다.
 * 글자는 낱말 안에서 저절로 연습된다. 눈으로 보고 익히는 일은 글자 배우기와
 * 읽기 연습지가 그대로 맡는다.
 */
export const DICTATION_OPTIONS: DictationOption[] = [
  // **낱말부터 시작한다.** 3단계면 오이·우유·여우처럼 받아쓸 낱말이 생긴다.
  { kind: 'word', label: '낱말 받아쓰기', minStage: 3, hint: '나무 · 학교' },
  { kind: 'sentence', label: '문장 받아쓰기', minStage: 14, hint: '나는 밥을 먹어요' },
  /**
   * **맞춤법·띄어쓰기 받아쓰기 — 라윤이 자리.**
   *
   * 한글을 다 뗀 아이에게 '나무'를 받아쓰게 하는 것은 연습이 되지 않는다.
   * 라윤이에게 필요한 것은 **소리는 같은데 쓰는 것이 다른** 자리다 —
   * 안/않, 되/돼, 바라/바래. 그것은 받아쓰기로만 잡힌다. 눈으로 고르면
   * 둘 다 본 적이 있어 헷갈리지만, 들으면 똑같아서 아는 사람만 쓴다.
   *
   * **띄어쓰기도 여기서 본다.** 문장을 통째로 받아써야 하므로 어디서 띄울지
   * 아이가 스스로 판단한다.
   */
  {
    kind: 'spelling',
    label: '맞춤법 받아쓰기',
    minStage: 1,
    minGrade: 1,
    hint: '안 갔어요 · 되었어요 — 띄어쓰기까지',
  },
];

/**
 * 이 아이가 고를 수 있는 갈래.
 *
 * @param stage 한글 단계
 * @param grade 학년 (미취학 0, 초1 1 …). 모르면 0 으로 본다.
 */
export function optionsForStage(stage: number, grade = 0): DictationOption[] {
  return DICTATION_OPTIONS.filter(
    (o) => stage >= o.minStage && grade >= (o.minGrade ?? 0),
  );
}

/**
 * 한 장에 낼 문제 수.
 *
 * 쓰기 연습지보다 적다. 받아쓰기는 한 줄에 한 번만 쓰지만 **듣고 생각해서**
 * 써야 하므로 한 문제에 드는 품이 훨씬 크다. 학교 받아쓰기 시험도 대개
 * 열 문제다.
 */
export const DICTATION_COUNT = 10;

/** 문장은 길어서 한 장에 열 개가 안 들어간다. */
export function countFor(kind: DictationKind): number {
  return kind === 'sentence' || kind === 'spelling' ? 5 : DICTATION_COUNT;
}

/** 문장을 줄에 쓰는가. 칸에 가두면 띄어쓰기가 사라진다. */
export function isRuled(kind: DictationKind): boolean {
  return kind === 'sentence' || kind === 'spelling';
}

/**
 * 맞춤법 탐험대에서 가져오면 **안 되는** 문장.
 *
 * 영숙님이 예문을 읽고 짚었다 — "이건 좀 어색해서 수정하거나 삭제하면 좋겠어."
 *
 * 맞춤법 탐험대의 문장은 **빈칸을 고르는** 문제로 쓰려고 쓴 것이다. 보기 둘을
 * 견주는 자리라 문장 자체는 조금 어색해도 괜찮았는데, 받아쓰기로 쓰면 그
 * 어색함이 그대로 드러난다. 받아쓰기는 들은 것을 통째로 적는 일이라 문장이
 * 자연스러워야 한다.
 *
 * 빼는 까닭은 세 가지다.
 *   - **말이 어그러진 것** — "날씨가 웬만하면 좋으면 소풍을 가요"
 *   - **아이가 쓸 말이 아닌 것** — "저는 커서 상상력을 계발하고 싶어요"
 *   - **같은 문장이 두 번 나오는 것** — '웬' 과 '웬일' 이 같은 문장을 쓴다
 */
const SKIP_IN_DICTATION = [
  '저는 커서 상상력을 계발하고 싶어요.',
  '일찍이부터 서둘러 준비했어요.',
  '저는 오늘 일찍이 일어났어요.',
  '짝꿍이랑 새로 사귀었어요.',
  '날씨가 웬만하면 좋으면 소풍을 가요.',
  // '웬' 을 가르치는 문장. '웬일' 쪽에 같은 문장이 있어 겹친다.
  '이게 웬 일이니?',
];

/**
 * 맞춤법 받아쓰기에 낼 문장들.
 *
 * 두 곳에서 모은다.
 *   - **맞춤법 탐험대**의 빈칸 문장에 정답을 넣어 완성한 것 (손으로 다듬은 자료)
 *   - **조립해서 만든 문장** (`sentences.ts`) — 마르지 않게
 *
 * 라윤이는 받아쓰기를 계속해야 하므로 미리 써 둔 것만으로는 금방 다 돈다.
 *
 * **정답만 쓴다.** 보기 중 틀린 쪽을 받아쓰게 하면 아이가 틀린 표기를 익힌다.
 */
function spellingSentences(rand: () => number): SheetRow[] {
  const out: SheetRow[] = [];
  const seen = new Set<string>();

  for (const item of SPELLING_ITEMS) {
    const answer = item.options.find((o) => o.correct);
    if (!answer) continue;
    for (const template of item.templates) {
      const text = filledSentence(template, answer.text);
      if (SKIP_IN_DICTATION.includes(text)) continue;
      // 같은 문장이 두 번 들어가지 않게.
      if (seen.has(text)) continue;
      seen.add(text);
      out.push({ text, sound: text });
    }
  }

  for (const text of buildSpellingSentences(60, rand)) {
    if (seen.has(text)) continue;
    seen.add(text);
    out.push({ text, sound: text });
  }
  return out;
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * 두 글자가 **들었을 때 헷갈리는가.**
 *
 * 영숙님이 시윤이와 해 보고 알려주었다 — "2, 3이 야 냐 인지 야 야 인지 소리가
 * 비슷하게 들리는 게 연달아서 나와서 나도 헷갈린다. 아이들은 더 헷갈릴 것 같다."
 *
 * **어른이 헷갈리면 아이는 맞힐 방법이 없다.** 받아쓰기는 소리만 듣고 쓰는
 * 것이라, 기계 목소리로 갈라지지 않는 짝이 한 장에 같이 들어가면 문제가
 * 성립하지 않는다. 틀려도 아이 탓이 아니다.
 *
 * 헷갈리는 자리는 두 가지다.
 *   - **가운뎃소리가 같은 꼴** — 야/냐, 여/녀 (첫소리 ㅇ 과 ㄴ 이 잘 안 갈린다)
 *   - **같은 첫소리에 비슷한 모음** — 어/여, 오/요, 우/유 (ㅑㅕㅛㅠ 의 반모음)
 *
 * 한 글자짜리에서만 본다. 낱말과 문장은 앞뒤 말이 있어 갈라 들린다.
 */



/**
 * 받아쓰기 한 장.
 *
 * 같은 것이 두 번 나오지 않는다. 낼 것이 한 장 분량보다 적으면 있는 만큼만
 * 낸다 — 억지로 채우면 같은 낱말을 두 번 받아쓰게 된다.
 */
export function makeDictation(
  kind: DictationKind,
  stage: number,
  rand: () => number = Math.random,
): SheetRow[] {
  const source = sourceOf(kind, stage, rand);
  const count = Math.min(countFor(kind), source.length);
  return shuffle(source, rand).slice(0, count);
}

/**
 * 이 갈래로 낼 수 있는 것들.
 *
 * 문장은 **미리 써 둔 것과 조립한 것을 함께** 쓴다. 문장 읽기용 자료가
 * 서른 개뿐이라 그것만으로는 금방 다 돈다 — 라윤이는 받아쓰기를 계속해야 한다.
 */
function sourceOf(kind: DictationKind, stage: number, rand: () => number): SheetRow[] {
  if (kind === 'spelling') return spellingSentences(rand);


  if (kind !== 'sentence') return sourceFor(kind, stage);

  const out = [...sourceFor('sentence', stage)];
  const seen = new Set(out.map((r) => r.text));
  for (const text of buildSentences(stage, 80, rand)) {
    if (seen.has(text)) continue;
    seen.add(text);
    out.push({ text, sound: text });
  }
  return out;
}

/** 쓰기 연습지와 같은 갈래 이름을 쓴다 — 두 곳이 어긋나지 않게. */
export function labelOf(kind: DictationKind): string {
  if (kind === 'spelling') return '맞춤법 받아쓰기';
  return SHEET_OPTIONS.find((o) => o.kind === kind)?.label ?? '받아쓰기';
}
