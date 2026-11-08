/**
 * 카드 짝 맞추기 — **빠르기 도전.**
 *
 * 영숙님이 바꾼 방향이다. 처음에는 "10의 친구 3은?" 하고 한 문제씩 묻는 놀이를
 * 따로 두었는데, 영숙님이 짚었다 — **"저 게임은 문제 자체가 조금 이상하다.
 * 차라리 카드로 맞추는 거에 시간을 체크해서 빠르게 하는 걸 도전하는 미션을
 * 추가하자."**
 *
 * 맞는 판단이다. 두 가지 이유에서다.
 *
 *   ① 묻는 말이 억지였다. "10의 친구 3은?" 은 교과서에 없는 말이다. 같은 것을
 *      묻는 `7 + □ = 10` 이 이미 빈칸 채우기에 있어서, 친구 수 퀴즈는 **말만
 *      어색한 중복**이었다.
 *   ② 빠르기는 재야 한다. 받아올림은 7을 보면 3이 *생각하지 않고* 떠올라야
 *      빨라진다. 맞히기만 세면 손가락을 세어 맞힌 아이와 바로 아는 아이가 같은
 *      점수를 받는다. 그런데 그 빠르기를 **문제를 새로 만들어 잴 필요가 없다** —
 *      이미 하고 있는 카드 놀이에 시계를 붙이면 된다.
 *
 * **겨루는 상대는 어제의 자기 자신이다.** 남과 견주지 않고, 등수도 없다. 자기
 * 최고 기록만 남겨 두고 그보다 빨라지는 것을 겨눈다.
 *
 * 성적은 **금·은·동 메달**로 보여 준다. 영숙님이 정했다 — "시간 범위를 금, 은,
 * 동으로 정해 두고 메달을 표시하는 건 어때?"
 *
 * **몇 초가 금메달인지는 아이에게 알려 주지 않는다.** 영숙님이 뒤이어 정했다 —
 * "몇초안에 해야하는지 범위는 지금처럼 공개하지 않고." 범위를 적어 두면 아이가
 * 해 보기도 전에 "30초? 난 못 해" 하고 접는다. 겨눌 것은 **어제의 자기 기록**
 * 하나면 넉넉하다. 메달은 끝나고 나서 받는 것이다.
 */

import type { PairTarget } from './generate';

/**
 * 메달을 주는 시간(초). **동 · 은 · 금** 차례다.
 *
 * 영숙님이 정한 방식이다 — "저 시간은 시간 범위를 금, 은, 동으로 정해 두고
 * 메달을 표시하는 건 어때?" 별 개수보다 낫다. **별은 세어야 알지만 메달은
 * 한눈에 보이고**, 아이들이 이미 순서를 알고 있다.
 *
 * **어떻게 정했는가.** 한 판은 다섯 쌍, 열 장이다. 짝을 다 아는 아이는 카드를
 * 훑어 바로 짚으므로 한 쌍에 서너 초, 다 해서 20~30초가 걸린다. 세어서 찾는
 * 아이는 한 쌍에 열 초가 넘어 1분을 넘긴다. 그 사이에 금을 그었다.
 *
 * 틀리면 0.7초 멈추므로 **틀린 값도 시간에 저절로 들어간다.** 아무 카드나 빨리
 * 눌러서는 좋은 기록이 나오지 않는다. 따로 벌을 줄 필요가 없다.
 */
export const GOALS: Record<PairTarget, Goals> = {
  // 5 만들기는 짝이 두 가지뿐이라 더 빠르다.
  5: { bronze: 60, silver: 40, gold: 25 },
  10: { bronze: 75, silver: 50, gold: 30 },
};

/** 메달 셋. 못 받으면 null. */
export type Medal = 'gold' | 'silver' | 'bronze';

