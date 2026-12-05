import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { spawnConfetti } from '@/lib/confetti';
import { canSpeak, speakEnglish } from '@/lib/speak';
import { useProfile } from '@/stores/profile';
import type { ActivityProps } from '@/activities/types';
import { readRate, STARTERS, TALK_LEVELS, type TalkCard } from './content';
import { cardId, cardNo, drawCard, freshOf, poolOf, startLevel } from './generate';
import { photoReadingAvailable, readWriting } from './photo';
import { BookJournal } from './BookJournal';
import { CardSheet } from './CardSheet';
import { WritingSheet } from './WritingSheet';
import './book-talk.css';

/**
 * Book Talk — 읽은 책을 두고 **영어로 묻고 답한다.**
 *
 * 영숙님이 만들어 넷리파이에 올려 두었던 앱을 옮긴 것이다. 옮기는 까닭은
 * 기록이다 — 넷리파이 쪽은 답이 그 아이패드 안에만 남아 기기를 바꾸면
 * 사라지고 엄마 폰에서도 안 보였다.
 *
 * ## 화면을 그대로 옮겼다
 *
 * 처음에는 데일리글로우의 다른 활동처럼 다시 그렸다가 영숙님이 바로잡았다 —
 * **"내가 올린 파일과 같은 양식으로 해줘. 글씨체/배경 등 모두 적용해서.
 * 왜냐하면 이걸로 지금 아이들이 실제로 학교놀이를 하거나 써보는걸 해봤는데
 * 새로 적응하게 하기 싫어서 그래, 기존의 퀄리티가 나쁜 편도 아니었고."**
 *
 * 맞는 말이다. 아이들이 이미 쓰고 있는 화면을 바꾸면 좋아지든 나빠지든
 * **적응하는 일이 새로 생긴다.** 그래서 색·글씨·카드가 뒤집히는 동작까지
 * 원본 CSS 를 그대로 옮겼다(`book-talk.css`).
 *
 * ## 맞고 틀림이 없다
 *
 * 영숙님이 말한 목적 그대로다 — "책을 읽으면서 점점 더 많이 생각하는 힘을
 * 키우려고 하는 거라서." 채점하지 않는다. 답을 남기면 그것으로 한 판이다.
 */
