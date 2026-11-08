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

/** 이 프로젝트의 다른 테스트와 같은 방식 — jsdom 에 창고를 끼워 준다. */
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

/** 빈칸 채우기로 들어간다 — 놀이를 고르고 단계를 고른다. */
function chooseBlank(level: 'five' | 'ten' | 'big') {
  choose('blank');
  const button = screen
    .getAllByTestId('blank-level')
    .find((b) => b.getAttribute('data-level') === level);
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

/**
 * 판을 끝까지 비운다. 짝을 다 맞추면 0.6초 뒤에 끝난 화면이 뜬다.
 *
 * 가짜 시계를 쓰는 동안 React 의 상태가 흐르도록 `act` 로 감싼다.
 */
function clearBoard(target: 5 | 10 = 10) {
  for (let round = 0; round < 5; round += 1) {
    const list = cards();
    if (list.length === 0) break;
    const a = list[0]!;
    const need = target - Number(a.getAttribute('data-value'));
    const b = list.slice(1).find((c) => Number(c.getAttribute('data-value')) === need)!;
    fireEvent.click(a);
    fireEvent.click(b);
  }
  act(() => vi.advanceTimersByTime(700));
}

describe('PairActivity', () => {
  beforeEach(() => {
    setChild('fluent');
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage(),
      configurable: true,
    });
  });

  it('놀이 셋 중에 고르게 한다', () => {
    // 넷이었는데 영숙님이 "친구 수 퀴즈" 를 뺐다 — "10의 친구 3은?" 이라는
    // 문제 자체가 어색했고, 같은 것을 묻는 빈칸 채우기가 이미 있었다.
    renderActivity();
    const games = screen.getAllByTestId('pair-game').map((b) => b.getAttribute('data-game'));
    expect(games).toEqual(['cards', 'blank', 'daily']);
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
    expect(screen.queryByTestId('number-frame')).not.toBeInTheDocument();
  });

  it('꾹 누르면 그림이 뜬다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();

    fireEvent.pointerDown(cards()[0]!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByTestId('number-frame')).toBeInTheDocument();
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
    expect(screen.getByTestId('number-frame')).toBeInTheDocument();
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
    expect(screen.getAllByTestId('number-frame')).toHaveLength(3);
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
    expect(screen.queryByTestId('number-frame')).not.toBeInTheDocument();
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
    expect(screen.queryByTestId('number-frame')).not.toBeInTheDocument();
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
    expect(screen.getByTestId('number-frame').children).toHaveLength(10);
    vi.useRealTimers();
  });

  it('5 만들기는 다섯 칸으로 보여준다', () => {
    vi.useFakeTimers();
    renderActivity();
    start(5);
    fireEvent.pointerDown(cards()[0]!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByTestId('number-frame').children).toHaveLength(5);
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

    const picture = screen.getByTestId('number-frame');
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
    expect(screen.getAllByTestId('pair-game')).toHaveLength(3);
  });

  // ── 빠르기를 재는 놀이 셋 ───────────────────────────

  it('빈칸 채우기는 식으로 묻는다', () => {
    renderActivity();
    chooseBlank('ten');
    expect(screen.getByTestId('quiz-question').textContent).toContain('□');
    expect(screen.getByTestId('quiz-question').textContent).toContain('=');
  });

  // ── 빈칸 채우기의 난이도 ────────────────────────────
  //
  // 영숙님이 물었다 — "빈칸 채우기는 시윤이가 하기 어려울 것 같은데, 이건
  // 난이도 조정을 어떻게 해야 하지?" 늘 10을 물어서였다.

  it('빈칸 채우기는 단계를 먼저 고른다', () => {
    renderActivity();
    choose('blank');
    const levels = screen
      .getAllByTestId('blank-level')
      .map((b) => b.getAttribute('data-level'));
    expect(levels).toEqual(['five', 'ten', 'big']);
  });

  it('5 단계는 5만 묻는다', () => {
    renderActivity();
    chooseBlank('five');
    expect(screen.getByTestId('quiz-question').textContent).toContain('= 5');
  });

  it('오늘의 숫자는 요령 카드를 띄워 둔다', () => {
    // 그 수를 하루 파고드는 날이라 요령이 늘 보여야 한다.
    renderActivity();
    choose('daily');
    expect(screen.getByTestId('trick-card')).toBeInTheDocument();
    expect(screen.getByTestId('trick-card').textContent).toContain('요령');
  });

  it('스위치 하나로 모두 그림이 된다', () => {
    // 영숙님이 짚었다 — "시윤이는 어차피 다 그림으로 보는데 하나하나 바꿔야
    // 한다." 다 볼 아이에게 열 번을 누르게 할 까닭이 없다.
    renderActivity();
    start();
    expect(screen.queryAllByTestId('number-frame')).toHaveLength(0);

    fireEvent.click(screen.getByTestId('show-all'));
    expect(screen.getAllByTestId('number-frame')).toHaveLength(10);
  });

  it('스위치를 다시 누르면 숫자로 돌아간다', () => {
    renderActivity();
    start();
    fireEvent.click(screen.getByTestId('show-all'));
    fireEvent.click(screen.getByTestId('show-all'));
    expect(screen.queryAllByTestId('number-frame')).toHaveLength(0);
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
    expect(screen.getAllByTestId('number-frame')).toHaveLength(1);
    vi.useRealTimers();
  });

  // ── 빠르기 도전 ─────────────────────────────────────
  //
  // 영숙님이 낸 미션이다 — "카드로 맞추는 거에 시간을 체크하거나 해서 빠르게
  // 하는 걸 도전하는 미션을 추가해 보면 어떨까."

  it('놀이하는 동안 시계가 흐른다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();
    expect(screen.getByTestId('pair-clock').textContent).toContain('0초');

    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByTestId('pair-clock').textContent).toContain('3초');
    vi.useRealTimers();
  });

  it('다 찾으면 걸린 시간과 메달이 나온다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();
    clearBoard();

    expect(screen.getByTestId('round-time')).toBeInTheDocument();
    // 가짜 시계에서는 거의 0초라 금메달이 된다.
    expect(screen.getByTestId('round-medal').getAttribute('data-medal')).toBe('gold');
    vi.useRealTimers();
  });

  it('느리면 메달이 없다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();
    // 10 만들기에서 동메달 금은 75초다.
    act(() => vi.advanceTimersByTime(200_000));
    clearBoard();

    expect(screen.getByTestId('round-medal').getAttribute('data-medal')).toBe('none');
    vi.useRealTimers();
  });

  it('놀이하는 동안 지금 받을 메달이 시계에 보인다', () => {
    // 30초를 넘기는 순간 🥇 가 🥈 로 바뀌는 것이 보여야 서두를 마음이 든다.
    vi.useFakeTimers();
    renderActivity();
    start();
    expect(screen.getByTestId('pair-clock').getAttribute('data-medal')).toBe('gold');

    act(() => vi.advanceTimersByTime(40_000));
    expect(screen.getByTestId('pair-clock').getAttribute('data-medal')).toBe('silver');

    act(() => vi.advanceTimersByTime(40_000));
    expect(screen.getByTestId('pair-clock').getAttribute('data-medal')).toBe('none');
    vi.useRealTimers();
  });

  it('첫 판은 최고 기록이 된다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();
    clearBoard();
    expect(screen.getByTestId('new-best')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('더 느린 판은 최고 기록을 밀어내지 않는다', () => {
    vi.useFakeTimers();
    window.localStorage.setItem('dailyglow.pair.best.u1.10.num', '9');
    renderActivity();
    start();
    act(() => vi.advanceTimersByTime(30_000));
    clearBoard();

    expect(screen.queryByTestId('new-best')).not.toBeInTheDocument();
    expect(window.localStorage.getItem('dailyglow.pair.best.u1.10.num')).toBe('9');
    vi.useRealTimers();
  });

  it('최고 기록을 고르는 화면에서 보여 준다', () => {
    // 깰 것이 있다는 걸 알고 들어가야 도전이 된다.
    window.localStorage.setItem('dailyglow.pair.best.u1.10.num', '42');
    renderActivity();
    choose('cards');
    expect(screen.getByTestId('pair-best').textContent).toContain('42초');
  });

  it('그림으로 본 판은 기록을 따로 센다', () => {
    // 섞으면 시윤이가 그림을 끊는 순간 기록이 영영 안 깨져서 그림으로
    // 되돌아가 버린다.
    vi.useFakeTimers();
    renderActivity();
    start();
    fireEvent.click(screen.getByTestId('show-all'));
    clearBoard();

    expect(window.localStorage.getItem('dailyglow.pair.best.u1.10.pic')).not.toBeNull();
    expect(window.localStorage.getItem('dailyglow.pair.best.u1.10.num')).toBeNull();
    vi.useRealTimers();
  });

  it('걸린 시간을 기록으로 넘긴다', () => {
    vi.useFakeTimers();
    let got: ActivityResult | null = null;
    renderActivity((r) => {
      got = r;
    });
    start();
    act(() => vi.advanceTimersByTime(40_000));
    clearBoard();

    expect(got).not.toBeNull();
    // 짝을 다 맞춘 뒤 끝난 화면이 뜨기까지 0.7초가 더 흐른다.
    expect(got!.meta!.seconds).toBe(41);
    // 10 만들기에서 50초 안이면 은메달, 30초 안이면 금메달.
    expect(got!.meta!.medal).toBe('silver');
    vi.useRealTimers();
  });

  // ── 빈칸 채우기의 메달 ──────────────────────────────

  it('빈칸 채우기를 다 풀면 성적과 메달이 나온다', () => {
    // 영숙님이 붙이자고 했다 — "빈칸채우기도 최종스코어를 보여주고 메달을
    // 따는걸 해보자." 전에는 아무 말 없이 고르는 화면으로 돌아갔다.
    vi.useFakeTimers();
    renderActivity();
    chooseBlank('ten');

    for (let i = 0; i < 20 && screen.queryByTestId('quiz-question'); i += 1) {
      const answer = Number(
        screen.getByTestId('quiz-question').textContent!.match(/(\d+) \+ □ = (\d+)/)!.slice(1, 3).reduce((a, b) => String(Number(b) - Number(a))),
      );
      const right = screen
        .getAllByTestId('quiz-choice')
        .find((b) => b.getAttribute('data-value') === String(answer))!;
      fireEvent.click(right);
      act(() => vi.advanceTimersByTime(1000));
    }

    expect(screen.getByTestId('quiz-score')).toBeInTheDocument();
    expect(screen.getByTestId('quiz-medal')).toBeInTheDocument();
    // 가짜 시계에서는 문제마다 0초라 전부 "바로 맞힘" 이 되어 금메달이다.
    expect(screen.getByTestId('quiz-medal').getAttribute('data-medal')).toBe('gold');
    vi.useRealTimers();
  });

  it('빈칸 채우기에 그림틀을 띄우지 않는다', () => {
    // 영숙님이 걷어냈다 — "빈칸채우기는 지금 그림이랑 숫자가 같이 나와있는데
    // 그림은 지워줘. 빈칸채우기는 라윤이가 주로 사용할 것 같아."
    renderActivity();
    chooseBlank('ten');
    expect(screen.queryByTestId('number-frame')).not.toBeInTheDocument();
    expect(screen.queryByTestId('toggle-frame')).not.toBeInTheDocument();
  });

  // ── 영숙님이 그려 준 그림 ───────────────────────────

  it('놀이와 단계마다 그림이 걸려 있다', () => {
    // 아직 글을 못 읽는 시윤이도 자기가 어디에 들어왔는지 그림으로 안다.
    renderActivity();
    const games = screen.getAllByTestId('activity-icon').map((i) => i.getAttribute('data-icon'));
    expect(games).toEqual(['pair:cards', 'pair:blank', 'pair:daily']);

    choose('cards');
    expect(
      screen.getAllByTestId('activity-icon').map((i) => i.getAttribute('data-icon')),
    ).toEqual(['pair:cards:5', 'pair:cards:10']);
  });

  it('빈칸 채우기 단계마다 그림이 다르다', () => {
    renderActivity();
    choose('blank');
    expect(
      screen.getAllByTestId('activity-icon').map((i) => i.getAttribute('data-icon')),
    ).toEqual(['pair:blank:five', 'pair:blank:ten', 'pair:blank:big']);
  });

  // ── 기준은 알려 주지 않는다 ─────────────────────────
  //
  // 영숙님이 정했다 — "몇초안에 해야하는지 범위는 지금처럼 공개하지 않고."
  // 범위를 적어 두면 아이가 해 보기도 전에 "30초? 난 못 해" 하고 접는다.

  it('몇 초가 금메달인지 어디에도 적지 않는다', () => {
    renderActivity();
    start();
    expect(screen.queryByTestId('pair-goal')).not.toBeInTheDocument();
    expect(screen.queryByTestId('medal-ranges')).not.toBeInTheDocument();
  });

  it('끝난 자리에서도 다음 금을 알려 주지 않는다', () => {
    vi.useFakeTimers();
    renderActivity();
    start();
    act(() => vi.advanceTimersByTime(200_000));
    clearBoard();

    // 겨눌 것은 지금까지 제일 빠른 시간 하나다.
    expect(screen.queryByText(/안에 하면/)).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('고르는 자리에 메달과 제일 빠른 시간이 보인다', () => {
    // 영숙님이 그려 준 모양이다 — [그림] 5 만들기 / 🥇 42초
    window.localStorage.setItem('dailyglow.pair.best.u1.10.num', '28');
    renderActivity();
    choose('cards');

    const line = screen.getByTestId('pair-best');
    expect(line.textContent).toContain('28초');
    expect(line.getAttribute('data-medal')).toBe('gold');
  });

  it('빈칸 채우기도 단계마다 제일 빠른 시간을 보여 준다', () => {
    window.localStorage.setItem('dailyglow.quiz.best.u1.blank:ten', '65');
    renderActivity();
    choose('blank');

    const lines = screen.getAllByTestId('quiz-best');
    expect(lines).toHaveLength(1);
    expect(lines[0]!.textContent).toContain('1분 5초');
    expect(lines[0]!.getAttribute('data-medal')).toBe('silver');
  });
});
