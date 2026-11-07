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

  it('손을 떼도 그림이 그대로 남는다', () => {
    // 영숙님이 바로잡았다 — 사라지면 다른 카드와 견줄 수가 없다.
    vi.useFakeTimers();
    renderActivity();
    start();

    const card = cards()[0]!;
    fireEvent.pointerDown(card);
    act(() => vi.advanceTimersByTime(400));
    fireEvent.pointerUp(card);
    expect(screen.getByTestId('card-picture')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('여러 장을 그림으로 바꿔 놓고 견줄 수 있다', () => {
    // 짝을 찾으려면 둘을 같이 봐야 한다.
    vi.useFakeTimers();
    renderActivity();
    start();

    for (const card of cards().slice(0, 3)) {
      fireEvent.pointerDown(card);
      act(() => vi.advanceTimersByTime(400));
      fireEvent.pointerUp(card);
    }
    expect(screen.getAllByTestId('card-picture')).toHaveLength(3);
    vi.useRealTimers();
  });

  it('다시 꾹 누르면 숫자로 돌아온다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();

    const card = cards()[0]!;
    for (let i = 0; i < 2; i += 1) {
      fireEvent.pointerDown(card);
      act(() => vi.advanceTimersByTime(400));
      fireEvent.pointerUp(card);
    }
    expect(screen.queryByTestId('card-picture')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('그림으로 바뀐 카드에는 숫자가 없다', () => {
    // 숫자와 그림을 같이 두면 아이가 숫자만 본다.
    vi.useFakeTimers();
    renderActivity();
    start(10);

    const card = cards()[0]!;
    const value = card.getAttribute('data-value')!;
    fireEvent.pointerDown(card);
    act(() => vi.advanceTimersByTime(400));
    fireEvent.pointerUp(card);
    expect(card.textContent).not.toContain(value);
    vi.useRealTimers();
  });

  it('카드에 안내 글자를 얹지 않는다', () => {
    // 하는 법은 아래 한 줄로 충분하다.
    renderActivity();
    start();
    for (const card of cards()) {
      expect(card.textContent).not.toContain('꾹');
    }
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

  it('5 만들기는 다섯 칸으로 보여준다', () => {
    vi.useFakeTimers();
    renderActivity();
    start(5);
    fireEvent.pointerDown(cards()[0]!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByTestId('card-picture').children).toHaveLength(5);
    vi.useRealTimers();
  });

  it('채운 칸은 그림, 빈칸은 점선이다', () => {
    // 빈칸이 몇 개인지 보여야 "몇 개 모자란지" 가 드러난다.
    vi.useFakeTimers();
    renderActivity();
    start(10);

    const card = cards()[0]!;
    const value = Number(card.getAttribute('data-value'));
    fireEvent.pointerDown(card);
    act(() => vi.advanceTimersByTime(400));

    const picture = screen.getByTestId('card-picture');
    const face = picture.getAttribute('data-face')!;
    // 그림이 값만큼 들어 있다.
    expect([...(picture.textContent ?? '')].join('').split(face).length - 1).toBe(value);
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

  it('스위치 하나로 모두 그림이 된다', () => {
    // 영숙님이 짚었다 — "시윤이는 어차피 다 그림으로 보는데 하나하나 바꿔야
    // 한다." 다 볼 아이에게 열 번을 누르게 할 까닭이 없다.
    renderActivity();
    start();
    expect(screen.queryAllByTestId('card-picture')).toHaveLength(0);

    fireEvent.click(screen.getByTestId('show-all'));
    expect(screen.getAllByTestId('card-picture')).toHaveLength(10);
  });

  it('스위치를 다시 누르면 숫자로 돌아간다', () => {
    renderActivity();
    start();
    fireEvent.click(screen.getByTestId('show-all'));
    fireEvent.click(screen.getByTestId('show-all'));
    expect(screen.queryAllByTestId('card-picture')).toHaveLength(0);
  });

  it('스위치를 켜도 카드를 고를 수 있다', () => {
    // 그림으로 보는 중에도 짝을 맞춰야 한다.
    renderActivity();
    start();
    fireEvent.click(screen.getByTestId('show-all'));

    const list = cards();
    const first = list[0]!;
    const need = 10 - Number(first.getAttribute('data-value'));
    const match = list.slice(1).find((c) => Number(c.getAttribute('data-value')) === need)!;

    fireEvent.click(first);
    fireEvent.click(match);
    expect(cards()).toHaveLength(8);
  });

  it('한 장씩 뒤집는 것도 그대로 된다', () => {
    // 라윤이가 한두 장만 확인하고 싶을 때가 있다.
    vi.useFakeTimers();
    renderActivity();
    start();

    fireEvent.pointerDown(cards()[0]!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getAllByTestId('card-picture')).toHaveLength(1);
    vi.useRealTimers();
  });
});
