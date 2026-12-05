import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card } from '@dailyglow/ui';
import { useProfile } from '@/stores/profile';
import { byBook, dayText, fetchJournal } from './journal';
import { WritingSheet } from './WritingSheet';
import { englishName } from './names';
import './book-talk.css';

/**
 * My Book — 지금까지 쓴 답을 **책처럼 넘겨 본다.**
 *
 * 영숙님이 바란 그대로다 — "그걸 쭉 일기(?) 책처럼 넘겨서 볼 수 있는 곳을
 * 만들면 좋을 것 같아, 인쇄도 되게 하고."
 *
 * ## 한 책이 한 장(章)이다
 *
 * 날짜순으로 쭉 늘어놓으면 책이 섞여서 읽기가 어지럽다. 한 권을 여러 날에
 * 걸쳐 이야기하므로 **책으로 묶어** 넘긴다. 'Frog and Toad' 를 펴면 그 책에
 * 대해 한 말이 다 모여 있다.
 *
 * ## 고치지 않고 그대로 둔다
 *
 * 답은 한 자도 손대지 않는다. 철자가 틀려도 그대로다 — 영숙님이 정했다,
 * "그냥 스펠링은 나중에 자기가 알게 되겠지." 일기장에 빨간 줄이 그어져 있으면
 * 다시 펴 보지 않는다.
 *
 * ## 인쇄
 *
 * 화면에서 넘겨 보는 것은 한 책씩이지만, **인쇄하면 전부 한꺼번에** 나온다.
 * 종이로 묶을 때 한 장씩 눌러 가며 뽑을 수는 없다. 받아쓰기 연습지와 같은
 * 방식으로 `print:` 를 써서, 화면에만 있는 단추들은 종이에서 빠진다.
 */
