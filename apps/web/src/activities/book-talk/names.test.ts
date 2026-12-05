import { describe, expect, it } from 'vitest';
import { englishName } from './names';
import type { ProfileRow } from '@/stores/profile';

function profile(over: Partial<ProfileRow>): ProfileRow {
  return { id: 'u1', display_name: '정라윤', ...over } as ProfileRow;
}

describe('영어 활동에서 부를 이름', () => {
  it('프로필의 영어 이름을 쓴다', () => {
    // 영숙님이 정했다 — "영어 활동에서는 그 이름으로 불리게."
    expect(englishName(profile({ english_name: 'July' }))).toBe('July');
  });

  it('앞뒤 빈칸은 떼어 낸다', () => {
    expect(englishName(profile({ english_name: '  May  ' }))).toBe('May');
  });

  it('영어 이름이 없으면 부르던 이름으로', () => {
    // 영어 이름을 안 적어 둔 아이도 영어 활동을 할 수 있어야 한다.
    expect(englishName(profile({ given_name: '라윤' }))).toBe('라윤');
    expect(englishName(profile({ english_name: '   ', given_name: '라윤' }))).toBe('라윤');
  });

  it('이름만 따로 없으면 온전한 이름으로', () => {
    expect(englishName(profile({}))).toBe('정라윤');
  });

  it('프로필이 아직 없으면 빈칸', () => {
    expect(englishName(null)).toBe('');
  });
});