export function BookTalkActivity({ onFinish }: ActivityProps) {
  const readingLevel = useProfile((s) => s.profile?.reading_level);
  const profileId = useProfile((s) => s.profile?.id ?? 'guest');

  /**
   * 켜 둔 단계들. 영숙님 앱처럼 **여러 개를 함께 켤 수 있다** — 3·4 를 같이
   * 켜면 두 단계가 섞여 나온다.
   */
  const [levels, setLevels] = useState<number[]>(() => [startLevel(readingLevel)]);
  const [book, setBook] = useState(() => lastBook(profileId));
  const [card, setCard] = useState<TalkCard | null>(null);
  /** 카드가 뒤집혔는가. */
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState('');
  const [mode, setMode] = useState<'write' | 'speak'>('write');
  const [note, setNote] = useState('');
  const [done, setDone] = useState<string[]>([]);
  const startedAt = useRef(Date.now());

  const [reading, setReading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [sheet, setSheet] = useState(false);

  const [photoBusy, setPhotoBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { data: photoReady = false } = useQuery({
    queryKey: ['book-talk-photo-available'],
    queryFn: photoReadingAvailable,
  });

  useEffect(() => {
    setDone(doneFor(profileId, book));
  }, [profileId, book]);

  const pool = levels.flatMap((l) => poolOf(l));
  const left = freshOf(pool, done).length;

  function toggleLevel(level: number) {
    setLevels((on) =>
      on.includes(level)
        ? // 마지막 하나는 끌 수 없다 — 다 끄면 낼 카드가 없어진다.
          on.length > 1
          ? on.filter((l) => l !== level)
          : on
        : [...on, level].sort(),
    );
  }

  /**
   * 카드를 뽑는다.
   *
   * **책 제목이 없어도 뽑는다.** 처음에는 제목을 쳐야 뽑히게 막아 두었는데
   * 영숙님이 눌러 보고 알려 주었다 — "지금 pick a card를 클릭하면 안되는데."
   * 원본 앱도 막지 않는다. 제목은 "이 책으로 안 해 본 카드" 를 세는 데만
   * 쓰고, 없으면 세지 않을 뿐이다. 카드부터 뽑고 책은 나중에 적어도 된다.
   */
  function draw() {
    const next = drawCard(pool, done, Math.random, card);
    if (!next) return;
    const first = card === null;
    // 뒤집혀 있던 카드는 한 번 닫았다가 새 글로 다시 연다.
    setOpen(false);
    setAnswer('');
    setNote('');
    window.setTimeout(
      () => {
        setCard(next);
        setOpen(true);
        speakEnglish(next.q, readRate(next.level));
      },
      first ? 60 : 300,
    );
  }

  async function readPhoto(file: File) {
    setPhotoBusy(true);
    setNote('');
    try {
      const text = await readWriting(file);
      if (text.trim() === '') {
        setNote('글씨를 찾지 못했어요. 더 밝은 곳에서 다시 찍어볼까요?');
        return;
      }
      // 이미 쓴 것이 있으면 뒤에 잇는다. 지워 버리면 아이가 놀란다.
      setAnswer((before) => (before.trim() === '' ? text : `${before}\n${text}`));
    } catch (e) {
      setNote(e instanceof Error ? e.message : '사진을 읽지 못했어요.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function save() {
    if (!card || answer.trim() === '') {
      setNote('Write your answer first!');
      return;
    }
    const next = [...done, cardId(card)];
    setDone(next);
    rememberDone(profileId, book, next);
    spawnConfetti();
    setNote('Saved! Great answer!');

    onFinish({
      // **채점하지 않는다.** 답을 남긴 것이 곧 해낸 것이다.
      totalCount: 1,
      correctCount: 1,
      durationSec: Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)),
      meta: {
        book: book.trim(),
        level: card.level,
        question: card.q,
        answer: answer.trim(),
        mode,
      },
    });
    startedAt.current = Date.now();
  }

  if (reading) return <BookJournal onBack={() => setReading(false)} />;
  if (printing) return <CardSheet onBack={() => setPrinting(false)} />;
  if (sheet) {
    return (
      <WritingSheet
        book={book.trim() || undefined}
        question={card?.q}
        onBack={() => setSheet(false)}
      />
    );
  }


  const starters = card ? (STARTERS[card.level] ?? []) : [];
  /** 기초 카드(별 1~2)는 해 색. 영숙님이 덱을 그렇게 갈라 두었다. */
  const sunny = card !== null && card.level <= 2;

  return (
    <div className="bt">
      {/* ── 머리줄: 책 제목과 단계 ─────────────────── */}
      <div className="bar">
        <label className="f" htmlFor="bt-book">
          My book
        </label>
        <input
          id="bt-book"
          data-testid="book-input"
          value={book}
          onChange={(e) => setBook(e.target.value)}
          placeholder="Write the book title"
          autoComplete="off"
        />
        {/* **단계는 줄을 바꿔 아래로.** 영숙님이 정했다 — 책 제목과 한 줄에
            붙어 있으면 칸이 좁아 칩이 짓눌린다. */}
        <div className="levelRow stars" role="group" aria-label="Choose card levels">
          <span className="f" style={{ marginRight: 4 }}>
            Level
          </span>
          {TALK_LEVELS.map((lv) => (
            <button
              key={lv.level}
              type="button"
              className="chip"
              data-testid="talk-level"
              data-level={lv.level}
              aria-pressed={levels.includes(lv.level)}
              aria-label={`${lv.level} star`}
              onClick={() => toggleLevel(lv.level)}
            >
              {/* 원본 그대로 별을 그 수만큼 찍는다 — ★, ★★, ★★★… */}
              {'★'.repeat(lv.level)}
            </button>
          ))}
        </div>
      </div>


      {/* ── 카드 ───────────────────────────────────── */}
      <div className="stage">
        <div className="deck">
          <div className={`flip${open ? ' open' : ''}`} data-testid="card-flip">
            <div className="face back">
              <div>
                <b>Book Talk</b>
                <span>Pick a card!</span>
              </div>
            </div>
            <div className={`face front${sunny ? ' s' : ''}`}>
              <div className="row">
                <span className="badge">Book Talk</span>
                <span
                  className="stars"
                  aria-label={card ? `Level: ${card.level} stars` : undefined}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} on={n <= (card?.level ?? 0)} sunny={sunny} />
                  ))}
                </span>
              </div>
              <div className="q" data-testid="talk-question">
                {card?.q ?? ''}
              </div>
              <div className="row">
                <span className="f" style={{ fontFamily: 'Fredoka', fontWeight: 700 }}>
                  {card ? `No. ${String(cardNo(card)).padStart(2, '0')}` : ''}
                </span>
                {card && canSpeak() ? (
                  <button
                    type="button"
                    className="say"
                    data-testid="read-again"
                    aria-label="Read the question aloud"
                    onClick={() => speakEnglish(card.q, readRate(card.level))}
                  >
                    🔊
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="go">
        <button type="button" className="big" data-testid="draw" onClick={draw}>
          {card ? 'Another card' : 'Pick a card'}
        </button>
      </div>

      <p className="msg" data-testid="cards-left">
        {book.trim() === ''
          ? `${pool.length} cards at these levels`
          : `${left} new cards left for this book · ${pool.length} at these levels`}
      </p>

      {/* ── 답 쓰는 자리. 카드를 뽑아야 나온다 ───────── */}
      {card ? (
        <div className="ans">
          <div className="tabs" role="tablist">
            {(['write', 'speak'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                data-testid="answer-mode"
                data-mode={m}
                aria-selected={mode === m}
                onClick={() => setMode(m)}
              >
                {m === 'write' ? '✏️ Write' : '🎤 Speak'}
              </button>
            ))}
          </div>

          {mode === 'speak' ? (
            <p className="msg" data-testid="speak-hint">
              Tap the answer box, then tap the microphone on the keyboard and say your
              answer in English.
            </p>
          ) : null}

          <div className="starters">
            <span style={{ border: 0, background: 'none', paddingLeft: 0 }}>
              Try starting like this:
            </span>
            {starters.map((s) => (
              <span key={s} data-testid="starter">
                {s}
              </span>
            ))}
          </div>

          <textarea
            data-testid="answer-box"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={
              mode === 'speak'
                ? 'Your words will show up here. You can fix them, too.'
                : 'Write your answer here'
            }
          />

          {/* 공책에 쓴 것을 사진으로. 열쇠가 없으면 단추가 아예 안 보인다. */}
          {photoReady && mode === 'write' ? (
            <>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                capture="environment"
                data-testid="photo-input"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void readPhoto(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="ghost"
                data-testid="photo-button"
                disabled={photoBusy}
                onClick={() => fileInput.current?.click()}
              >
                {photoBusy ? 'Reading your writing…' : '📷 I wrote it in my notebook'}
              </button>
            </>
          ) : null}

          <button type="button" className="save" data-testid="save-answer" onClick={save}>
            Save my answer
          </button>
          <p className="msg" data-testid="save-note">
            {note}
          </p>
        </div>
      ) : null}

      {/* ── 모아 보기·인쇄 ─────────────────────────── */}
      <div className="go">
        <button
          type="button"
          className="ghost"
          data-testid="open-journal"
          onClick={() => setReading(true)}
        >
          📖 My Book
        </button>
        <button
          type="button"
          className="ghost"
          data-testid="open-cards"
          onClick={() => setPrinting(true)}
        >
          🖨️ Print cards
        </button>
        <button
          type="button"
          className="ghost"
          data-testid="open-sheet"
          onClick={() => setSheet(true)}
        >
          📝 Writing sheet
        </button>
      </div>
    </div>
  );
}

/**
 * 별 하나. **영숙님 원본의 SVG 그대로다.**
 *
 * 글자 ★ 는 글꼴마다 모양과 크기가 달라 다섯 개를 나란히 놓으면 들쭉날쭉해
 * 보인다. 원본은 그래서 직접 그린 별을 썼다. 채운 별은 카드 색으로 칠하고,
 * 안 채운 별은 테두리만 남긴다.
 */
function Star({ on, sunny }: { on: boolean; sunny: boolean }) {
  const color = sunny ? '#C46F00' : '#5B3CC4';
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill={on ? color : 'none'}
      stroke={color}
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.8-6.2 3.8 1.6-7L2 9.2l7.1-.6z" />
    </svg>
  );
}

