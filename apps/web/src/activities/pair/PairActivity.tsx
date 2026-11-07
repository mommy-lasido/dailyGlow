import { useRef, useState } from 'react';
import { Button, Card } from '@dailyglow/ui';
import { spawnConfetti } from '@/lib/confetti';
import { useProfile } from '@/stores/profile';
import type { ActivityProps } from '@/activities/types';
import {
  isPair,
  makeRound,
  PAIRS_PER_ROUND,
  type PairCard,
  type PairTarget,
} from './generate';
import { numberOfDay, pairKeyOf, type QuizMode } from './quiz';
import { QuizRound, type QuizAnswer } from './QuizRound';

/**
 * 놀이 네 가지.
 *
 * 영숙님이 짜 주었다. 넷 다 **10의 친구를 몸에 붙이는** 일인데 겨누는 자리가
 * 조금씩 다르다 — 카드로 찾기, 빠르게 떠올리기, 식으로 보기, 한 수 파고들기.
 */
type PairGame = 'cards' | QuizMode;

/**
 * 5·10 짝 찾기.
 *
 * 카드를 늘어놓고 **둘씩 이어 붙여** 5나 10을 만든다. 다섯 쌍을 다 맞추면 끝.
 *
 * 받아올림은 7을 보면 3이 *생각하지 않고* 떠올라야 빨라진다. 한 문제씩 보기에서
 * 고르는 것으로는 그렇게 되지 않는다 — 짧은 시간에 여러 번 만나야 한다.
 *
 * **두 아이가 같은 놀이를 한다.** 다른 것은 카드에 무엇이 적혀 있는지뿐이다.
 * 아직 못 읽는 아이에게는 숫자 아래 점을 함께 찍어 세어 볼 수 있게 한다.
 * 영숙님이 그린 그림이다 — "시윤이는 그림을 보면서 짝을 찾게, 라윤이 단계로
 * 넘어가면 될 것 같은."
 */
