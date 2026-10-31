import { useProfile } from '@/stores/profile';
import { queueSession } from '@/lib/sync';
import { DictationActivity } from '@/activities/dictation/DictationActivity';

/**
 * 받아쓰기 — 내용이 앱 안에 있어 창고를 거치지 않는다.
 * 과학 놀이터·Spell It 과 같은 짜임이다.
 *
 * 무엇을 불러 줄지는 **아이의 한글 단계**가 정한다. 쓰기 연습지와 같은 자료를
 * 쓰므로 읽을 수 있는 것만 받아쓰게 된다.
 */
export function DictationPage() {
  const profile = useProfile((s) => s.profile);
  const levels = useProfile((s) => s.levels);

  // 한글 과목의 단계를 그대로 쓴다. 과목을 못 찾으면 1단계부터.
  const hangulStage =
    Object.values(levels).find((l) => typeof l?.level === 'number')?.level ?? 1;

  return (
    <DictationActivity
      lesson={{
        id: 'dictation',
        title: '받아쓰기',
        activity_kind: 'dictation',
        config: {},
        childLevel: hangulStage,
      }}
      onFinish={(result) => {
        if (!profile) return;
        void queueSession({
          profileId: profile.id,
          lessonId: null,
          activityKind: 'dictation',
          mode: 'paper',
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
