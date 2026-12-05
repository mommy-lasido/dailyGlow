import { useProfile } from '@/stores/profile';
import { queueSession } from '@/lib/sync';
import { BookTalkActivity } from '@/activities/book-talk/BookTalkActivity';

/**
 * Book Talk — 읽은 책을 두고 영어로 묻고 답한다.
 *
 * 영숙님이 만들어 넷리파이에 올려 두었던 앱을 옮긴 것이다. **옮기는 까닭이
 * 바로 이 파일에 있다** — 답이 `queueSession` 으로 창고에 들어간다. 넷리파이
 * 쪽은 아이패드 안에만 남아서 기기를 바꾸면 사라지고 엄마 폰에서도 안 보였다.
 *
 * Spell It·과학과 같은 짜임이다. 질문이 앱 안에 들어 있어 창고의 레슨 목록을
 * 거치지 않는다.
 *
 * **한 판이 카드 한 장이다.** 답을 저장할 때마다 기록이 하나 남는다. 아이가
 * 몇 장을 하든 막지 않으므로, 끝을 정해 두고 세는 것보다 이쪽이 맞다.
 */
export function BookTalkPage() {
  const profile = useProfile((s) => s.profile);

  return (
    <BookTalkActivity
      lesson={{
        id: 'book-talk',
        title: 'Book Talk',
        activity_kind: 'book_talk',
        config: {},
        childLevel: 1,
      }}
      onFinish={(result) => {
        if (!profile) return;
        void queueSession({
          profileId: profile.id,
          // 창고의 레슨 목록에 없는 활동이라 레슨을 가리키지 않는다.
          lessonId: null,
          activityKind: 'book_talk',
          mode: 'screen',
          durationSec: result.durationSec,
          totalCount: result.totalCount,
          correctCount: result.correctCount,
          meta: result.meta ?? {},
          createdAt: new Date().toISOString(),
        });
      }}
    />
  );
}
