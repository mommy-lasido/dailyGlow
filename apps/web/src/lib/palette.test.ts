import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import preset from '@dailyglow/ui/tailwind-preset';

/**
 * 쓰는 색이 팔레트에 **있는 색인지** 본다.
 *
 * ## 왜 이 검사가 생겼나
 *
 * 100칸 계산의 시간 막대에서 `bg-glow-400` 을 썼는데, 우리 팔레트에는 400이
 * 없다(50·100·300·500·600·700 뿐이다). Tailwind 는 모르는 색 이름을 만나면
 * **아무 말 없이 그 클래스를 버린다.** 그래서 배경이 칠해지지 않았고, 그 위에
 * 얹은 흰 글씨가 흰 바탕에 묻혀 **막대 한 줄이 통째로 빈칸으로 보였다.**
 *
 * 타입 검사도 린트도 테스트도 아무것도 잡지 못했다. 영숙님이 화면을 보고
 * 알려 주어서야 알았다 — "🏅 막대가 비어 보여요."
 *
 * **눈으로만 잡히는 버그는 다음에도 또 난다.** 그래서 글자로 잡는다.
 */

const SRC = join(__dirname, '..');

/** 팔레트에 실제로 있는 색 이름들. */
function shadesOf(name: string): Set<string> {
  const colors = (preset.theme?.extend?.colors ?? {}) as Record<
    string,
    Record<string, string>
  >;
  return new Set(Object.keys(colors[name] ?? {}));
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [full] : [];
  });
}

/**
 * **우리가 새로 만든 색만 본다.**
 *
 * `sky` 처럼 Tailwind 에 원래 있는 이름은 `extend` 로 **합쳐지므로**, 우리가
 * 적어 두지 않은 단계(sky-50 따위)도 Tailwind 기본값이 받아 준다. 그런 것까지
 * 잡으면 멀쩡한 색을 버그라고 외치게 된다.
 *
 * `glow` 는 우리가 지은 이름이라 기본값이 없다. 적어 둔 단계가 전부다.
 */
const OURS = ['glow'];

describe('팔레트에 있는 색만 쓴다', () => {
  for (const name of OURS) {
    it(`${name} 은 팔레트에 있는 단계만 쓴다`, () => {
      const known = shadesOf(name);
      expect(known.size).toBeGreaterThan(0);

      // bg-glow-400, text-glow-700, ring-glow-500, border-glow-300 …
      const pattern = new RegExp(
        `(?:bg|text|ring|border|fill|stroke|from|to|via|decoration|outline|shadow|accent|caret|divide|placeholder)-${name}-(\\d+)`,
        'g',
      );

      const missing: string[] = [];
      for (const file of sourceFiles(SRC)) {
        const body = readFileSync(file, 'utf8');
        for (const m of body.matchAll(pattern)) {
          if (!known.has(m[1]!)) {
            missing.push(`${file.slice(SRC.length + 1)} → ${m[0]}`);
          }
        }
      }

      // 없는 색은 조용히 버려져서 화면이 비어 보인다. 한 군데도 있으면 안 된다.
      expect(missing).toEqual([]);
    });
  }
});