/** 메달마다 그림과 이름. 화면에서 쓴다. */
export const MEDALS: { key: Medal; icon: string; name: string }[] = [
  { key: 'gold', icon: '🥇', name: '금메달' },
  { key: 'silver', icon: '🥈', name: '은메달' },
  { key: 'bronze', icon: '🥉', name: '동메달' },
];

export interface Goals {
  /** 이 시간 안이면 동메달 */
  bronze: number;
  silver: number;
  gold: number;
}

/**
 * 그림으로 보는 판에 더 주는 몫.
 *
 * 그림을 세는 데는 시간이 더 걸린다. 같은 잣대로 재면 시윤이는 메달을 하나도
 * 못 받는다. 그렇다고 기록을 아예 안 남기면 겨눌 것이 없다.
 */
export const PICTURE_ALLOWANCE = 1.5;

/** 이 판의 잣대. */
export function goalsFor(target: PairTarget, withPictures: boolean): Goals {
  const base = GOALS[target];
  if (!withPictures) return base;
  const give = (sec: number) => Math.round(sec * PICTURE_ALLOWANCE);
  return { bronze: give(base.bronze), silver: give(base.silver), gold: give(base.gold) };
}

/** 이 시간이면 어느 메달인가. 못 받으면 null. */
export function medalOf(
  sec: number,
  target: PairTarget,
  withPictures: boolean,
): Medal | null {
  const g = goalsFor(target, withPictures);
  if (sec <= g.gold) return 'gold';
  if (sec <= g.silver) return 'silver';
  if (sec <= g.bronze) return 'bronze';
  return null;
}

/** 메달의 그림과 이름. */
export function medalInfo(medal: Medal): { icon: string; name: string } {
  const found = MEDALS.find((m) => m.key === medal)!;
  return { icon: found.icon, name: found.name };
}

/**
 * 카드 짝 맞추기의 최고 기록은 **이 기기에** 둔다(localStorage).
 *
 * 창고(Supabase)에도 판마다 걸린 시간이 남지만, 끝난 자리에서 바로 "제일
 * 빨랐어요!" 를 보여 주려면 기다릴 수가 없다. 리포트에 쓰는 기록은 창고 쪽이고,
 * 이것은 아이에게 보여 줄 숫자 하나다.
 *
 * **아이마다 자리를 따로 둔다.** 영숙님이 물어서 알았다 — "저 최고기록은
 * 개인에게만 적용되는 거야?" 처음에는 아니었다. 세 아이가 태블릿 한 대를 같이
 * 쓰는데 기기에 기록 하나만 두면, 라윤이가 세운 기록이 시윤이 화면에도 뜬다.
 * 시윤이는 **깰 수 없는 기록**을 보게 되고, 어제의 자기와 겨루는 놀이가
 * 형·누나와 겨루는 놀이로 바뀌어 버린다.
 *
 * 자리 이름은 이 프로젝트가 이미 쓰는 모양을 따른다 — `lib/review.ts` 의
 * `dailyglow.review.<아이 id>.<영역>`.
 *
 * **그림으로 본 판과 숫자만 본 판도 따로 센다.** 섞으면 시윤이가 그림을 끊는
 * 순간 기록이 영영 안 깨져서 그림으로 되돌아가 버린다.
 */
function bestKey(childId: string, target: PairTarget, withPictures: boolean): string {
  return `dailyglow.pair.best.${childId}.${target}.${withPictures ? 'pic' : 'num'}`;
}

/** 최고 기록(초). 아직 없으면 null. */
export function bestOf(
  childId: string,
  target: PairTarget,
  withPictures: boolean,
): number | null {
  try {
    const raw = window.localStorage.getItem(bestKey(childId, target, withPictures));
    if (!raw) return null;
    const sec = Number(raw);
    return Number.isFinite(sec) && sec > 0 ? sec : null;
  } catch {
    return null;
  }
}

/**
 * 기록을 남긴다. **깼으면 true** — 그때만 축하한다.
 *
 * 첫 판도 true 다. 처음 세운 기록도 기록이다.
 */
