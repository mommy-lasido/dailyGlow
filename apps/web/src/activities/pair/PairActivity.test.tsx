import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PairActivity } from './PairActivity';
import { useProfile, type ProfileRow } from '@/stores/profile';
import type { ActivityLesson, ActivityResult } from '@/activities/types';

vi.mock('@/lib/confetti', () => ({ spawnConfetti: () => {} }));

const lesson: ActivityLesson = {
  id: 'pair',
  title: '짝 찾기',
  activity_kind: 'pair',
  config: {},
  childLevel: 1,
};

function setChild(readingLevel: string) {
  useProfile.setState({
    profile: { id: 'u1', display_name: '아이', reading_level: readingLevel } as ProfileRow,
    levels: {},
    status: 'ready',
  });
}

function renderActivity(onFinish: (r: ActivityResult) => void = () => {}) {
  return render(
    <MemoryRouter>
      <PairActivity lesson={lesson} onFinish={onFinish} />
    </MemoryRouter>,
  );
}

/** 놀이를 고른다. */
function choose(game: string) {
  const button = screen
    .getAllByTestId('pair-game')
    .find((b) => b.getAttribute('data-game') === game);
  fireEvent.click(button!);
}

/** 카드 짝 맞추기로 들어간다 — 놀이를 고르고 목표를 고른다. */
function start(target: 5 | 10 = 10) {
  choose('cards');
  const button = screen
    .getAllByTestId('pair-target')
    .find((b) => b.getAttribute('data-target') === String(target));
  fireEvent.click(button!);
}

/** 화면의 카드를 숫자로 찾는다. 이미 맞춘 것은 빼고. */
function cards() {
  return screen
    .getAllByTestId('pair-card')
    .filter((c) => c.getAttribute('data-gone') !== 'yes');
}

