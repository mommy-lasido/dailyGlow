/**
 * 100칸 계산의 지난 기록.
 *
 * **목표 시간을 적어 두지 않는다.** 처음에는 가게야마 기준(덧셈 100칸 2분 따위)을
 * 보여주려 했으나, 4분 걸리는 아이에게 2분을 들이밀면 닿지 않는 목표라 포기하게
 * 되고, 이미 2분에 드는 아이에게는 더 나아갈 곳이 없다.
 *
 * 대신 **자기 기록이 줄어드는지**만 본다. 가게야마 학습법도 처음 하는 아이에게는
 * 절대 시간이 아니라 "첫날 잰 시간의 절반" 을 1차 목표로 삼으라고 한다 — 결국
 * 견줄 상대는 남이 아니라 어제의 자기다.
 * (조사 원본: `docs/research/2026-09-10-가게야마-100칸계산-시간기준.md`)
 */

import { supabase } from '@/lib/supabase';

export interface DrillRecord {
  durationSec: number;
  op: string;
  cells: number;
  levelId: number;
  /**
   * 종이에 풀었나, 화면에 풀었나.
   *
   * 영숙님이 물어서 알았다 — "저기에 종이로 푼 기록을 넣으면 그건 어떻게
   * 합쳐져서 랭킹에 기록되는 거야?" 그때까지는 **그냥 섞이고 있었다.**
   * 창고에는 mode 칸이 있는데 읽어 올 때 빠뜨렸다.
   */
  mode: 'screen' | 'paper';
}

/** 이 아이가 이 활동에서 남긴 기록. 오래된 것이 앞에 온다. */
export async function fetchDrillRecords(
  profileId: string,
  lessonId: string,
): Promise<DrillRecord[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('duration_sec, mode, meta')
    .eq('profile_id', profileId)
    .eq('lesson_id', lessonId)
    .order('created_at', { ascending: true })
    .limit(200);

  // 기록을 못 읽어도 문제는 풀 수 있어야 하므로 화면을 막지 않는다.
  if (error || !data) return [];

  return data
    .map((r) => {
      const meta = (r.meta ?? {}) as Record<string, unknown>;
      return {
        durationSec: r.duration_sec ?? 0,
        op: typeof meta.op === 'string' ? meta.op : '',
        cells: typeof meta.cells === 'number' ? meta.cells : 0,
        levelId: typeof meta.levelId === 'number' ? meta.levelId : 0,
        // 옛 기록에는 mode 가 없을 수 있다. 그때는 화면으로 본다 — 종이 기록은
        // 나중에 생긴 길이다.
        mode: r.mode === 'paper' ? ('paper' as const) : ('screen' as const),
      };
    })
    .filter((r) => r.durationSec > 0);
}

/**
 * 같은 조건의 기록만 고른다.
 *
 * 덧셈 25칸과 나눗셈 100칸을 같은 줄에 놓고 견줄 수는 없다. 셈·단계·칸 수가
 * 모두 같아야 견줄 만한 기록이다.
 *
 * **종이와 화면도 가른다.** 영숙님이 물어서 고쳤다 — 그 전에는 섞였다.
 * 화면에서는 숫자를 눌러 넣고 종이에서는 연필로 쓴다. 쓰는 쪽이 칸마다 몇 초씩
 * 더 걸리므로, 섞어 두면 **종이로 아무리 잘해도 화면 기록을 못 깬다.**
 *
 * 그러면 일이 거꾸로 된다. 계산 연습은 종이로 하는 것이 이 집의 규칙인데,
 * 정작 종이로 한 날은 기록이 나빠 보여서 아이가 화면만 하려 든다.
 */
export function matching(
  records: DrillRecord[],
  op: string,
  levelId: number,
  cells: number,
  mode: 'screen' | 'paper',
): DrillRecord[] {
  return records.filter(
    (r) => r.op === op && r.levelId === levelId && r.cells === cells && r.mode === mode,
  );
}

export interface DrillHistory {
  count: number;
  /** 맨 처음 잰 시간 */
  firstSec: number | null;
  /** 가장 빨랐던 시간 */
  bestSec: number | null;
}

export function summarize(records: DrillRecord[]): DrillHistory {
  if (records.length === 0) return { count: 0, firstSec: null, bestSec: null };
  return {
    count: records.length,
    firstSec: records[0]!.durationSec,
    bestSec: Math.min(...records.map((r) => r.durationSec)),
  };
}

/**
 * 아이에게 보여 줄 지난 기록 몇 개.
 *
 * 영숙님이 내준 일이다 — **"100칸 계산을 시간 로그를 아이도 볼 수 있게 할 수
 * 있을까? 본인이 스스로 빨라졌다는 걸 느낄 수 있게 해보고 싶어."**
 *
 * 그동안은 "지금까지 가장 빠른 기록 3분 20초" 한 줄뿐이었다. 그것으로는
 * **빨라지고 있다는 것이 보이지 않는다.** 숫자 하나는 결과일 뿐이고, 줄어드는
 * 모습은 여러 번을 나란히 놓아야 보인다.
 *
 * 여덟 번까지만 보여 준다. 태블릿 한 화면에 들어가야 하고, 너무 오래된 기록은
 * 지금의 자기와 견줄 상대가 아니다.
 */
export const SHOWN = 8;

export function recent(records: DrillRecord[], limit = SHOWN): DrillRecord[] {
  return records.slice(-limit);
}

/**
 * 처음보다 얼마나 빨라졌는가.
 *
 * **처음 잰 시간과 견준다.** 가게야마 학습법도 "첫날 잰 시간의 절반" 을 첫
 * 목표로 삼으라고 한다. 아이가 느껴야 하는 것은 "나는 빨라지고 있다" 이지
 * "나는 아직 2분이 아니다" 가 아니다.
 *
 * 두 번 넘게 한 뒤에야 말이 된다. 한 번뿐이면 견줄 것이 없다.
 */
export function improvement(records: DrillRecord[]): number | null {
  if (records.length < 2) return null;
  const first = records[0]!.durationSec;
  const best = Math.min(...records.map((r) => r.durationSec));
  return first > best ? first - best : null;
}

/**
 * 이번에 잰 시간이 지난 기록과 견주어 어떤가.
 *
 * 처음이면 그 사실을, 줄었으면 얼마나 줄었는지, 못 미쳤으면 최고 기록이 얼마인지
 * 알려준다. **못 미쳤다고 나무라지 않는다** — 다음에 줄이면 되는 일이다.
 */
export function compareToHistory(
  sec: number,
  history: DrillHistory,
): { kind: 'first' | 'best' | 'slower'; deltaSec: number } {
  if (history.bestSec === null) return { kind: 'first', deltaSec: 0 };
  if (sec < history.bestSec) {
    return { kind: 'best', deltaSec: history.bestSec - sec };
  }
  return { kind: 'slower', deltaSec: sec - history.bestSec };
}