export function PairActivity({ onFinish }: ActivityProps) {
  const isPreReader = useProfile((s) => s.profile?.reading_level) === 'pre_reader';

  /** 무엇을 할까. 안 골랐으면 고르는 화면이 나온다. */
  const [game, setGame] = useState<PairGame | null>(null);
  /** 카드 짝 맞추기에서 무엇을 만들까 */
  const [target, setTarget] = useState<PairTarget | null>(null);
  /** 오늘 파고들 수. 하루 안에는 바뀌지 않는다. */
  const [dayNumber] = useState(() => numberOfDay());
  const [cards, setCards] = useState<PairCard[]>([]);
  /** 먼저 누른 카드. 둘째를 누르면 짝인지 본다. */
  const [first, setFirst] = useState<PairCard | null>(null);
  /** 짝을 맞춰 사라진 카드들 */
  const [gone, setGone] = useState<string[]>([]);
  /** 방금 틀린 짝. 잠깐 붉었다가 돌아온다. */
  const [missed, setMissed] = useState<string[]>([]);
  /** 몇 번 틀렸는가. 점수에 들어간다. */
  const [misses, setMisses] = useState(0);
  /** 지금 그림을 보고 있는 카드들 */
  const [peeked, setPeeked] = useState<string[]>([]);
  /** 이 판에서 쓸 그림. 판마다 하나로 고른다. */
  const [face, setFace] = useState(FACES[0]!);
  /**
   * **한꺼번에 그림으로 보기.**
   *
   * 영숙님이 짚었다 — "시윤이는 어차피 그림으로 먼저 보는 게 빠른데 하나하나
   * 의미 없이 그림으로 바꿔야 한다." 맞는 말이다. 다 볼 아이에게 열 번을
   * 누르게 할 까닭이 없다.
   *
   * 한 장씩 뒤집는 것도 그대로 둔다 — 라윤이가 한두 장만 확인하고 싶을 때가
   * 있다.
   */
  const [showAll, setShowAll] = useState(false);
  /** 꾹 누른 짝들 — 기록에 남는다. 어느 짝에서 아직 그림이 필요한지. */
  const [peekedPairs, setPeekedPairs] = useState<string[]>([]);
  const [startedAt, setStartedAt] = useState(0);
  const [done, setDone] = useState(false);

  function begin(which: PairTarget) {
    setGame('cards');
    setTarget(which);
    setCards(makeRound(which).cards);
    setFirst(null);
    setGone([]);
    setMissed([]);
    setMisses(0);
    setPeeked([]);
    setPeekedPairs([]);
    setFace(FACES[Math.floor(Math.random() * FACES.length)]!);
    setShowAll(false);
    setStartedAt(Date.now());
    setDone(false);
  }

  function finish(wrongCount: number) {
    setDone(true);
    spawnConfetti();
    onFinish({
      totalCount: PAIRS_PER_ROUND,
      // 한 번에 맞힌 짝만 센다. 틀린 뒤 맞힌 것은 "결국 됐다" 는 뜻이다.
      correctCount: Math.max(0, PAIRS_PER_ROUND - wrongCount),
      durationSec: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
      meta: {
        target,
        misses: wrongCount,
        // **어느 짝에서 아직 그림을 보는가.** 느린 짝과 같은 자리에 쌓여
        // 리포트에서 함께 보인다 — 안 보기 시작하면 넘어간 것이다.
        //
        // 한꺼번에 켰으면 짝을 가릴 수 없으므로 판 하나로만 적는다.
        slow: showAll ? [`${target}의 친구 (그림으로 봄)`] : [...new Set(peekedPairs)],
      },
    });
  }

  /**
   * 빠르기 재는 판이 끝났다.
   *
   * **점수는 빨리 맞힌 것만 센다.** 느리게 맞힌 것은 "세어서 맞힌 것" 이라
   * 아직 손에 붙지 않았다는 뜻이다.
   *
   * 어느 짝에서 느렸는지를 기록에 남긴다 — 영숙님이 "3↔7 에서만 느림" 같은
   * 것을 보고 싶어 했다.
   */
  function finishQuiz(list: QuizAnswer[]) {
    spawnConfetti();
    const slow = list.filter((a) => !a.fast).map((a) => a.pairKey);
    onFinish({
      totalCount: list.length,
      correctCount: list.filter((a) => a.fast).length,
      durationSec: Math.max(1, Math.round(list.reduce((s, a) => s + a.ms, 0) / 1000)),
      meta: {
        game,
        // 느린 짝 — 리포트에서 "어디서 막히는지" 를 보는 재료다.
        slow,
        wrong: list.filter((a) => !a.correct).map((a) => a.pairKey),
      },
    });
    setGame(null);
    setTarget(null);
  }

  /**
   * 꾹 누르면 **그림으로 바뀐다.**
   *
   * 영숙님이 바로잡았다 — 처음에는 누르고 있는 동안만 보이게 했는데, 그러면
   * **다른 카드와 견줄 수가 없다.** 짝을 찾으려면 둘을 같이 봐야 하는데 손을
   * 떼는 순간 사라지니 소용이 없었다.
   *
   * 이제 한 번 꾹 누르면 그림으로 바뀌어 그대로 있고, 다시 꾹 누르면 숫자로
   * 돌아간다. 아이가 보고 싶은 카드만 그림으로 뒤집어 놓고 견줄 수 있다.
   *
   * 0.35초면 "꾹" 이라고 느끼면서도 답답하지 않다.
   */
  const holdTimer = useRef<number | null>(null);
  /** 방금 꾹 눌러 뒤집었는가. 그 뒤에 따라오는 누르기를 흘려보내려고 쓴다. */
  const justFlipped = useRef(false);

  function holdStart(card: PairCard) {
    if (gone.includes(card.id)) return;
    justFlipped.current = false;
    holdTimer.current = window.setTimeout(() => {
      justFlipped.current = true;
      setPeeked((list) =>
        list.includes(card.id) ? list.filter((id) => id !== card.id) : [...list, card.id],
      );
      // 뒤집어 본 것만 센다. 숫자로 되돌린 것은 빼지 않는다 — 한 번이라도
      // 그림이 필요했다는 뜻이기 때문이다.
      if (target && !peeked.includes(card.id)) {
        setPeekedPairs((list) => [...list, pairKeyOf(target, card.value)]);
      }
    }, 350);
  }

  function holdEnd() {
    if (holdTimer.current) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  function tap(card: PairCard) {
    // 꾹 눌러 뒤집은 직후의 누르기는 고르기가 아니다.
    if (justFlipped.current) {
      justFlipped.current = false;
      return;
    }
    if (!target || gone.includes(card.id) || missed.length > 0) return;

    // 같은 카드를 다시 누르면 고른 것을 푼다.
    if (first?.id === card.id) {
      setFirst(null);
      return;
    }

    if (!first) {
      setFirst(card);
      return;
    }

    if (isPair(first, card, target)) {
      const next = [...gone, first.id, card.id];
      setGone(next);
      setFirst(null);
      spawnConfetti(8);
      if (next.length >= cards.length) {
        window.setTimeout(() => finish(misses), 600);
      }
      return;
    }

    // 틀렸다. 잠깐 보여주고 되돌린다.
    setMisses(misses + 1);
    setMissed([first.id, card.id]);
    window.setTimeout(() => {
      setMissed([]);
      setFirst(null);
    }, 700);
  }

  // ── ① 무엇을 할까 ────────────────────────────────────
  if (game === null) {
    return (
      <div className="flex flex-col gap-4">
        <h1
          className={`text-center font-bold text-glow-600 ${isPreReader ? 'text-4xl' : 'text-3xl'}`}
        >
          10의 친구
        </h1>
        <p className="text-center text-slate-500">
          둘을 더해 5와 10을 만드는 연습이에요
        </p>

        {GAMES.map((g) => (
          <button
            key={g.key}
            type="button"
            data-testid="pair-game"
            data-game={g.key}
            onClick={() => setGame(g.key)}
            className="min-h-touch flex items-center gap-5 rounded-3xl bg-white p-5 text-left ring-1 ring-black/5 transition-transform active:scale-95"
          >
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-glow-100 text-3xl">
              {g.icon}
            </span>
            <span className="min-w-0">
              <span
                className={`block font-bold text-slate-700 ${isPreReader ? 'text-2xl' : 'text-xl'}`}
              >
                {g.key === 'daily' ? `오늘의 숫자 — +${dayNumber}` : g.name}
              </span>
              <span className="block text-sm text-slate-400">
                {g.key === 'daily' ? `${dayNumber}를 더하는 날이에요` : g.desc}
              </span>
            </span>
          </button>
        ))}
      </div>
    );
  }

  // ── ①-1 카드 짝 맞추기는 목표를 한 번 더 고른다 ──────
  if (game === 'cards' && target === null) {
    return (
      <div className="flex flex-col gap-4">
        <h1
          className={`text-center font-bold text-glow-600 ${isPreReader ? 'text-4xl' : 'text-3xl'}`}
        >
          짝 찾기
        </h1>
        <p className="text-center text-slate-500">둘을 더해서 만들어요</p>

        {([5, 10] as PairTarget[]).map((n) => (
          <button
            key={n}
            type="button"
            data-testid="pair-target"
            data-target={n}
            onClick={() => begin(n)}
            className="min-h-touch flex items-center gap-5 rounded-3xl bg-white p-5 text-left ring-1 ring-black/5 transition-transform active:scale-95"
          >
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-glow-100 text-4xl font-bold text-glow-700">
              {n}
            </span>
            <span>
              <span
                className={`block font-bold text-slate-700 ${isPreReader ? 'text-2xl' : 'text-xl'}`}
              >
                {n} 만들기
              </span>
              <span className="block text-sm text-slate-400">
                {n === 5 ? '2와 3, 1과 4' : '3과 7, 6과 4'}
              </span>
            </span>
          </button>
        ))}

        <Button variant="ghost" onClick={() => setGame(null)}>
          ← 다시 고르기
        </Button>
      </div>
    );
  }

  // ── ①-2 빠르기를 재는 판 (친구 수 · 빈칸 · 오늘의 숫자) ──
  if (game !== 'cards') {
    const names: Record<QuizMode, string> = {
      friend: '친구 수 퀴즈',
      blank: '빈칸 채우기',
      daily: `오늘의 숫자 — +${dayNumber}`,
    };
    return (
      <QuizRound
        setting={{
          mode: game,
          // 아직 못 읽는 아이는 5의 친구부터, 읽는 아이는 10의 친구부터.
          target: isPreReader ? 5 : 10,
          // 두 자리 수까지 넓히는 것은 읽는 아이만.
          big: !isPreReader,
          dayNumber,
        }}
        title={names[game]}
        onQuit={() => setGame(null)}
        onDone={(list) => finishQuiz(list)}
      />
    );
  }

  // ── 끝 ───────────────────────────────────────────────
  if (done) {
    return (
      <Card className="flex flex-col items-center gap-4 text-center">
        <span className="text-6xl">🎉</span>
        <h2 className="text-2xl font-bold text-glow-600">
          {target} 짝을 다 찾았어요!
        </h2>
        <p className="text-lg text-slate-600">
          {misses === 0 ? '한 번도 안 틀렸어요 ⚡' : `${misses}번 다시 골랐어요`}
        </p>

        <Button size="lg" onClick={() => begin(target ?? 10)}>
          한 판 더
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setTarget(null);
            setGame(null);
          }}
        >
          ← 다시 고르기
        </Button>
      </Card>
    );
  }

  const left = (cards.length - gone.length) / 2;

  // ── ② 짝 찾기 ────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-glow-600">{target} 만들기</p>
        <p className="text-slate-400">{left}쌍 남았어요</p>
      </div>

      <Card className="flex flex-col items-center gap-5">
        <p className="text-lg text-slate-600">
          두 장을 눌러서 <b className="text-glow-700">{target}</b>을 만들어요
        </p>

        <button
          type="button"
          data-testid="show-all"
          data-on={showAll ? 'yes' : undefined}
          onClick={() => setShowAll(!showAll)}
          className={`min-h-touch rounded-2xl px-5 py-2 text-lg font-bold transition-transform active:scale-95 ${
            showAll ? 'bg-glow-300 text-slate-700' : 'bg-glow-50 text-glow-700'
          }`}
        >
          {showAll ? '🔢 숫자로 보기' : '🐻 그림으로 보기'}
        </button>

        <div className="grid w-full grid-cols-5 gap-2">
          {cards.map((card) => {
            const isGone = gone.includes(card.id);
            const isChosen = first?.id === card.id;
            const isMissed = missed.includes(card.id);
            // 스위치를 켜면 다 보이고, 끄면 한 장씩 뒤집은 것만 보인다.
            const showing = showAll || peeked.includes(card.id);

            return (
              <button
                key={card.id}
                type="button"
                data-testid="pair-card"
                data-value={card.value}
                data-gone={isGone ? 'yes' : undefined}
                data-peeked={showing ? 'yes' : undefined}
                disabled={isGone}
                onClick={() => tap(card)}
                onPointerDown={() => holdStart(card)}
                onPointerUp={holdEnd}
                onPointerLeave={holdEnd}
                onContextMenu={(e) => e.preventDefault()}
                className={`flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-2xl p-2 transition-all active:scale-95 ${
                  isGone
                    ? 'bg-glow-50 opacity-25'
                    : isMissed
                      ? 'bg-rose-100 ring-2 ring-rose-300'
                      : isChosen
                        ? 'bg-glow-300 ring-4 ring-glow-500'
                        : 'bg-glow-50'
                }`}
              >
                {showing ? null : (
                  <span className="text-3xl font-bold leading-none text-slate-700">
                    {card.value}
                  </span>
                )}

                {/*
                  **그림은 꾹 눌러야 나온다.**

                  영숙님이 고른 방식이다 — 단계를 그림/숫자로 가르지 않고,
                  **아이가 스스로 정하게** 한다. 자전거 보조 바퀴와 같다.
                  시윤이는 거의 다 눌러 보다가 점점 덜 누르게 되고, 라윤이는
                  아예 안 누른다.

                  **몇 번 눌러 봤는지가 그대로 기록이 된다.** "3↔7 은 그림 없이
                  바로 맞히고 6↔4 만 아직 그림을 본다" 를 볼 수 있다. 단계를
                  올릴 때를 부모가 판단할 필요가 없다 — 안 누르기 시작하면
                  넘어간 것이다.
                */}
                {/* 카드에는 숫자나 그림 하나만 둔다. 안내 글자를 얹으면
                    카드가 복잡해지고, 하는 법은 아래 한 줄로 충분하다. */}
                {showing ? (
                  <CardPicture value={card.value} target={target!} face={face} />
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="min-h-[1.75rem] font-bold text-glow-600">
          {missed.length > 0 ? `${target}이 안 돼요. 다시 골라볼까요?` : ''}
        </p>

        <p className="text-sm text-slate-400">
          한 장만 보고 싶으면 그 카드를 <b>꾹</b> 눌러 보세요
        </p>
      </Card>

      <Button
        variant="ghost"
        onClick={() => {
          setTarget(null);
          setGame(null);
        }}
      >
        ← 다시 고르기
      </Button>
    </div>
  );
}

/** 놀이 넷. 차례는 쉬운 것부터다. */
const GAMES: { key: PairGame; name: string; desc: string; icon: string }[] = [
  { key: 'cards', name: '카드 짝 맞추기', desc: '카드를 둘씩 이어 붙여요', icon: '🃏' },
  { key: 'friend', name: '친구 수 퀴즈', desc: '빠르게 답하면 ⭐', icon: '⚡' },
  { key: 'blank', name: '빈칸 채우기', desc: '7 + □ = 10', icon: '🔍' },
  { key: 'daily', name: '오늘의 숫자', desc: '한 수만 파고들어요', icon: '🎯' },
];

/**
 * 카드에 숨어 있는 그림.
 *
 * **채운 칸은 그림, 빈칸은 점선.** 영숙님이 "그냥 이미지로 바꿔 줘, 하트나
 * 곰돌이나" 라고 했다. 처음에는 주사위 글자(⚀⚁⚂)를 썼는데 "그림이 너무
 * 작다" 고 짚어 주었다 — 주사위는 그림글자가 아니라 기호라서 글꼴이 작게
 * 그린다. 곰돌이·하트 같은 그림글자는 크게 나온다.
 *
 * **다만 칸 모양(십틀)은 지킨다.** 그림을 흩어 놓으면 세어야 알지만, 칸에
 * 넣으면 **빈칸이 몇 개인지가 그대로 보인다.** 7 카드의 빈칸 셋과 3 카드의
 * 그림 셋이 같은 수라는 것 — 그것이 곧 "10의 친구" 다.
 */
function CardPicture({
  value,
  target,
  face,
}: {
  value: number;
  target: PairTarget;
  /** 이 판에서 쓸 그림 */
  face: string;
}) {
  const cells = target === 5 ? 5 : 10;
  return (
    <span
      data-testid="card-picture"
      data-face={face}
      className={`grid w-full justify-items-center gap-[2px] ${
        target === 5 ? 'grid-cols-5' : 'grid-cols-5'
      }`}
    >
      {Array.from({ length: cells }).map((_, i) =>
        i < value ? (
          <span key={i} className="text-base leading-none sm:text-xl">
            {face}
          </span>
        ) : (
          <span
            key={i}
            className="h-4 w-4 rounded-full border-2 border-dashed border-glow-300 sm:h-5 sm:w-5"
          />
        ),
      )}
    </span>
  );
}

/**
 * 카드에 쓸 그림들.
 *
 * 판마다 하나를 골라 그 판 내내 쓴다. 한 판 안에서 그림이 섞이면 아이가
 * 개수가 아니라 그림을 보게 된다.
 */
export const FACES = ['🐻', '❤️', '🍎', '⭐', '🐱', '🌼'];
