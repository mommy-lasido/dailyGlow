import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DictationActivity } from './DictationActivity';
import type { ActivityLesson, ActivityResult } from '@/activities/types';

vi.mock('@/lib/confetti', () => ({ spawnConfetti: () => {} }));
const speak = vi.hoisted(() => vi.fn());
vi.mock('@/lib/speak', () => ({ speak, canSpeak: () => true }));

function lessonAt(stage: number, grade = 0): ActivityLesson {
  return {
    id: 'dictation',
    title: '받아쓰기',
    activity_kind: 'dictation',
    config: { grade },
    childLevel: stage,
  };
}

function renderActivity(
  stage = 22,
  onFinish: (r: ActivityResult) => void = () => {},
  grade = 0,
) {
  return render(
    <MemoryRouter>
      <DictationActivity lesson={lessonAt(stage, grade)} onFinish={onFinish} />
    </MemoryRouter>,
  );
}

/** 갈래를 고르고 받아쓰기 화면으로 들어간다. */
function start(kind = 'word') {
  const button = screen
    .getAllByTestId('dictation-kind')
    .find((b) => b.getAttribute('data-kind') === kind);
  fireEvent.click(button!);
}

describe('DictationActivity', () => {
  it('아이 단계에 맞는 갈래만 보여준다', () => {
    renderActivity(5);
    const kinds = screen.getAllByTestId('dictation-kind').map((b) => b.getAttribute('data-kind'));
    expect(kinds).toContain('letter');
    expect(kinds).toContain('word');
    expect(kinds).not.toContain('sentence');
  });

  it('아직 이른 아이에게는 없다고 말해 준다', () => {
    // 빈 화면으로 두지 않는다.
    renderActivity(1);
    expect(screen.getByText(/아직 받아쓰기를 할 단계가 아니에요/)).toBeInTheDocument();
  });

  it('받아쓰는 동안 글자를 보여주지 않는다', () => {
    // 보이면 받아쓰기가 아니라 베껴쓰기가 된다.
    renderActivity();
    start();
    expect(screen.queryByTestId('answer-sheet')).not.toBeInTheDocument();
    // 쓸 자리는 있지만 그 안에 글자는 없다. 번호와 스피커만 있다.
    for (const row of screen.getAllByTestId('dictation-row')) {
      expect(row.textContent ?? '').not.toMatch(/[가-힣]/);
    }
  });

  it('번호를 누르면 읽어주고, 몇 번이든 다시 들을 수 있다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();
    speak.mockClear();

    const first = screen.getAllByTestId('dictation-say')[0]!;
    fireEvent.click(first);
    expect(speak).toHaveBeenCalledTimes(1);

    // 한 번 읽고 잠깐 쉬었다가 한 번 더 읽어 준다.
    vi.advanceTimersByTime(3000);
    expect(speak).toHaveBeenCalledTimes(2);

    // 다시 눌러도 또 들린다.
    speak.mockClear();
    fireEvent.click(first);
    expect(speak).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('다 쓰기 전에는 답이 없다', () => {
    renderActivity();
    start();
    expect(screen.queryByTestId('answer-sheet')).not.toBeInTheDocument();
  });

  it('답은 화면에서만 보고 종이로 뽑지 않는다', () => {
    // 아이가 쓴 종이를 들고 화면을 보면 되므로 한 장을 더 뽑을 까닭이 없다.
    renderActivity();
    start();
    fireEvent.click(screen.getByTestId('dictation-done'));
    expect(screen.getByTestId('answer-sheet')).toBeInTheDocument();
    expect(screen.queryByTestId('print-answer')).not.toBeInTheDocument();
    // 인쇄 단추는 받아쓰기 종이 것 하나뿐이다.
    expect(screen.getAllByRole('button', { name: /인쇄/ })).toHaveLength(1);
  });

  it('한 글자가 답이면 네모 칸도 하나다', () => {
    // 칸의 수가 곧 힌트다. 한 글자인데 칸이 둘이면 두 글자인 줄 안다.
    renderActivity(22);
    start('letter');
    for (const row of screen.getAllByTestId('dictation-row')) {
      // 번호 단추 하나 + 네모 칸 하나.
      expect(row.querySelectorAll('span.block').length).toBeLessThanOrEqual(1);
    }
  });

  it('다 썼다고 하면 그때 답안지가 나온다', () => {
    renderActivity();
    start();
    fireEvent.click(screen.getByTestId('dictation-done'));

    expect(screen.getByTestId('answer-sheet')).toBeInTheDocument();
    const answers = screen.getAllByTestId('answer-row');
    expect(answers.length).toBeGreaterThan(0);
    // 답안지에는 번호와 정답이 함께 있다.
    expect(answers[0]!.textContent).toMatch(/1\S/);
  });

  it('종이에 쓴 것이라 채점하지 않고 "했다" 만 남긴다', () => {
    const onFinish = vi.fn();
    renderActivity(22, onFinish);
    start();
    fireEvent.click(screen.getByTestId('dictation-done'));

    const result = onFinish.mock.calls[0]![0] as ActivityResult;
    expect(result.mode).toBe('paper');
    expect(result.correctCount).toBe(result.totalCount);
    expect((result.meta as { scored?: boolean }).scored).toBe(false);
  });

  it('갈래 고르기로 돌아갈 수 있다', () => {
    renderActivity();
    start();
    fireEvent.click(screen.getByRole('button', { name: /다시 고르기/ }));
    expect(screen.getAllByTestId('dictation-kind').length).toBeGreaterThan(0);
  });

  it('다른 것으로 바꾸면 문제가 새로 나온다', () => {
    renderActivity();
    start();
    const before = screen.getAllByTestId('dictation-row').length;
    fireEvent.click(screen.getByRole('button', { name: /다른 것으로/ }));
    expect(screen.getAllByTestId('dictation-row')).toHaveLength(before);
  });

  it('라윤이에게는 맞춤법 받아쓰기가 보인다', () => {
    renderActivity(35, () => {}, 3);
    const kinds = screen.getAllByTestId('dictation-kind').map((b) => b.getAttribute('data-kind'));
    expect(kinds).toContain('spelling');
  });

  it('시윤이에게는 맞춤법 받아쓰기가 안 보인다', () => {
    // 한글을 다 뗀 뒤의 일이다.
    renderActivity(22, () => {}, 0);
    const kinds = screen.getAllByTestId('dictation-kind').map((b) => b.getAttribute('data-kind'));
    expect(kinds).not.toContain('spelling');
  });

  it('맞춤법 받아쓰기는 문장을 통째로 읽어 준다', () => {
    // 낱말씩 끊어 읽으면 어디서 띄울지를 알려주게 된다.
    renderActivity(35, () => {}, 3);
    start('spelling');
    speak.mockClear();
    fireEvent.click(screen.getAllByTestId('dictation-say')[0]!);

    expect(speak).toHaveBeenCalledTimes(1);
    const [text, rate] = speak.mock.calls[0]!;
    expect(String(text)).toContain(' ');
    // 들으면서 손으로 써야 하므로 평소보다 느리게 읽는다.
    expect(Number(rate)).toBeLessThan(0.9);
  });

  it('번호가 곧 스피커다 — 쓸 칸 바로 옆에 있다', () => {
    // 듣는 칸을 따로 아래에 두면 아이가 쓰는 자리와 듣는 자리를 오가야 한다.
    renderActivity();
    start();

    const rows = screen.getAllByTestId('dictation-row');
    const says = screen.getAllByTestId('dictation-say');
    expect(says).toHaveLength(rows.length);

    // 스피커 단추가 쓸 줄 안에 들어 있다.
    for (let i = 0; i < rows.length; i += 1) {
      expect(rows[i]!.contains(says[i]!)).toBe(true);
      expect(says[i]!.textContent).toContain('🔊');
    }
  });

  it('듣는 칸을 따로 두지 않는다', () => {
    renderActivity();
    start();
    expect(screen.queryByText(/번호를 누르면 읽어줘요/)).toBeInTheDocument();
    // 같은 안내가 두 번 나오지 않는다.
    expect(screen.getAllByText(/번호를 누르면 읽어줘요/)).toHaveLength(1);
  });

  it('스피커 단추에 몇 번인지 읽히는 이름이 붙어 있다', () => {
    renderActivity();
    start();
    expect(screen.getByRole('button', { name: '1번 읽어주기' })).toBeInTheDocument();
  });

  it('단계마다 그림이 다르다', () => {
    // 넷이 모두 같은 연습지 그림이라 고르는 화면이 네 줄 똑같아 보였다.
    // 영숙님이 단계마다 한 장씩 그려 주었다.
    renderActivity();

    const kinds = screen.getAllByTestId('dictation-kind').map((b) => b.getAttribute('data-kind'));
    const icons = screen.getAllByTestId('activity-icon').map((i) => i.getAttribute('data-icon'));
    expect(icons).toEqual(kinds.map((k) => `dictation:${k}`));
    // 같은 그림이 두 번 쓰이지 않는다.
    expect(new Set(icons).size).toBe(icons.length);
  });
});