/**
 * 이 책으로 이미 답한 카드들 — **이 기기에** 둔다(localStorage).
 *
 * 진짜 기록은 창고에 쌓인다. 이것은 "같은 질문을 또 내지 않기" 하나에만 쓰는
 * 쪽지라, 창고에서 읽어 올 때까지 기다릴 까닭이 없다.
 *
 * **아이마다·책마다 자리를 따로 둔다.** 세 아이가 태블릿 한 대를 같이 쓴다.
 */
function doneKey(profileId: string, book: string): string {
  const key = book.trim().toLowerCase().replace(/\s+/g, ' ');
  return `dailyglow.booktalk.done.${profileId}.${key}`;
}

function doneFor(profileId: string, book: string): string[] {
  if (book.trim() === '') return [];
  try {
    const raw = window.localStorage.getItem(doneKey(profileId, book));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function rememberDone(profileId: string, book: string, ids: string[]): void {
  if (book.trim() === '') return;
  try {
    window.localStorage.setItem(doneKey(profileId, book), JSON.stringify(ids));
    window.localStorage.setItem(`dailyglow.booktalk.last.${profileId}`, book);
  } catch {
    // 기기가 저장을 막아 두었어도 놀이는 그대로 된다.
  }
}

/** 지난번에 읽던 책. 같은 책을 여러 날 이야기하므로 다시 치게 하지 않는다. */
function lastBook(profileId: string): string {
  try {
    return window.localStorage.getItem(`dailyglow.booktalk.last.${profileId}`) ?? '';
  } catch {
    return '';
  }
}
