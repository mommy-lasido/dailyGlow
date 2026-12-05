import { describe, expect, it } from 'vitest';
import { englishName } from './names';

describe('영어 이름', () => {
  it('영숙님이 정해 준 대로 바꾼다', () => {
    // Book Talk 은 화면도 종이도 온통 영어라 이름도 영어로 적는다.
    expect(englishName('라윤')).toBe('July');
    expect(englishName('시윤')).toBe('May');
    expect(englishName('도윤')).toBe('Austin');
  });

  it('앞뒤 빈칸이 있어도 찾는다', () => {
    expect(englishName(' 라윤 ')).toBe('July');
  });

  it('표에 없으면 부르던 이름을 그대로 쓴다', () => {
    // 빈칸으로 두는 것보다 낫다.
    expect(englishName('하윤')).toBe('하윤');
  });

  it('이름이 없으면 빈칸', () => {
    expect(englishName(null)).toBe('');
    expect(englishName(undefined)).toBe('');
  });
});
