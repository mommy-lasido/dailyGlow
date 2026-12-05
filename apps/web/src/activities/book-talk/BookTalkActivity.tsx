import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card } from '@dailyglow/ui';
import { spawnConfetti } from '@/lib/confetti';
import { canSpeak, speakEnglish } from '@/lib/speak';
import { useProfile } from '@/stores/profile';
import type { ActivityProps } from '@/activities/types';
import { readRate, STARTERS, TALK_LEVELS, type TalkCard } from './content';
import { bookKey, cardId, drawCard, freshOf, poolOf, startLevel } from './generate';
import { photoReadingAvailable, readWriting } from './photo';
import { BookJournal } from './BookJournal';
import { CardSheet } from './CardSheet';
import { WritingSheet } from './WritingSheet';

/**
 * Book Talk — 읽은 책을 두고 **영어로 묻고 답한다.**
 *
 * 영숙님이 만들어 두었던 앱을 데일리글로우로 옮긴 것이다. 옮기는 까닭은
 * 기록이다 — 넷리파이 쪽은 답이 그 아이패드 안에만 남아 기기를 바꾸면
 * 사라지고 엄마 폰에서도 안 보였다.
 *
 * ## 맞고 틀림이 없다
 *
 * 영숙님이 말한 그대로다 — "이건 결과적으로 책을 읽으면서 점점 더 많이
 * 생각하는 힘을 키우려고 하는 거라서." 그래서 **채점하지 않는다.** 답을
 * 남기면 그것으로 한 판이다. 점수를 매기면 아이가 짧고 안전한 답만 쓴다.
 *
 * ## 화면이 온통 영어다
 *
 * 영숙님이 영어 활동에 정해 둔 규칙이다. 한국어로 거들면 아이가 영어를
 * 알아서 답한 것인지 한국어를 보고 답한 것인지 갈라낼 수 없다.
 *
 * ## 말하기는 자판 마이크로 한다
 *
 * 영숙님 앱이 그렇게 되어 있었고, 그대로 가져왔다. 브라우저 음성 인식을 쓰면
 * 권한을 묻고 인식에 실패하는데, **아이패드 자판의 마이크**는 아이가 이미
 * 쓸 줄 알고 틀리면 손으로 고칠 수도 있다. 앱이 할 일은 "자판 마이크를
 * 누르고 영어로 말해" 라고 알려 주는 것뿐이다.
 */
