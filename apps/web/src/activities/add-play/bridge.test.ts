import { describe, expect, it } from 'vitest';
import { addBridgeText, bridgeAdd, bridgeSub, subBridgeText } from './bridge';

describe('③ 쪼개서 더하기', () => {
  it('영숙님이 든 보기 그대로 쪼갠다', () => {
    // "8 + 7 → 8은 2가 있으면 10, 7을 2와 5로 나눠서 → 10 + 5 = 15"
    const br = bridgeAdd(8, 7);
    expect(br.need).toBe(2);
    expect(br.rest).toBe(5);
    expect(br.answer).toBe(15);
  });

  it('큰 수를 앞에 둔다', () => {
    // 3 + 9 를 "3에 7을 더해" 로 가면 9를 7과 2로 갈라야 해 더 어렵다.
    const br = bridgeAdd(3, 9);
    expect(br.a).toBe(9);
    expect(br.need).toBe(1);
    expect(br.rest).toBe(2);
  });

  it('쪼갠 것이 늘 맞는다', () => {
    for (let a = 6; a <= 9; a += 1) {
      for (let b = 11 - a; b <= 9; b += 1) {
        const br = bridgeAdd(a, b);
        expect(br.a + br.need).toBe(10);
        expect(br.need + br.rest).toBe(br.b);
        expect(br.answer).toBe(a + b);
        expect(br.rest).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('마지막 줄에만 답이 적혀 있다', () => {
    // 화면은 앞의 두 줄만 보여주고 마지막은 아이가 맞힌다.
    const lines = addBridgeText(bridgeAdd(8, 7));
    expect(lines).toHaveLength(3);
    for (const line of lines.slice(0, -1)) {
      expect(line).not.toContain('15');
    }
    expect(lines[2]).toContain('15');
  });
});

describe('④ 쪼개서 빼기 — 두 가지 길', () => {
  it('10까지 내려가기 — 영숙님이 든 보기 그대로', () => {
    // "15 − 7 → 15에서 5 빼면 10, 2 더 빼면 8"
    const br = bridgeSub(15, 7, 'downToTen');
    expect(br.firstStep).toBe(5);
    expect(br.secondStep).toBe(2);
    expect(br.answer).toBe(8);
  });

  it('10에서 빼기 — 영숙님이 든 보기 그대로', () => {
    // "10에서 7 빼면 3, 남은 5 더하면 8"
    const br = bridgeSub(15, 7, 'fromTen');
    expect(br.firstStep).toBe(7);
    expect(br.secondStep).toBe(5);
    expect(br.answer).toBe(8);
  });

  it('두 길이 같은 답에 닿는다', () => {
    for (let total = 11; total <= 18; total += 1) {
      for (let take = total - 10 + 1; take <= 9; take += 1) {
        const down = bridgeSub(total, take, 'downToTen');
        const from = bridgeSub(total, take, 'fromTen');
        expect(down.answer).toBe(from.answer);
        expect(down.answer).toBe(total - take);
      }
    }
  });

  it('마지막 줄에만 답이 적혀 있다', () => {
    for (const method of ['downToTen', 'fromTen'] as const) {
      const lines = subBridgeText(bridgeSub(15, 7, method));
      expect(lines).toHaveLength(3);
      for (const line of lines.slice(0, -1)) {
        expect(new RegExp('(^|[^0-9])8([^0-9]|$)').test(line)).toBe(false);
      }
      expect(lines[2]).toContain('8');
    }
  });
});