export function BookJournal({ onBack }: { onBack: () => void }) {
  const profileId = useProfile((s) => s.profile?.id ?? null);
  /**
   * 종이에 찍을 이름. **영어 이름으로 적는다** — 영숙님이 정했다
   * (라윤 July · 시윤 May · 도윤 Austin). 온통 영어인 종이에 한글 이름만
   * 섞여 있으면 눈에 걸린다.
   */
  const childName = englishName(useProfile((s) => s.profile?.display_name));

  const { data: entries = [], isPending } = useQuery({
    queryKey: ['book-talk-journal', profileId],
    enabled: Boolean(profileId),
    queryFn: () => fetchJournal(profileId!),
  });

  const books = byBook(entries);
  /** 표지에 적을 기간 — 처음 쓴 날부터 마지막 날까지. */
  const span =
    entries.length > 0
      ? (() => {
          const first = dayText(entries[0]!.at);
          const last = dayText(entries.at(-1)!.at);
          return first === last ? first : `${first} – ${last}`;
        })()
      : '';
  /** 지금 펼친 책. 0 이 가장 최근 책이다. */
  const [at, setAt] = useState(0);
  const open = books[Math.min(at, Math.max(0, books.length - 1))];

  if (isPending) {
    return (
      <Card className="text-center text-lg text-slate-400">Opening your book…</Card>
    );
  }

  if (books.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col items-center gap-3 text-center">
          <span className="text-5xl">📖</span>
          <p className="text-lg text-slate-500">
            Your book is empty. Answer a card and it will show up here.
          </p>
        </Card>
        <Button variant="ghost" onClick={onBack}>
          ← Back
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold text-glow-600">My Book</h1>
        <div className="flex gap-2">
          <Button variant="ghost" data-testid="journal-print" onClick={() => window.print()}>
            🖨️ Print
          </Button>
          <Button variant="ghost" onClick={onBack}>
            ← Back
          </Button>
        </div>
      </div>

      {/*
        **표지.** 종이에만 나온다.

        영숙님이 라윤이에게 약속했다 — "이걸 한 걸 모아서 e-book 을 만들어
        준다고 했어 ㅎㅎㅎ 표지만 더해서 pdf 파일로 만들어 주려고."

        브라우저에서 인쇄 → PDF 로 저장하면 그대로 한 권이 된다. 표지가 있어야
        책처럼 보이고, 아이가 자기 이름이 적힌 겉장을 보면 그제야 "내가 쓴
        책" 이 된다.
      */}
      <div
        data-testid="journal-cover"
        className="hidden break-after-page print:flex print:h-[85vh] print:flex-col print:items-center print:justify-center print:gap-6 print:text-center"
      >
        <span className="text-7xl">📖</span>
        <h1 className="text-5xl font-bold text-glow-700">My Book Talk</h1>
        <p className="text-3xl text-slate-600">{childName}</p>
        <p className="text-lg text-slate-400">
          {books.length} {books.length === 1 ? 'book' : 'books'} · {entries.length}{' '}
          {entries.length === 1 ? 'answer' : 'answers'}
        </p>
        {span ? <p className="text-lg text-slate-400">{span}</p> : null}
      </div>

      {/* ── 화면: 한 책씩 넘겨 본다 ──────────────────── */}
      <div className="print:hidden">
        <Page book={open!} />

        <div className="mt-4 flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            data-testid="journal-prev"
            disabled={at === 0}
            onClick={() => setAt(at - 1)}
          >
            ‹ Newer
          </Button>
          <span data-testid="journal-pos" className="text-sm text-slate-400">
            {at + 1} / {books.length}
          </span>
          <Button
            variant="ghost"
            data-testid="journal-next"
            disabled={at >= books.length - 1}
            onClick={() => setAt(at + 1)}
          >
            Older ›
          </Button>
        </div>
      </div>

      {/*
        ── 종이: 쓰기 양식에 답을 채워서 ─────────────────

        영숙님이 바란 것이다 — "저장할 때는 워크시트 양식에 답을 채워서 저장해
        주는 걸 할 수 있어? 그럼 나중에 핸드라이팅 한 것도 올려 두면 컴퓨터에서
        한 거랑 합쳐서 **같은 양식으로 파일을 만들기 좋을 것 같은데.** 내가
        아이들에게 책을 만들어 주기로 해서 그렇게 사용할 때 쉽게 작업하려고."

        그래서 인쇄하면 **답 하나가 종이 한 장**이 된다. 손으로 쓴 것도 글자로
        옮겨져 같은 자리에 쌓이므로, 화면에서 친 답과 공책에 쓴 답이 저절로
        한 양식으로 묶인다. 인쇄 → PDF 로 저장하면 그대로 한 권이다.
      */}
      <div className="bt hidden print:block">
        {entries.map((e, i) => (
          <div key={`${e.at}-${i}`} className={i > 0 ? 'break-before-page' : ''}>
            <WritingSheet
              bare
              name={childName}
              date={dayText(e.at)}
              book={e.book}
              question={e.question}
              answer={e.answer}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** 책 한 권에 모인 답들. 화면에서도 종이에서도 같은 모양으로 그린다. */
function Page({ book }: { book: ReturnType<typeof byBook>[number] }) {
  return (
    <section data-testid="journal-page" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-glow-100 pb-2">
        <h2 className="text-xl font-bold text-glow-700">{book.book}</h2>
        <span className="text-sm text-slate-400">
          {book.entries.length} {book.entries.length === 1 ? 'answer' : 'answers'}
        </span>
      </div>

      {book.entries.map((e, i) => (
        <Card
          key={`${e.at}-${i}`}
          data-testid="journal-entry"
          className="flex flex-col gap-2 print:shadow-none print:ring-1"
        >
          <p className="text-sm font-bold text-slate-500">{e.question}</p>
          {/*
            **아이 글은 손대지 않는다.** 줄바꿈까지 쓴 그대로 보여주려고
            whitespace-pre-wrap 을 쓴다.
          */}
          <p className="whitespace-pre-wrap text-lg leading-relaxed text-slate-700">
            {e.answer}
          </p>
          <p className="text-xs text-slate-400">
            {dayText(e.at)} · Level {e.level} · {e.mode === 'speak' ? '🎤 spoken' : '✏️ written'}
          </p>
        </Card>
      ))}
    </section>
  );
}
