import { beforeEach, describe, expect, it } from 'vitest';
import {
  bestOf,
  goalsFor,
  medalOf,
  medalRanges,
  nextUp,
  saveBest,
  timeText,
} from './record';

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, v),
  } as Storage;
}

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', {
    value: memoryStorage(),
    configurable: true,
  });
});

describe('메달', () => {
  it('빠를수록 좋은 메달을 받는다', () => {
    // 영숙님이 정했다 — "시간 범위를 금, 은, 동으로 정해 두고 메달을
    // 표시하는 건 어때?"
    expect(medalOf(20, 10, false)).toBe('gold');
    expect(medalOf(45, 10, false)).toBe('silver');
    expect(medalOf(70, 10, false)).toBe('bronze');
    expect(medalOf(200, 10, false)).toBeNull();
  });

  it('금 위에 딱 걸리면 그 메달을 준다', () => {
    // 30초가 금메달 금이면 30초도 금메달이다. 1초 때문에 깎지 않는다.
    expect(medalOf(30, 10, false)).toBe('gold');
    expect(medalOf(50, 10, false)).toBe('silver');
    expect(medalOf(75, 10, false)).toBe('bronze');
  });

  it('5 만들기는 금이 더 빠듯하다', () => {
    // 짝이 두 가지뿐이라 더 빨리 끝난다.
    expect(goalsFor(5, false).gold).toBeLessThan(goalsFor(10, false).gold);
  });

  it('그림으로 보는 판은 금을 넉넉히 준다', () => {
    // 그림을 세는 데 시간이 더 걸린다. 같은 잣대로 재면 시윤이는 메달을
    // 하나도 못 받는다.
    expect(goalsFor(10, true).gold).toBeGreaterThan(goalsFor(10, false).gold);
    expect(medalOf(40, 10, true)).toBe('gold');
    expect(medalOf(40, 10, false)).toBe('silver');
  });

  it('금이 좋은 메달일수록 빠듯하다', () => {
    const g = goalsFor(10, false);
    expect(g.gold).toBeLessThan(g.silver);
    expect(g.silver).toBeLessThan(g.bronze);
  });
});

describe('다음에 겨눌 메달', () => {
  it('아직 못 받은 메달과 그 시간을 알려 준다', () => {
    expect(nextUp(200, 10, false)).toEqual({ medal: 'bronze', sec: 75 });
    expect(nextUp(70, 10, false)).toEqual({ medal: 'silver', sec: 50 });
    expect(nextUp(45, 10, false)).toEqual({ medal: 'gold', sec: 30 });
  });

  it('금메달이면 더 겨눌 것이 없다', () => {
    expect(nextUp(20, 10, false)).toBeNull();
  });
});

describe('시간 범위', () => {
  it('금·은·동 차례로 범위를 알려 준다', () => {
    // 고르는 화면에 펼쳐 둔다. 범위를 안 보여 주면 무엇을 겨누는지 모른다.
    const rows = medalRanges(10, false);
    expect(rows.map((r) => r.medal)).toEqual(['gold', 'silver', 'bronze']);
    expect(rows[0]!.text).toContain('30초');
    expect(rows[1]!.text).toContain('50초');
  });
});

describe('최고 기록', () => {
  it('첫 판은 기록이 된다', () => {
    expect(saveBest('rayun', 10, false, 40)).toBe(true);
    expect(bestOf('rayun', 10, false)).toBe(40);
  });

  it('더 빠른 판만 기록을 밀어낸다', () => {
    saveBest('rayun', 10, false, 40);
    expect(saveBest('rayun', 10, false, 55)).toBe(false);
    expect(bestOf('rayun', 10, false)).toBe(40);
    expect(saveBest('rayun', 10, false, 31)).toBe(true);
    expect(bestOf('rayun', 10, false)).toBe(31);
  });

  it('아이마다 기록이 따로 있다', () => {
    // 영숙님이 물어서 알았다 — "저 최고기록은 개인에게만 적용되는 거야?"
    // 세 아이가 태블릿 한 대를 같이 쓴다. 기록이 하나뿐이면 시윤이는 라윤이가
    // 세운, 깰 수 없는 기록을 보게 된다.
    saveBest('rayun', 10, false, 22);
    expect(bestOf('siyun', 10, false)).toBeNull();
    expect(saveBest('siyun', 10, false, 90)).toBe(true);
    expect(bestOf('rayun', 10, false)).toBe(22);
  });

  it('그림으로 본 기록과 숫자만 본 기록을 따로 센다', () => {
    // 섞으면 시윤이가 그림을 끊는 순간 기록이 영영 안 깨져서 그림으로
    // 되돌아가 버린다.
    saveBest('siyun', 10, true, 80);
    expect(bestOf('siyun', 10, false)).toBeNull();
    expect(bestOf('siyun', 10, true)).toBe(80);
  });

  it('5 만들기와 10 만들기도 따로 센다', () => {
    saveBest('rayun', 5, false, 18);
    expect(bestOf('rayun', 10, false)).toBeNull();
  });
});

describe('시간 읽기', () => {
  it('1분이 넘으면 분으로 끊어 읽는다', () => {
    expect(timeText(45)).toBe('45초');
    expect(timeText(60)).toBe('1분');
    expect(timeText(93)).toBe('1분 33초');
  });
});
