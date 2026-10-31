import { useQuery } from '@tanstack/react-query';
import { useProfile } from '@/stores/profile';
import { queueSession } from '@/lib/sync';
import { fetchCatalog } from '@/lib/activities';
import { DictationActivity } from '@/activities/dictation/DictationActivity';
import { gradeOrdinal, type Grade } from '@dailyglow/utils';

/**
 * 받아쓰기 — 내용이 앱 안에 있어 창고를 거치지 않는다.
 * 과학 놀이터·Spell It 과 같은 짜임이다.
 *
 * 무엇을 불러 줄지는 **두 가지**가 정한다.
 *   - 글자·낱말·문장 — 아이의 **한글 단계** (시윤이 자리)
 *   - 맞춤법·띄어쓰기 — 아이의 **학년** (라윤이 자리)
 *
 * 한글을 다 뗀 아이에게 '나무' 를 받아쓰게 하는 것은 연습이 되지 않으므로,
 * 단계 하나로 묶지 않고 둘을 따로 본다.
 */
export function DictationPage() {
  const profile = useProfile((s) => s.profile);
  const levels = useProfile((s) => s.levels);

  // 한글 과목이 어느 것인지는 창고의 레슨 목록을 봐야 안다.
  const { data: lessons = [] } = useQuery({
    queryKey: ['activity-catalog'],
    queryFn: fetchCatalog,
  });
  const hangulSubject = lessons.find((l) => l.subject_slug === 'hangul')?.subject_id;
  const stage = hangulSubject ? (levels[hangulSubject]?.level ?? 1) : 1;

  const grade = profile?.grade ? gradeOrdinal(profile.grade as Grade) : 0;

  return (
    <DictationActivity
      lesson={{
        id: 'dictation',
        title: '받아쓰기',
        activity_kind: 'dictation',
        config: { grade },
        childLevel: stage,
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
