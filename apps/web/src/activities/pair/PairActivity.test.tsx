import { fireEvent, render, screen } from '@testing-library/react';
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

/** 목표를 고르고 판으로 들어간다. */
function start(target: 5 | 10 = 10) {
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

  it('5와 10 중에 고르게 한다', () => {
    renderActivity();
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

  it('아직 못 읽는 아이에게는 숫자 아래 점을 찍어 준다', () => {
    // 시윤이는 그림을 보면서 짝을 찾는다.
    setChild('pre_reader');
    renderActivity();
    start();
    const card = cards()[0]!;
    expect(card.textContent).toContain('●');
  });

  it('읽는 아이에게는 숫자만 보여준다', () => {
    // 라윤이는 외워서 찾는다. 점을 세기 시작하면 느려진다.
    setChild('fluent');
    renderActivity();
    start();
    expect(cards()[0]!.textContent).not.toContain('●');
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
    expect(screen.getAllByTestId('pair-target')).toHaveLength(2);
  });
});