describe('PairActivity', () => {
  beforeEach(() => setChild('fluent'));

  it('놀이 넷 중에 고르게 한다', () => {
    renderActivity();
    const games = screen.getAllByTestId('pair-game').map((b) => b.getAttribute('data-game'));
    expect(games).toEqual(['cards', 'friend', 'blank', 'daily']);
  });

  it('카드 짝 맞추기는 5와 10 중에 고른다', () => {
    renderActivity();
    choose('cards');
    const targets = screen.getAllByTestId('pair-target').map((b) => b.getAttribute('data-target'));
    expect(targets).toEqual(['5', '10']);
  });

  it('카드 열 장으로 다섯 쌍을 맞춘다', () => {
    renderActivity();
    start();
    expect(cards()).toHaveLength(10);
    expect(screen.getByText(/5쌍 남았어요/)).toBeInTheDocument();
  });

  it('짝을 맞추면 카드가 사라진다', () => {
    renderActivity();
    start();

    const list = cards();
    const first = list[0]!;
    const need = 10 - Number(first.getAttribute('data-value'));
    const match = list.slice(1).find((c) => Number(c.getAttribute('data-value')) === need)!;

    fireEvent.click(first);
    fireEvent.click(match);

    expect(cards()).toHaveLength(8);
    expect(screen.getByText(/4쌍 남았어요/)).toBeInTheDocument();
  });

  it('짝이 아니면 알려주고 카드는 남는다', () => {
    renderActivity();
    start();

    const list = cards();
    const first = list[0]!;
    const value = Number(first.getAttribute('data-value'));
    const wrong = list.slice(1).find((c) => Number(c.getAttribute('data-value')) !== 10 - value);
    if (!wrong) return; // 모든 카드가 짝인 드문 판

    fireEvent.click(first);
    fireEvent.click(wrong);

    expect(screen.getByText(/10이 안 돼요/)).toBeInTheDocument();
    expect(cards()).toHaveLength(10);
  });

  it('같은 카드를 다시 누르면 고른 것이 풀린다', () => {
    renderActivity();
    start();
    const first = cards()[0]!;
    fireEvent.click(first);
    fireEvent.click(first);
    // 아무 일도 일어나지 않는다 — 카드가 그대로 열 장이다.
    expect(cards()).toHaveLength(10);
    expect(screen.queryByText(/10이 안 돼요/)).not.toBeInTheDocument();
  });

  it('그림은 평소에 숨어 있다', () => {
    // 단계를 그림/숫자로 가르지 않는다. 아이가 스스로 꺼내 본다.
    renderActivity();
    start();
    expect(screen.queryByTestId('card-picture')).not.toBeInTheDocument();
  });

  it('꾹 누르면 그림이 뜬다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();

    fireEvent.pointerDown(cards()[0]!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByTestId('card-picture')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('손을 떼면 그림이 사라진다', () => {
    // 들여다본 것이지 켜 둔 것이 아니다.
    vi.useFakeTimers();
    renderActivity();
    start();

    const card = cards()[0]!;
    fireEvent.pointerDown(card);
    act(() => vi.advanceTimersByTime(400));
    fireEvent.pointerUp(card);
    expect(screen.queryByTestId('card-picture')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('짧게 누르면 그림 없이 고르기만 한다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();

    const card = cards()[0]!;
    fireEvent.pointerDown(card);
    act(() => vi.advanceTimersByTime(100));
    fireEvent.pointerUp(card);
    expect(screen.queryByTestId('card-picture')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('10 만들기는 십틀로 보여준다', () => {
    // 7 카드의 빈칸 셋이 3 카드의 채운 칸 셋과 똑같이 생겼다.
    vi.useFakeTimers();
    renderActivity();
    start(10);
    fireEvent.pointerDown(cards()[0]!);
    act(() => vi.advanceTimersByTime(400));
    // 십틀은 칸 열 개다.
    expect(screen.getByTestId('card-picture').children).toHaveLength(10);
    vi.useRealTimers();
  });

  it('5 만들기는 주사위 눈으로 보여준다', () => {
    // 다섯까지는 세지 않고 한눈에 들어오는 모양이 있다.
    vi.useFakeTimers();
    renderActivity();
    start(5);
    fireEvent.pointerDown(cards()[0]!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByTestId('card-picture').textContent).toMatch(/[⚀⚁⚂⚃⚄]/);
    vi.useRealTimers();
  });

  it('5 만들기도 할 수 있다', () => {
    renderActivity();
    start(5);
    expect(screen.getByText('5 만들기')).toBeInTheDocument();
    expect(cards()).toHaveLength(10);
  });

  it('고르기로 돌아갈 수 있다', () => {
    renderActivity();
    start();
    fireEvent.click(screen.getByRole('button', { name: /다시 고르기/ }));
    expect(screen.getAllByTestId('pair-game')).toHaveLength(4);
  });

  // ── 빠르기를 재는 놀이 셋 ───────────────────────────

  it('친구 수 퀴즈가 열린다', () => {
    renderActivity();
    choose('friend');
    expect(screen.getByTestId('quiz-question').textContent).toMatch(/의 친구 \d+은\?/);
    expect(screen.getAllByTestId('quiz-choice')).toHaveLength(3);
  });

  it('빈칸 채우기는 식으로 묻는다', () => {
    renderActivity();
    choose('blank');
    expect(screen.getByTestId('quiz-question').textContent).toContain('□');
    expect(screen.getByTestId('quiz-question').textContent).toContain('=');
  });

  it('오늘의 숫자는 요령 카드를 띄워 둔다', () => {
    // 그 수를 하루 파고드는 날이라 요령이 늘 보여야 한다.
    renderActivity();
    choose('daily');
    expect(screen.getByTestId('trick-card')).toBeInTheDocument();
    expect(screen.getByTestId('trick-card').textContent).toContain('요령');
  });

  it('빨리 맞히면 ⭐ 가 뜬다', () => {
    renderActivity();
    choose('friend');

    const question = screen.getByTestId('quiz-question').textContent ?? '';
    const [, target, given] = question.match(/(\d+)의 친구 (\d+)/)!;
    const answer = Number(target) - Number(given);

    const right = screen
      .getAllByTestId('quiz-choice')
      .find((b) => b.getAttribute('data-value') === String(answer))!;
    fireEvent.click(right);

    expect(screen.getByTestId('quiz-mark').textContent).toBe('⭐');
  });

  it('틀리면 답을 알려주지 않고 요령만 짚어 준다', () => {
    renderActivity();
    choose('friend');

    const question = screen.getByTestId('quiz-question').textContent ?? '';
    const [, target, given] = question.match(/(\d+)의 친구 (\d+)/)!;
    const answer = Number(target) - Number(given);

    const wrong = screen
      .getAllByTestId('quiz-choice')
      .find((b) => b.getAttribute('data-value') !== String(answer))!;
    fireEvent.click(wrong);

    expect(screen.getByTestId('quiz-mark').textContent).toContain('다시');
    expect(screen.getByTestId('quiz-hint')).toBeInTheDocument();
    // 힌트에 답이 그대로 적혀 있으면 생각할 일이 없어진다.
    expect(screen.getByTestId('quiz-hint').textContent).not.toMatch(
      new RegExp(`(^|[^0-9])${answer}([^0-9]|$)`),
    );
  });

  it('아직 못 읽는 아이는 5의 친구부터 한다', () => {
    setChild('pre_reader');
    renderActivity();
    choose('friend');
    expect(screen.getByTestId('quiz-question').textContent).toContain('5의 친구');
  });

  it('읽는 아이는 10의 친구부터 한다', () => {
    setChild('fluent');
    renderActivity();
    choose('friend');
    expect(screen.getByTestId('quiz-question').textContent).toContain('10의 친구');
  });
});
