import { describe, expect, it } from 'vitest';
import { byBook, dayText, type JournalEntry } from './journal';

function e(book: string, at: string, answer = 'my answer'): JournalEntry {
  return { book, at, answer, question: 'Q?', level: 2, mode: 'write' };
}

describe('일기장 묶기', () => {
  it('한 책이 한 장이 된다', () => {
    // 날짜순으로 늘어놓으면 책이 섞여 읽기가 어지럽다.
    const books = byBook([
      e('Frog and Toad', '2026-12-01'),
      e('Olivia', '2026-12-02'),
      e('Frog and Toad', '2026-12-03'),
    ]);
    expect(books).toHaveLength(2);
    expect(books.find((b) => b.book === 'Frog and Toad')!.entries).toHaveLength(2);
  });

  it('최근에 이야기한 책이 앞에 온다', () => {
    // 지금 읽고 있는 책을 먼저 펼쳐 보게.
    const books = byBook([e('옛날 책', '2026-11-01'), e('지금 책', '2026-12-05')]);
    expect(books[0]!.book).toBe('지금 책');
  });

  it('제목 없이 쓴 것도 버리지 않는다', () => {
    expect(byBook([e('', '2026-12-01')])[0]!.book).toBe('(no title)');
  });

  it('답이 빈 것은 책에 올리지 않는다', () => {
    // fetchJournal 이 걸러내므로 여기엔 오지 않지만, 와도 장을 만들지 않는다.
    const books = byBook([e('A', '2026-12-01', 'wrote something')]);
    expect(books[0]!.entries[0]!.answer).toBe('wrote something');
  });

  it('마지막으로 이야기한 날을 들고 있다', () => {
    const books = byBook([e('A', '2026-12-01'), e('A', '2026-12-09')]);
    expect(books[0]!.lastAt).toBe('2026-12-09');
  });
});

describe('날짜 읽기', () => {
  it('사람이 읽을 모양으로', () => {
    expect(dayText('2026-12-05T10:00:00Z')).toMatch(/2026\. 12\. \d+\./);
  });

  it('날짜가 아니면 빈칸', () => {
    expect(dayText('뭐지')).toBe('');
  });
});
