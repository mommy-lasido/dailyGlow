/**
 * 영어 활동에서 부를 이름.
 *
 * 영숙님이 정했다 — "프로필에 영문명도 넣을까? **영어 활동에서는 그 이름으로
 * 불리게.**" 라윤 July · 시윤 May · 도윤 Austin.
 *
 * Book Talk 은 화면도 종이도 온통 영어다. 거기에 한글 이름만 섞여 있으면 눈에
 * 걸리고, 종이로 뽑아 책으로 묶었을 때도 겉돈다. 라윤이는 국제학교에서 이
 * 이름으로 불리므로 아이에게도 자기 이름이다.
 *
 * **이름은 프로필에 둔다.** 처음에는 여기 세 줄로 적어 두었는데 영숙님이
 * 프로필로 옮기자고 했다. 그 편이 맞다 — 이름은 아이에 딸린 것이지 활동에
 * 딸린 것이 아니고, 설정 화면에서 고칠 수 있어야 한다. 넷째가 생겨도 코드를
 * 고칠 일이 없다.
 */

import type { ProfileRow } from '@/stores/profile';

/**
 * 종이와 화면에 적을 이름.
 *
 * 영어 이름이 없으면 부르던 이름으로 되돌아간다 — 영어 이름을 안 적어 둔
 * 아이도 영어 활동을 할 수 있어야 한다.
 */
export function englishName(profile: ProfileRow | null | undefined): string {
  const english = (profile?.english_name ?? '').trim();
  if (english !== '') return english;
  return (profile?.given_name ?? profile?.display_name ?? '').trim();
}
