/**
 * Book Talk — 무엇을 물을지 고른다.
 *
 * ## 이 활동이 겨누는 것
 *
 * 영숙님이 말했다 — **"이건 결과적으로 책을 읽으면서 점점 더 많이 생각하는
 * 힘을 키우려고 하는 거라서."**
 *
 * 그래서 맞고 틀림이 없다. 점수도 없다. 아이가 책을 읽고 **영어로 자기 생각을
 * 말로 만들어 보는** 자리다. 쓰든 말하든 답을 남기면 그것으로 한 판이다.
 *
 * ## 단계는 아이가 고른다
 *
 * 영숙님이 정했다 — "아이들은 계속 성장하고, 본인이 더 높은 수준의 문제를
 * 풀고 싶다는 도전을 하면 보여 줄 수 있는 거니까."
 *
 * 그래서 **다섯 단계를 다 펼쳐 둔다.** 앱이 "너는 2단계" 라고 막지 않는다.
 * 시윤이가 오늘 4단계를 해 보고 싶다면 그렇게 한다. 어려우면 스스로 내려온다.
 */

import { TALK_CARDS, type TalkCard } from './content';

/**
 * 카드를 가리키는 이름. 기록에 남아 "이미 한 것" 을 가린다.
 *
 * 차례가 곧 이름이다. 카드를 가운데에 끼워 넣으면 뒤쪽 이름이 밀리므로,
 * **새 질문은 그 레벨의 맨 뒤에 붙인다.**
 */
export function cardId(card: TalkCard): string {
  return `t${TALK_CARDS.indexOf(card)}`;
}

/**
 * 카드에 적힌 번호 — **그 단계 안에서 몇 번째인가.**
 *
 * 영숙님 원본은 덱 안의 차례를 No. 01 처럼 적었다. 여기서는 덱 대신 단계로
 * 묶으므로 단계 안의 차례를 쓴다. 종이 카드에 찍히는 번호와 같아야 아이가
 * "이거 아까 그 카드네" 를 알아본다.
 */
export function cardNo(card: TalkCard): number {
  return poolOf(card.level).indexOf(card) + 1;
}

/** 이 단계에서 낼 수 있는 카드들. */
export function poolOf(level: number): TalkCard[] {
  return TALK_CARDS.filter((c) => c.level === level);
}

/**
 * 아직 이 책으로 안 해 본 카드들.
 *
 * **책마다 따로 센다.** 같은 질문이라도 책이 바뀌면 새 질문이다 — "주인공이 왜
 * 그랬을까" 는 책이 다르면 아주 다른 생각거리가 된다.
 *
 * **이 수를 아이에게 보여 주지는 않는다.** 한동안 "7 new cards left" 로 띄웠는데
 * 영숙님이 걷어냈다 — "각 단계에 몇 문제가 있는지는 아이가 알 필요는 없을 것
 * 같아." 맞는 말이다. 남은 수가 보이면 **다 비우는 일**이 되어 버린다. 이
 * 활동은 다 끝내는 것이 아니라 책을 두고 생각해 보는 것이다.
 *
 * 그래도 세는 일은 그대로 한다 — 같은 질문을 두 번 내지 않으려면 알아야 한다.
 */
export function freshOf(pool: TalkCard[], doneIds: string[]): TalkCard[] {
  const done = new Set(doneIds);
  return pool.filter((c) => !done.has(cardId(c)));
}

/**
 * 카드 한 장을 뽑는다.
 *
 * 안 해 본 것이 있으면 그 가운데서, 다 했으면 전체에서 뽑는다. **다 했다고
 * 멈추지 않는다** — 더 하고 싶어 하는 아이를 "오늘은 끝" 으로 막을 까닭이 없다.
 *
 * 방금 뽑은 카드는 거른다. "다른 카드" 를 눌렀는데 같은 것이 또 나오면 단추가
 * 고장 난 줄 안다.
 */
export function drawCard(
  pool: TalkCard[],
  doneIds: string[],
  rand: () => number = Math.random,
  avoid?: TalkCard | null,
): TalkCard | null {
  if (pool.length === 0) return null;
  const fresh = freshOf(pool, doneIds);
  let from = fresh.length > 0 ? fresh : pool;
  if (avoid && from.length > 1) from = from.filter((c) => c !== avoid);
  return from[Math.floor(rand() * from.length)] ?? null;
}

/**
 * 책 이름을 견주기 좋게 다듬는다.
 *
 * `Frog and Toad` 와 `frog and toad ` 를 다른 책으로 세면 "안 해 본 카드" 가
 * 어긋난다. 영숙님 앱도 소문자로 바꿔 견주었다. 여기서는 앞뒤 빈칸과 가운데
 * 겹친 빈칸까지 정리한다 — 아이가 치다 보면 빈칸이 둘씩 들어간다.
 */
export function bookKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * 이 아이에게 먼저 보여 줄 단계.
 *
 * **고르는 것은 아이지만, 처음 들어왔을 때 어디에 서 있을지는 정해 주어야
 * 한다.** 다섯 개를 똑같이 늘어놓고 "골라" 하면 아이는 늘 맨 위를 누른다.
 *
 * 읽기 수준으로 어림한다 — 아직 못 읽는 아이는 1, 읽기 시작한 아이는 2,
 * 스스로 읽는 아이는 3. 그 위는 아이가 올라간다.
 */
export function startLevel(readingLevel: string | null | undefined): number {
  if (readingLevel === 'fluent') return 3;
  if (readingLevel === 'pre_reader') return 1;
  return 2;
}
