import { formatTime } from './generate';
import type { DrillRecord } from './records';

/**
 * 지난 기록을 막대로 — **아이가 스스로 빨라진 것을 보는 자리.**
 *
 * 영숙님이 내준 일이다 — "100칸 계산을 시간 로그를 아이도 볼 수 있게 할 수
 * 있을까? 본인이 스스로 빨라졌다는 걸 느낄 수 있게 해보고 싶어."
 *
 * ## 왜 숫자가 아니라 막대인가
 *
 * "3분 20초, 3분 2초, 2분 51초" 를 늘어놓으면 **어른은 읽지만 아이는 못
 * 읽는다.** 분과 초가 섞인 숫자 여덟 개를 머릿속에서 견주는 일은 100칸 계산보다
 * 어렵다.
 *
 * 막대로 그리면 **줄어드는 모습이 그냥 보인다.** 오래 걸린 날은 길고 빨랐던
 * 날은 짧다. 읽을 것이 없고 눈에 들어온다. 시윤이처럼 아직 못 읽는 아이도
 * 안다.
 *
 * ## 제일 긴 막대를 기준으로 잰다
 *
 * 0초부터 그리면 막대들이 다 비슷하게 길어서 차이가 안 보인다. 그동안 제일
 * 오래 걸린 것을 꽉 찬 막대로 두면 **그보다 얼마나 줄었는지**가 길이 차이로
 * 드러난다.
 *
 * ## 나무라지 않는다
 *
 * 느렸던 날도 그대로 둔다. 지우면 아이가 "잘한 날만 남는 기록" 으로 여기고,
 * 느린 날에 아예 안 하게 된다. 다만 **제일 빨랐던 날에만 🏅 를 얹어** 눈이
 * 그쪽으로 가게 한다. 오늘 한 것은 테두리로 짚어 준다.
 */
export function TimeChart({
  records,
  /** 이번에 잰 시간. 마지막 막대를 짚어 주려고 쓴다. */
  justNow,
}: {
  records: DrillRecord[];
  justNow?: number;
}) {
  if (records.length < 2) return null;

  const times = records.map((r) => r.durationSec);
  const slowest = Math.max(...times);
  const fastest = Math.min(...times);

  return (
    <div data-testid="time-chart" className="flex w-full flex-col gap-1.5">
      {records.map((r, i) => {
        const best = r.durationSec === fastest;
        // 제일 오래 걸린 것을 꽉 찬 막대로 둔다. 너무 짧아 안 보이는 일이
        // 없도록 바닥을 둔다.
        const width = Math.max(14, Math.round((r.durationSec / slowest) * 100));
        const isNow = justNow !== undefined && i === records.length - 1;

        return (
          <div key={i} className="flex items-center gap-2">
            <span
              data-testid="time-bar"
              data-best={best ? 'yes' : undefined}
              data-now={isNow ? 'yes' : undefined}
              style={{ width: `${width}%` }}
              className={`flex h-9 min-w-0 items-center justify-end rounded-lg px-2 text-sm font-bold tabular-nums transition-all ${
                best
                  ? 'bg-glow-400 text-white'
                  : isNow
                    ? 'bg-glow-200 text-slate-700 ring-2 ring-glow-400'
                    : 'bg-glow-100 text-slate-500'
              }`}
            >
              {formatTime(r.durationSec)}
            </span>
            {best ? <span className="shrink-0 text-lg">🏅</span> : null}
          </div>
        );
      })}
    </div>
  );
}
