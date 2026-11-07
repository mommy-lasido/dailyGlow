import type { PairTarget } from './generate';

/**
 * 다섯틀 · 십틀 — **채운 칸은 그림, 빈칸은 점선.**
 *
 * 영숙님이 "그냥 이미지로 바꿔 줘, 하트나 곰돌이나" 라고 했다. 처음에는 주사위
 * 글자(⚀⚁⚂)를 썼는데 "그림이 너무 작다" 고 짚어 주었다 — 주사위는 그림글자가
 * 아니라 기호라서 글꼴이 작게 그린다. 곰돌이·하트 같은 그림글자는 크게 나온다.
 *
 * **칸 모양은 지킨다.** 그림을 흩어 놓으면 세어야 알지만, 칸에 넣으면 **빈칸이
 * 몇 개인지가 그대로 보인다.** 7 칸의 빈칸 셋과 3 칸의 그림 셋이 같은 수라는
 * 것 — 그것이 곧 10 만들기다.
 *
 * 카드 짝 맞추기와 빈칸 채우기가 같은 틀을 쓴다. 두 놀이에서 그림이 달라지면
 * 아이가 같은 것을 배우고 있다는 것을 알아채지 못한다.
 */
export function NumberFrame({
  value,
  total,
  face,
  size = 'sm',
}: {
  /** 그림으로 채울 개수 */
  value: number;
  /** 칸이 모두 몇 개인가 */
  total: PairTarget;
  /** 쓸 그림 */
  face: string;
  /** 카드 안에 들어가면 'sm', 혼자 크게 보이면 'lg' */
  size?: 'sm' | 'lg';
}) {
  const big = size === 'lg';
  return (
    <span
      data-testid="number-frame"
      data-face={face}
      data-value={value}
      data-total={total}
      className={`grid w-full grid-cols-5 justify-items-center ${big ? 'gap-1' : 'gap-[2px]'}`}
    >
      {Array.from({ length: total }).map((_, i) =>
        i < value ? (
          <span
            key={i}
            className={`leading-none ${big ? 'text-3xl sm:text-4xl' : 'text-base sm:text-xl'}`}
          >
            {face}
          </span>
        ) : (
          <span
            key={i}
            data-testid="frame-empty"
            className={`rounded-full border-2 border-dashed border-glow-300 ${
              big ? 'h-8 w-8 sm:h-10 sm:w-10' : 'h-4 w-4 sm:h-5 sm:w-5'
            }`}
          />
        ),
      )}
    </span>
  );
}

/**
 * 틀에 쓸 그림들.
 *
 * 판마다 하나를 골라 그 판 내내 쓴다. 한 판 안에서 그림이 섞이면 아이가 개수가
 * 아니라 그림을 보게 된다.
 */
export const FACES = ['🐻', '❤️', '🍎', '⭐', '🐱', '🌼'];

/** 이 판에 쓸 그림 하나를 고른다. */
export function pickFace(rand: () => number = Math.random): string {
  return FACES[Math.floor(rand() * FACES.length)]!;
}
