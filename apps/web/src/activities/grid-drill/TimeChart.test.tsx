import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TimeChart } from './TimeChart';
import type { DrillRecord } from './records';

function logOf(...seconds: number[]): DrillRecord[] {
  return seconds.map((durationSec) => ({
    durationSec,
    op: 'add',
    cells: 100,
    levelId: 1,
    mode: 'screen' as const,
  }));
}

function bars() {
  return screen.getAllByTestId('time-bar');
}

/** 막대 옆에 적힌 시간. 막대 안이 아니라 밖에 적는다. */
function labels() {
  return screen.getAllByTestId('time-label');
}

/** 막대 길이를 퍼센트 숫자로. */
function widthOf(el: HTMLElement): number {
  return Number(el.style.width.replace('%', ''));
}

describe('TimeChart', () => {
  it('한 번뿐이면 그리지 않는다', () => {
    // 견줄 상대가 없으면 막대 하나가 꽉 차 있을 뿐 아무것도 알려주지 못한다.
    render(<TimeChart records={logOf(240)} />);
    expect(screen.queryByTestId('time-chart')).not.toBeInTheDocument();
  });

  it('기록마다 막대를 하나씩 그린다', () => {
    render(<TimeChart records={logOf(300, 280, 250)} />);
    expect(bars()).toHaveLength(3);
  });

  it('빠를수록 막대가 짧다', () => {
    // 이것이 이 그림의 전부다 — 영숙님이 내준 일, "본인이 스스로 빨라졌다는
    // 걸 느낄 수 있게."
    render(<TimeChart records={logOf(300, 200, 100)} />);
    const [slow, mid, fast] = bars();
    expect(widthOf(slow!)).toBeGreaterThan(widthOf(mid!));
    expect(widthOf(mid!)).toBeGreaterThan(widthOf(fast!));
  });

  it('제일 오래 걸린 것이 꽉 찬 막대다', () => {
    // 0초부터 그리면 막대들이 다 비슷해서 차이가 안 보인다.
    render(<TimeChart records={logOf(300, 150)} />);
    expect(widthOf(bars()[0]!)).toBe(100);
  });

  it('아주 빨라도 막대가 남아 있다', () => {
    // 5초짜리를 길이대로 그리면 1%도 안 되어 아예 사라진다.
    render(<TimeChart records={logOf(600, 5)} />);
    expect(widthOf(bars()[1]!)).toBeGreaterThanOrEqual(8);
  });

  it('시간은 막대 밖에 적는다', () => {
    // 막대 안에 넣으면 빨라서 막대가 짧아질 때 글씨가 넘쳐 흐른다.
    render(<TimeChart records={logOf(600, 5)} />);
    expect(bars()[1]!.textContent).toBe('');
    expect(labels()[1]!.textContent).toContain('0:05');
  });

  it('제일 빨랐던 날에만 🏅 가 붙는다', () => {
    render(<TimeChart records={logOf(300, 180, 250)} />);
    const best = bars().filter((b) => b.getAttribute('data-best') === 'yes');
    expect(best).toHaveLength(1);
    // 이 활동의 타이머와 같은 모양으로 적는다.
    expect(labels()[1]!.textContent).toContain('3:00');
  });

  it('느렸던 날도 지우지 않는다', () => {
    // 잘한 날만 남기면 아이가 느린 날에 아예 안 하게 된다.
    render(<TimeChart records={logOf(180, 400, 190)} />);
    expect(bars()).toHaveLength(3);
    expect(labels()[1]!.textContent).toContain('6:40');
  });

  it('방금 한 판을 짚어 준다', () => {
    render(<TimeChart records={logOf(300, 280)} justNow={280} />);
    const now = bars().filter((b) => b.getAttribute('data-now') === 'yes');
    expect(now).toHaveLength(1);
    expect(labels()[1]!.textContent).toContain('4:40');
  });

  it('시간을 읽을 수 있게 적어 둔다', () => {
    render(<TimeChart records={logOf(125, 95)} />);
    expect(labels()[0]!.textContent).toContain('2:05');
    expect(labels()[1]!.textContent).toContain('1:35');
  });
});
