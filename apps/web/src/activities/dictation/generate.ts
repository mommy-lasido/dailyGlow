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

/** 받아쓰기로 낼 수 있는 갈래. */
export type DictationKind = Extract<SheetKind, 'letter' | 'word' | 'sentence'>;

export interface DictationOption {
  kind: DictationKind;
  label: string;
  /** 이 단계부터 고를 수 있다 */
  minStage: number;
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
 * 그래서 **글자 하나부터** 시작한다 — 영숙님이 말한 "진짜 기초" 자리다.
 */
export const DICTATION_OPTIONS: DictationOption[] = [
  { kind: 'letter', label: '글자 받아쓰기', minStage: 2, hint: '가 · 나 · 도' },
  { kind: 'word', label: '낱말 받아쓰기', minStage: 5, hint: '나무 · 학교' },
  { kind: 'sentence', label: '문장 받아쓰기', minStage: 14, hint: '나는 밥을 먹어요' },
];

export function optionsForStage(stage: number): DictationOption[] {
  return DICTATION_OPTIONS.filter((o) => stage >= o.minStage);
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
  return kind === 'sentence' ? 5 : DICTATION_COUNT;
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
  const source = sourceFor(kind, stage);
  return shuffle(source, rand).slice(0, Math.min(countFor(kind), source.length));
}

/** 쓰기 연습지와 같은 갈래 이름을 쓴다 — 두 곳이 어긋나지 않게. */
export function labelOf(kind: DictationKind): string {
  return SHEET_OPTIONS.find((o) => o.kind === kind)?.label ?? '받아쓰기';
}