export function BookTalkActivity({ onFinish }: ActivityProps) {
  const readingLevel = useProfile((s) => s.profile?.reading_level);
  const profileId = useProfile((s) => s.profile?.id ?? 'guest');

  const [level, setLevel] = useState(() => startLevel(readingLevel));
  /** 오늘 읽은 책. 아이가 직접 친다 — 영숙님이 정했다. */
  const [book, setBook] = useState(() => lastBook(profileId));
  const [card, setCard] = useState<TalkCard | null>(null);
  const [answer, setAnswer] = useState('');
  const [mode, setMode] = useState<'write' | 'speak'>('write');
  const [saved, setSaved] = useState(0);
  /** 이 책으로 이미 답한 카드들. 같은 질문을 두 번 내지 않으려고 센다. */
  const [done, setDone] = useState<string[]>([]);
  const startedAt = useRef(Date.now());
  /** 일기장을 펼쳤는가 */
  const [reading, setReading] = useState(false);
  /** 종이 카드를 뽑는 화면을 펼쳤는가 */
  const [printing, setPrinting] = useState(false);
  /** 손으로 쓰는 종이를 뽑는 화면을 펼쳤는가 */
  const [sheet, setSheet] = useState(false);
  /** 사진을 읽는 중인가 */
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  /** 사진 읽기를 쓸 수 있는가. 열쇠가 없으면 단추를 아예 감춘다. */
  const { data: photoReady = false } = useQuery({
    queryKey: ['book-talk-photo-available'],
    queryFn: photoReadingAvailable,
  });

  // 책을 바꾸면 그 책으로 한 것을 다시 읽어 온다.
  useEffect(() => {
    setDone(doneFor(profileId, book));
  }, [profileId, book]);

  const pool = poolOf(level);
  const left = freshOf(pool, done).length;

  function draw() {
    const next = drawCard(pool, done, Math.random, card);
    setCard(next);
    setAnswer('');
    if (next) speakEnglish(next.q, readRate(level));
  }

  /**
   * 공책 사진을 글자로 받아 온다.
   *
   * **받아 온 글을 바로 저장하지 않는다.** 답 칸에 넣어 두면 라윤이가 보고
   * 고칠 수 있다 — AI 가 글씨를 잘못 읽었을 수 있는데 그대로 저장하면 쓰지
   * 않은 글이 자기 글로 남는다.
   *
   * 철자는 고쳐 오지 않는다. 서버 쪽이 "틀린 그대로" 를 못 박아 두었다.
   */
  async function readPhoto(file: File) {
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const text = await readWriting(file);
      if (text.trim() === '') {
        setPhotoError('글씨를 찾지 못했어요. 더 밝은 곳에서 다시 찍어볼까요?');
        return;
      }
      // 이미 쓴 것이 있으면 뒤에 잇는다. 지워 버리면 아이가 놀란다.
      setAnswer((before) => (before.trim() === '' ? text : `${before}\n${text}`));
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : '사진을 읽지 못했어요.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function save() {
    if (!card || answer.trim() === '') return;
    const id = cardId(card);
    const next = [...done, id];
    setDone(next);
    rememberDone(profileId, book, next);
    setSaved(saved + 1);
    spawnConfetti();

    onFinish({
      // **채점하지 않는다.** 답을 남긴 것이 곧 해낸 것이다.
      totalCount: 1,
      correctCount: 1,
      durationSec: Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)),
      meta: {
        book: book.trim(),
        level,
        question: card.q,
        answer: answer.trim(),
        // 쓴 것인지 말한 것인지. 리포트에서 갈라 보려고 적는다 — 말하기가
        // 늘어나는 것이 곧 영어로 입이 트이는 것이다.
        mode,
      },
    });
    startedAt.current = Date.now();
    setCard(null);
    setAnswer('');
  }

  // ── 일기장 ───────────────────────────────────────────
  if (reading) return <BookJournal onBack={() => setReading(false)} />;
  // ── 종이 카드 뽑기 ───────────────────────────────────
  if (printing) return <CardSheet onBack={() => setPrinting(false)} />;
  // ── 손으로 쓰는 종이 뽑기 ────────────────────────────
  // 카드를 뽑은 뒤라면 그 물음이 적힌 채로 나온다.
  if (sheet) {
    return (
      <WritingSheet
        book={book.trim() || undefined}
        question={card?.q}
        onBack={() => setSheet(false)}
      />
    );
  }

  // ── ① 책과 단계 고르기 ───────────────────────────────
  if (!card) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-center text-3xl font-bold text-glow-600">Book Talk</h1>
        <p className="text-center text-slate-500">
          Read a book, then talk about it in English.
        </p>

        <Card className="flex flex-col gap-3">
          <label className="text-lg font-bold text-slate-600" htmlFor="bt-book">
            My book
          </label>
          <input
            id="bt-book"
            data-testid="book-input"
            value={book}
            onChange={(e) => setBook(e.target.value)}
            placeholder="Type the book title"
            className="min-h-touch w-full rounded-2xl bg-glow-50 px-4 py-3 text-xl text-slate-700 outline-none focus:ring-2 focus:ring-glow-300"
          />
        </Card>

        <Card className="flex flex-col gap-3">
          <p className="text-lg font-bold text-slate-600">Pick your level</p>
          {/*
            **다섯 단계를 다 펼쳐 둔다.** 영숙님이 정했다 — "아이들은 계속
            성장하고, 본인이 더 높은 수준의 문제를 풀고 싶다는 도전을 하면
            보여 줄 수 있는 거니까." 앱이 "너는 2단계" 라고 막지 않는다.
          */}
          {TALK_LEVELS.map((lv) => (
            <button
              key={lv.level}
              type="button"
              data-testid="talk-level"
              data-level={lv.level}
              data-on={lv.level === level ? 'yes' : undefined}
              onClick={() => setLevel(lv.level)}
              className={`min-h-touch flex items-center gap-4 rounded-2xl p-4 text-left transition-transform active:scale-95 ${
                lv.level === level ? 'bg-glow-300' : 'bg-glow-50'
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-lg font-bold text-glow-700">
                {lv.level}
              </span>
              <span className="min-w-0">
                <span className="block text-lg font-bold text-slate-700">{lv.name}</span>
                <span className="block text-sm text-slate-500">{lv.about}</span>
              </span>
            </button>
          ))}
        </Card>

        <p data-testid="cards-left" className="text-center text-sm text-slate-400">
          {book.trim() === ''
            ? 'Type your book title to start'
            : `${left} new cards left for this book`}
        </p>

        <Button size="lg" disabled={book.trim() === ''} onClick={draw}>
          🃏 Pick a card
        </Button>

        {/* 쌓인 답을 책처럼 넘겨 보는 자리. 영숙님이 바란 것이다. */}
        <Button variant="ghost" data-testid="open-journal" onClick={() => setReading(true)}>
          📖 My Book
        </Button>

        {/* 종이 카드. 영숙님이 쓰던 PDF 양식을 앱에서 그대로 뽑는다. */}
        <Button variant="ghost" data-testid="open-cards" onClick={() => setPrinting(true)}>
          🖨️ Print cards
        </Button>
        <Button variant="ghost" data-testid="open-sheet" onClick={() => setSheet(true)}>
          📝 Print writing sheets
        </Button>

        {saved > 0 ? (
          <p data-testid="saved-count" className="text-center font-bold text-glow-600">
            {saved} {saved === 1 ? 'answer' : 'answers'} saved today 🎉
          </p>
        ) : null}
      </div>
    );
  }

  // ── ② 묻고 답하기 ────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate font-bold text-glow-600">{book}</p>
        <p className="shrink-0 text-slate-400">Level {level}</p>
      </div>

      <Card className="flex flex-col items-center gap-4 text-center">
        <p data-testid="talk-question" className="text-2xl font-bold leading-snug text-slate-700">
          {card.q}
        </p>

        {canSpeak() ? (
          <Button
            variant="ghost"
            data-testid="read-again"
            onClick={() => speakEnglish(card.q, readRate(level))}
          >
            🔊 Read it again
          </Button>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-3">
        <div className="flex gap-2">
          {(['write', 'speak'] as const).map((m) => (
            <button
              key={m}
              type="button"
              data-testid="answer-mode"
              data-mode={m}
              data-on={mode === m ? 'yes' : undefined}
              onClick={() => setMode(m)}
              className={`min-h-touch flex-1 rounded-2xl py-2 text-lg font-bold transition-transform active:scale-95 ${
                mode === m ? 'bg-glow-300 text-slate-700' : 'bg-glow-50 text-glow-700'
              }`}
            >
              {m === 'write' ? '✏️ Write' : '🎤 Speak'}
            </button>
          ))}
        </div>

        {/*
          **말하기도 같은 칸에 쓴다.** 아이패드 자판의 마이크가 받아 적어 주고,
          틀린 데는 손으로 고친다. 브라우저 음성 인식을 쓰면 권한을 묻고 자주
          실패하는데, 자판 마이크는 아이가 이미 쓸 줄 안다.
        */}
        {mode === 'speak' ? (
          <p data-testid="speak-hint" className="text-sm text-slate-500">
            Tap the box, then tap the microphone on your keyboard and say your answer
            in English.
          </p>
        ) : null}

        <textarea
          data-testid="answer-box"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={4}
          placeholder={
            mode === 'speak' ? 'Your words will show up here' : 'Write your answer here'
          }
          className="w-full rounded-2xl bg-glow-50 p-4 text-lg text-slate-700 outline-none focus:ring-2 focus:ring-glow-300"
        />

        {/*
          **공책에 쓴 것을 사진으로.** 라윤이는 쓰기 연습을 겸해 공책에 답을
          쓴다. 찍어 올리면 글자로 옮겨 와 답 칸에 들어간다 — 고쳐 오지 않고
          쓴 그대로다.

          열쇠가 없으면 단추가 아예 안 보인다.
        */}
        {photoReady && mode === 'write' ? (
          <div className="flex flex-col gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              capture="environment"
              data-testid="photo-input"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void readPhoto(file);
                e.target.value = '';
              }}
            />
            <Button
              variant="ghost"
              data-testid="photo-button"
              disabled={photoBusy}
              onClick={() => fileInput.current?.click()}
            >
              {photoBusy ? 'Reading your writing…' : '📷 I wrote it in my notebook'}
            </Button>
            {photoError ? (
              <p data-testid="photo-error" className="text-sm text-rose-400">
                {photoError}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* 말문 틔우기 — 답을 알려 주지 않고 시작만 거들어 준다. */}
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold text-slate-500">Try starting like this</p>
          {(STARTERS[level] ?? []).map((s) => (
            <p key={s} data-testid="starter" className="text-sm text-slate-400">
              {s}
            </p>
          ))}
        </div>
      </Card>

      <Button size="lg" disabled={answer.trim() === ''} onClick={save}>
        Save my answer
      </Button>
      {/* **이 물음이 적힌 종이를 뽑는다.** 앱이 어느 카드인지 알고 있으니
          라윤이가 베껴 쓸 까닭이 없다. */}
      <Button variant="ghost" data-testid="print-this-sheet" onClick={() => setSheet(true)}>
        📝 Write it on paper
      </Button>
      <Button variant="ghost" data-testid="another-card" onClick={draw}>
        Another card
      </Button>
      <Button variant="ghost" onClick={() => setCard(null)}>
        ← Back
      </Button>
    </div>
  );
}

/**
 * 이 책으로 이미 답한 카드들 — **이 기기에** 둔다(localStorage).
 *
 * 진짜 기록은 창고에 쌓인다(`onFinish`). 이것은 "같은 질문을 또 내지 않기"
 * 하나에만 쓰는 쪽지라, 창고에서 읽어 올 때까지 기다릴 까닭이 없다.
 *
 * **아이마다·책마다 자리를 따로 둔다.** 세 아이가 태블릿 한 대를 같이 쓰므로
 * 라윤이가 한 것이 시윤이 쪽에 섞이면 안 된다.
 */
function doneKey(profileId: string, book: string): string {
  return `dailyglow.booktalk.done.${profileId}.${bookKey(book)}`;
}

function doneFor(profileId: string, book: string): string[] {
  if (book.trim() === '') return [];
  try {
    const raw = window.localStorage.getItem(doneKey(profileId, book));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function rememberDone(profileId: string, book: string, ids: string[]): void {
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
