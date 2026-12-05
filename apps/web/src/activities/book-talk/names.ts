/**
 * 영어 이름 — **Book Talk 의 종이에 찍히는 이름.**
 *
 * 영숙님이 정해 주었다:
 *
 *     라윤 → July      시윤 → May      도윤 → Austin
 *
 * Book Talk 은 화면도 종이도 온통 영어다. 거기에 한글 이름만 섞여 있으면
 * 눈에 걸리고, 아이가 나중에 책으로 묶었을 때도 겉돈다. 영숙님이 만든 원래
 * 앱에서도 두 아이를 July·May 로 불렀다 — 그 이름이 여기로 그대로 왔다.
 *
 * ## 왜 코드에 적어 두는가
 *
 * 창고(profiles)에 영어 이름 칸이 없다. 칸을 새로 파는 것이 맞는 길이지만,
 * 이름 세 개 때문에 창고 모양을 바꾸는 것은 과하다. **영어 이름은 아이가
 * 자라도 바뀌지 않으므로** 자료로 적어 두어도 낡지 않는다.
 *
 * (단계처럼 **자라면서 바뀌는 것**은 코드에 박지 않는다. 그건 다른 일이다.)
 *
 * 넷째가 생기거나 이름을 바꾸면 이 표 한 줄만 고치면 된다.
 */
const ENGLISH_NAMES: Record<string, string> = {
  라윤: 'July',
  시윤: 'May',
  도윤: 'Austin',
};

/**
 * 종이에 찍을 이름.
 *
 * 표에 없는 아이는 부르던 이름을 그대로 쓴다 — 빈칸으로 두는 것보다 낫다.
 */
export function englishName(displayName: string | null | undefined): string {
  const name = (displayName ?? '').trim();
  return ENGLISH_NAMES[name] ?? name;
}