export function saveBest(
  childId: string,
  target: PairTarget,
  withPictures: boolean,
  sec: number,
): boolean {
  const old = bestOf(childId, target, withPictures);
  if (old !== null && old <= sec) return false;
  try {
    window.localStorage.setItem(bestKey(childId, target, withPictures), String(sec));
  } catch {
    // 기기가 저장을 막아 두었어도 놀이는 그대로 된다.
  }
  return true;
}

// ── 빈칸 채우기·오늘의 숫자의 메달 ────────────────────
//
// 영숙님이 정했다 — "카드 짝맞추기와 빈칸채우기 모두 현재까지 제일 빠른 시간을
// 알려주고 메달로 표시를 해주는거 어때?"
//
// **두 놀이를 같은 잣대로 잰다.** 처음에는 빈칸 채우기만 "바로 맞힌 개수" 로
// 셌는데, 아이가 두 놀이를 오가며 서로 다른 점수를 보게 된다. 걸린 시간 하나로
// 하면 어디서든 "지난번보다 빨랐나" 한 가지만 생각하면 된다.
//
// 느리거나 틀린 문제는 다시 나온다. 그래서 **헤맬수록 문제가 늘고 시간도 는다** —
// 따로 벌을 주지 않아도 시간에 다 들어간다.

/** 한 판(열 문제)을 푸는 데 걸리는 시간으로 매긴다. */
export const QUIZ_GOALS: Record<string, Goals> = {
  // 빈칸 채우기 — 단계가 올라갈수록 읽을 것이 많아 조금씩 더 준다.
  'blank:five': { bronze: 85, silver: 60, gold: 40 },
  'blank:ten': { bronze: 95, silver: 70, gold: 45 },
  'blank:big': { bronze: 110, silver: 80, gold: 55 },
  // 오늘의 숫자 — 수가 날마다 달라서 하나로 둔다.
  daily: { bronze: 100, silver: 75, gold: 50 },
};

/** 이 놀이의 잣대. 모르는 놀이는 빈칸 채우기 10 만들기와 같게 본다. */
export function quizGoalsFor(key: string): Goals {
  return QUIZ_GOALS[key] ?? QUIZ_GOALS['blank:ten']!;
}

/** 걸린 시간으로 메달을 매긴다. */
export function quizMedalOf(sec: number, key: string): Medal | null {
  const g = quizGoalsFor(key);
  if (sec <= g.gold) return 'gold';
  if (sec <= g.silver) return 'silver';
  if (sec <= g.bronze) return 'bronze';
  return null;
}

/**
 * 빈칸 채우기·오늘의 숫자의 최고 기록. **적은 쪽(시간)이 좋은 기록이다.**
 *
 * 놀이와 단계마다 따로 세고, 아이마다도 따로 센다.
 */
function quizKey(childId: string, key: string): string {
  return `dailyglow.quiz.best.${childId}.${key}`;
}

export function quizBestOf(childId: string, key: string): number | null {
  try {
    const raw = window.localStorage.getItem(quizKey(childId, key));
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/** 기록을 남긴다. **더 빨랐으면 true.** 첫 판도 true 다. */
export function quizSaveBest(childId: string, key: string, sec: number): boolean {
  const old = quizBestOf(childId, key);
  if (old !== null && old <= sec) return false;
  try {
    window.localStorage.setItem(quizKey(childId, key), String(sec));
  } catch {
    // 기기가 저장을 막아 두었어도 놀이는 그대로 된다.
  }
  return true;
}

/** 걸린 시간을 사람이 읽을 말로. 93 → "1분 33초" */
export function timeText(sec: number): string {
  if (sec < 60) return `${sec}초`;
  const min = Math.floor(sec / 60);
  const rest = sec % 60;
  return rest === 0 ? `${min}분` : `${min}분 ${rest}초`;
}
