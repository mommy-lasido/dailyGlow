import { useProfile } from '@/stores/profile';
import { queueSession } from '@/lib/sync';
import { PairActivity } from '@/activities/pair/PairActivity';

/**
 * 5·10 짝 찾기 — 내용이 앱 안에 있어 창고를 거치지 않는다.
 *
 * **두 아이가 같은 놀이를 한다.** 아직 못 읽는 아이에게는 숫자 아래 점이
 * 함께 찍히고, 그 위로는 숫자만 나온다.
 */
export function PairPage() {
  const profile = useProfile((s) => s.profile);

  return (
    <PairActivity
      lesson={{
        id: 'pair',
        title: '짝 찾기',
        activity_kind: 'pair',
        config: {},
        childLevel: 1,
      }}
      onFinish={(result) => {
        if (!profile) return;
        void queueSession({
          profileId: profile.id,
          lessonId: null,
          activityKind: 'pair',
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
