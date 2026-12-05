/**
 * 지금까지 쓴 답을 모아 둔 곳 — **라윤이의 책.**
 *
 * 영숙님이 바란 것이다 — "그걸 쭉 일기(?) 책처럼 넘겨서 볼 수 있는 곳을
 * 만들면 좋을 것 같아, 인쇄도 되게 하고."
 *
 * **이것이 이 활동을 데일리글로우로 옮긴 까닭이기도 하다.** 넷리파이 쪽은
 * 답이 그 아이패드 안에만 남아서, 쌓아 놓고 넘겨 볼 수가 없었다. 창고에
 * 쌓이면 한 해가 지나도 그대로 있고 인쇄해서 묶어 둘 수도 있다.
 *
 * 창고에서 바로 읽는다. 답은 아이 글이라 한 자도 고치지 않고 그대로 보여준다.
 */

import { supabase } from '@/lib/supabase';

export interface JournalEntry {
  /** 어느 책을 읽고 쓴 것인가 */
  book: string;
  /** 그때 받은 물음 */
  question: string;
  /** 아이가 쓴 그대로. **고치지 않는다.** */
  answer: string;
  level: number;
  /** 쓴 것인지 말한 것인지 */
  mode: 'write' | 'speak';
  /** 언제 */
  at: string;
}

/** 한 책에 모인 답들. 책을 한 묶음으로 넘겨 본다. */
export interface JournalBook {
  book: string;
  entries: JournalEntry[];
  /** 마지막으로 이 책 이야기를 한 날 */
  lastAt: string;
}

/**
 * 이 아이가 남긴 답을 다 읽어 온다. 오래된 것이 앞에 온다.
 *
 * 못 읽어도 화면을 막지 않는다 — 일기장이 안 열릴 뿐 Book Talk 은 그대로
 * 돌아가야 한다.
 */
export async function fetchJournal(profileId: string): Promise<JournalEntry[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('created_at, meta')
    .eq('profile_id', profileId)
    .eq('activity_kind', 'book_talk')
    .order('created_at', { ascending: true })
    .limit(500);

  if (error || !data) return [];

  return data
    .map((row) => {
      const meta = (row.meta ?? {}) as Record<string, unknown>;
      return {
        book: typeof meta.book === 'string' ? meta.book : '',
        question: typeof meta.question === 'string' ? meta.question : '',
        answer: typeof meta.answer === 'string' ? meta.answer : '',
        level: typeof meta.level === 'number' ? meta.level : 0,
        mode: meta.mode === 'speak' ? ('speak' as const) : ('write' as const),
        at: row.created_at ?? '',
      };
    })
    .filter((e) => e.answer !== '');
}

/**
 * 책별로 묶는다.
 *
 * 한 책을 여러 날에 걸쳐 이야기하므로, 날짜순으로 늘어놓으면 책이 섞여 읽기가
 * 어지럽다. **책이 곧 한 장(章)이다.**
 *
 * 최근에 이야기한 책이 앞에 온다 — 지금 읽고 있는 책을 먼저 펼쳐 보게.
 */
export function byBook(entries: JournalEntry[]): JournalBook[] {
  const books = new Map<string, JournalEntry[]>();
  for (const e of entries) {
    const key = e.book.trim() || '(no title)';
    const list = books.get(key);
    if (list) list.push(e);
    else books.set(key, [e]);
  }

  return [...books.entries()]
    .map(([book, list]) => ({
      book,
      entries: list,
      lastAt: list.at(-1)?.at ?? '',
    }))
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

/** 날짜를 읽기 좋게. 2026-12-05 → 2026. 12. 5. */
export function dayText(at: string): string {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
}
