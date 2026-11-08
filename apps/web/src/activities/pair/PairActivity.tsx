import { useEffect, useRef, useState } from 'react';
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
import {
  bestOf,
  goalsFor,
  medalInfo,
  medalOf,
  quizBestOf,
  quizMedalOf,
  quizSaveBest,
  saveBest,
  timeText,
  type Medal,
} from './record';
import { FACES, NumberFrame, pickFace } from './NumberFrame';
import { ActivityIcon } from '@/components/ActivityIcon';
import type { BlankLevel } from './quiz';

/**
 * 놀이 세 가지.
 *
 * 셋 다 **10을 만드는 감각을 몸에 붙이는** 일인데 겨누는 자리가 다르다 —
 * 카드로 찾기, 식으로 보기, 한 수 파고들기.
 *
 * 넷이었는데 영숙님이 "친구 수 퀴즈" 를 뺐다. 자세한 사정은 ./record.ts 에
 * 적어 두었다.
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
  /**
   * 누구의 기록인가.
   *
   * 세 아이가 태블릿 한 대를 같이 쓰므로 **최고 기록을 아이별로 가른다.**
   * 영숙님이 짚어 준 자리다. 자세한 사정은 ./record.ts 에 적어 두었다.
   */
  const childId = useProfile((s) => s.profile?.id) ?? 'guest';

  /** 무엇을 할까. 안 골랐으면 고르는 화면이 나온다. */
  const [game, setGame] = useState<PairGame | null>(null);
  /** 카드 짝 맞추기에서 무엇을 만들까 */
  const [target, setTarget] = useState<PairTarget | null>(null);
  /**
   * 빈칸 채우기의 단계. 안 골랐으면 고르는 화면이 나온다.
   *
   * 영숙님이 물어서 붙였다 — "빈칸 채우기는 시윤이가 하기 어려울 것 같은데,
   * 이건 난이도 조정을 어떻게 해야 하지?" 시윤이가 막히는 까닭은 `7 + □ = 10`
   * 이 늘 10을 물어서였다. 5부터 시작하는 단계를 앞에 두었다.
   *
   * **앱이 고르지 않는다.** 영숙님의 원칙이다 — "단계는 그냥 다 보이게 해 주고
   * 알아서 골라서 하게."
   */
  const [blankLevel, setBlankLevel] = useState<BlankLevel | null>(null);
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
  /**
   * **흐르는 시계.**
   *
   * 영숙님이 낸 미션이다 — "카드로 맞추는 거에 시간을 체크하거나 해서 빠르게
   * 하는 걸 도전하는 미션을 추가해 보면 어떨까."
   *
   * 숫자가 올라가는 것이 보여야 서두를 마음이 든다. 다 맞춘 뒤에 시간만 알려
   * 주면 겨루는 느낌이 없다.
   */
  const [elapsed, setElapsed] = useState(0);
  /** 이 판에 걸린 시간과 그 성적. 끝난 화면에서 쓴다. */
  const [result, setResult] = useState<RoundResult | null>(null);
  /**
   * 빈칸 채우기·오늘의 숫자의 성적.
   *
   * 영숙님이 붙이자고 했다 — "빈칸채우기도 최종스코어를 보여주고 메달을 따는걸
   * 해보자." 전에는 한 판이 끝나면 아무 말 없이 고르는 화면으로 돌아갔다.
   */
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);

  // 시계는 카드 놀이가 돌아가는 동안만 간다.
  const running = game === 'cards' && target !== null && !done;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [running, startedAt]);

  function begin(which: PairTarget) {
    setQuizResult(null);
    setGame('cards');
    setTarget(which);
    setCards(makeRound(which).cards);
    setFirst(null);
    setGone([]);
    setMissed([]);
    setMisses(0);
    setPeeked([]);
    setPeekedPairs([]);
    setFace(pickFace());
    setShowAll(false);
    setStartedAt(Date.now());
    setElapsed(0);
    setResult(null);
    setDone(false);
  }

  function finish(wrongCount: number) {
    const sec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const goal = target ?? 10;
    // **그림을 한 번이라도 봤으면 그림 판으로 센다.** 스위치를 켰든 한 장을
    // 꾹 눌렀든 같다 — 둘 다 세어서 찾은 것이다.
    const withPictures = showAll || peekedPairs.length > 0;
    const medal = medalOf(sec, goal, withPictures);
    const broke = saveBest(childId, goal, withPictures, sec);

    setResult({ sec, medal, broke, withPictures });
    setDone(true);
    spawnConfetti();
    onFinish({
      totalCount: PAIRS_PER_ROUND,
      // 한 번에 맞힌 짝만 센다. 틀린 뒤 맞힌 것은 "결국 됐다" 는 뜻이다.
      correctCount: Math.max(0, PAIRS_PER_ROUND - wrongCount),
      durationSec: sec,
      meta: {
        target,
        misses: wrongCount,
        // **빠르기.** 리포트에서 이 수가 줄어드는 것이 곧 손에 붙는 것이다.
        seconds: sec,
        medal,
        pictures: withPictures,
        // **어느 짝에서 아직 그림을 보는가.** 느린 짝과 같은 자리에 쌓여
        // 리포트에서 함께 보인다 — 안 보기 시작하면 넘어간 것이다.
        //
        // 한꺼번에 켰으면 짝을 가릴 수 없으므로 판 하나로만 적는다.
        slow: showAll ? [`${goal} 만들기 (그림으로 봄)`] : [...new Set(peekedPairs)],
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
    const fast = list.filter((a) => a.fast).length;
    const sec = Math.max(1, Math.round(list.reduce((t, a) => t + a.ms, 0) / 1000));
    // 기록을 둘 자리. 빈칸 채우기는 단계마다, 오늘의 숫자는 하나로 센다.
    const key = game === 'blank' ? `blank:${blankLevel ?? 'ten'}` : 'daily';
    const medal = quizMedalOf(sec, key);
    const broke = quizSaveBest(childId, key, sec);

    setQuizResult({ sec, fast, medal, broke, key });
    onFinish({
      totalCount: list.length,
      correctCount: fast,
      durationSec: sec,
      meta: {
        game,
        seconds: sec,
        fast,
        medal,
        // 느린 짝 — 리포트에서 "어디서 막히는지" 를 보는 재료다.
        slow,
        wrong: list.filter((a) => !a.correct).map((a) => a.pairKey),
      },
    });
    // **고르는 화면으로 바로 돌아가지 않는다.** 성적을 보고 나서 아이가
    // 다음을 고른다.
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
          5·10 만들기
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
            <ActivityIcon id={`pair:${g.key}`} className="h-16 w-16 shrink-0" />
            <span className="min-w-0">
              <span
                className={`block font-bold text-slate-700 ${isPreReader ? 'text-2xl' : 'text-xl'}`}
              >
                {g.key === 'daily' ? `오늘의 숫자 — +${dayNumber}` : g.name}
              </span>
              <span className="block text-sm text-slate-400">
                {g.key === 'daily' ? `${dayNumber}를 더하는 날이에요` : g.desc}
              </span>
              {g.key === 'daily' ? (
                <QuizBestLine childId={childId} quizKey="daily" />
              ) : null}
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
            <ActivityIcon id={`pair:cards:${n}`} className="h-16 w-16 shrink-0" />
            <span>
              <span
                className={`block font-bold text-slate-700 ${isPreReader ? 'text-2xl' : 'text-xl'}`}
              >
                {n} 만들기
              </span>
              <span className="block text-sm text-slate-400">
                {n === 5 ? '2와 3, 1과 4' : '3과 7, 6과 4'}
              </span>
              {/* 지금까지 제일 빠른 시간과 그때 받은 메달. 겨눌 것은 이것
                  하나면 넉넉하다. */}
              <BestLine childId={childId} target={n} />
            </span>
          </button>
        ))}

        <Button variant="ghost" onClick={() => setGame(null)}>
          ← 다시 고르기
        </Button>
      </div>
    );
  }

  // ── ①-2 빈칸 채우기는 단계를 한 번 더 고른다 ────────
  if (game === 'blank' && blankLevel === null) {
    return (
      <div className="flex flex-col gap-4">
        <h1
          className={`text-center font-bold text-glow-600 ${isPreReader ? 'text-4xl' : 'text-3xl'}`}
        >
          빈칸 채우기
        </h1>
        <p className="text-center text-slate-500">할 수 있는 것을 골라요</p>

        {BLANK_LEVELS.map((lv) => (
          <button
            key={lv.key}
            type="button"
            data-testid="blank-level"
            data-level={lv.key}
            onClick={() => setBlankLevel(lv.key)}
            className="min-h-touch flex items-center gap-5 rounded-3xl bg-white p-5 text-left ring-1 ring-black/5 transition-transform active:scale-95"
          >
            <ActivityIcon id={`pair:blank:${lv.key}`} className="h-16 w-16 shrink-0" />
            <span>
              <span
                className={`block font-bold text-slate-700 ${isPreReader ? 'text-2xl' : 'text-xl'}`}
              >
                {lv.name}
              </span>
              <span className="block text-sm text-slate-400">{lv.desc}</span>
              <QuizBestLine childId={childId} quizKey={`blank:${lv.key}`} />
            </span>
          </button>
        ))}

        <Button variant="ghost" onClick={() => setGame(null)}>
          ← 다시 고르기
        </Button>
      </div>
    );
  }

  // ── ①-3 빈칸 채우기·오늘의 숫자가 끝난 자리 ─────────
  if (quizResult) {
    const won = quizResult.medal ? medalInfo(quizResult.medal) : null;
    const best = quizBestOf(childId, quizResult.key);
    return (
      <Card className="flex flex-col items-center gap-4 text-center">
        <span className="text-6xl">🎉</span>
        <h2 className="text-2xl font-bold text-glow-600">다 풀었어요!</h2>

        {/* **걸린 시간이 성적이다.** 카드 짝 맞추기와 같은 잣대로 잰다 —
            영숙님이 "두 놀이 모두 제일 빠른 시간을 알려 주고 메달로 표시하자"
            고 했다. 두 놀이를 오가며 서로 다른 점수를 보지 않아도 된다.

            느리거나 틀린 문제는 다시 나오므로 헤맬수록 시간이 는다. 따로 벌을
            줄 까닭이 없다. */}
        <p data-testid="quiz-score" className="text-5xl font-bold text-slate-700">
          {timeText(quizResult.sec)}
        </p>
        <p className="text-slate-500">바로 맞힌 문제 {quizResult.fast}개</p>

        <p
          data-testid="quiz-medal"
          data-medal={quizResult.medal ?? 'none'}
          className="flex flex-col items-center gap-1"
        >
          <span className="text-6xl">{won ? won.icon : '🐢'}</span>
          <span className="text-xl font-bold text-slate-600">
            {won ? won.name : '메달은 다음에'}
          </span>
        </p>

        {quizResult.broke ? (
          <p data-testid="quiz-new-best" className="text-lg font-bold text-glow-600">
            🏆 지금까지 제일 빨랐어요!
          </p>
        ) : (
          <p className="text-lg text-slate-500">
            제일 빠른 기록은 {timeText(best ?? 0)}예요
          </p>
        )}

        <Button size="lg" onClick={() => setQuizResult(null)}>
          한 판 더
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setQuizResult(null);
            setGame(null);
            setBlankLevel(null);
          }}
        >
          ← 다시 고르기
        </Button>
      </Card>
    );
  }

  // ── ①-4 빠르기를 재는 판 (빈칸 · 오늘의 숫자) ───────
  if (game !== 'cards') {
    const names: Record<QuizMode, string> = {
      blank: '빈칸 채우기',
      daily: `오늘의 숫자 — +${dayNumber}`,
    };
    return (
      <QuizRound
        setting={{
          mode: game,
          // 아이가 고른 단계. 빈칸 채우기가 아니면 쓰지 않는다.
          blankLevel: blankLevel ?? 'ten',
          // 오늘의 숫자를 두 자리 수까지 넓히는 것은 읽는 아이만.
          big: !isPreReader,
          dayNumber,
        }}
        title={names[game]}
        onQuit={() => {
          setGame(null);
          setBlankLevel(null);
          setQuizResult(null);
        }}
        onDone={(list) => finishQuiz(list)}
      />
    );
  }

  // ── 끝 ───────────────────────────────────────────────
  if (done) {
    const goal = target ?? 10;
    const won = result?.medal ? medalInfo(result.medal) : null;
    const best = bestOf(childId, goal, result?.withPictures ?? false);
    return (
      <Card className="flex flex-col items-center gap-4 text-center">
        <span className="text-6xl">🎉</span>
        <h2 className="text-2xl font-bold text-glow-600">
          {goal} 짝을 다 찾았어요!
        </h2>

        {/* **걸린 시간이 주인공이다.** 맞혔는지가 아니라 얼마나 빨랐는지를
            겨루는 놀이로 바뀌었다. */}
        <p data-testid="round-time" className="text-5xl font-bold text-slate-700">
          {timeText(result?.sec ?? 0)}
        </p>

        {/* **메달 하나로 보여 준다.** 영숙님이 정했다 — 별 개수는 세어야
            알지만 메달은 한눈에 보인다. */}
        <p
          data-testid="round-medal"
          data-medal={result?.medal ?? 'none'}
          className="flex flex-col items-center gap-1"
        >
          <span className="text-6xl">{won ? won.icon : '🐢'}</span>
          <span className="text-xl font-bold text-slate-600">
            {won ? won.name : '메달은 다음에'}
          </span>
        </p>

        {/* **다음 금을 알려 주지 않는다.** 영숙님이 정했다 — "몇초안에 해야하는지
            범위는 공개하지 않고." 겨눌 것은 지금까지 제일 빠른 시간 하나다. */}
        {result?.broke ? (
          <p data-testid="new-best" className="text-lg font-bold text-glow-600">
            🏆 지금까지 제일 빨랐어요!
          </p>
        ) : (
          <p className="text-lg text-slate-500">
            제일 빠른 기록은 {timeText(best ?? 0)}예요
          </p>
        )}

        {misses > 0 ? (
          <p className="text-sm text-slate-400">{misses}번 다시 골랐어요</p>
        ) : null}

        <Button size="lg" onClick={() => begin(goal)}>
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
  const withPictures = showAll || peekedPairs.length > 0;
  /**
   * **지금 멈추면 받을 메달.**
   *
   * 시계 옆에 붙여 두면 30초를 넘기는 순간 🥇 가 🥈 로 바뀌는 것이 보인다.
   * 끝난 뒤에 알려 주는 것보다 훨씬 서두를 마음이 든다.
   */
  const onTrack = medalOf(elapsed, target ?? 10, withPictures);
  /**
   * 동메달 금. 이 금을 넘기면 시계가 조용한 빛으로 바뀐다 — 멈추지는 않는다.
   * 끝까지 하는 것이 먼저다.
   *
   * **숫자로 적지는 않는다.** 금이 몇 초인지는 아이에게 알려 주지 않는다.
   */
  const lastCall = goalsFor(target ?? 10, withPictures).bronze;

  // ── ② 짝 찾기 ────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-glow-600">{target} 만들기</p>
        <p className="text-slate-400">{left}쌍 남았어요</p>
        {/* 흐르는 시계. 겨눌 금이 바로 옆에 붙어 있다. */}
        <p
          data-testid="pair-clock"
          data-medal={onTrack ?? 'none'}
          className={`rounded-xl px-3 py-1 font-bold tabular-nums ${
            elapsed > lastCall ? 'bg-slate-100 text-slate-400' : 'bg-glow-100 text-glow-700'
          }`}
        >
          {onTrack ? medalInfo(onTrack).icon : '🐢'} {elapsed}초
        </p>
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
                  <NumberFrame value={card.value} total={target!} face={face} />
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

/**
 * 빈칸 채우기의 단계 셋. 쉬운 것부터다.
 *
 * 5 만들기가 맨 앞에 있는 것이 이번에 바뀐 자리다. 전에는 10 만들기부터
 * 시작해서 시윤이가 들어가자마자 막혔다.
 */
const BLANK_LEVELS: { key: BlankLevel; name: string; desc: string }[] = [
  // 처음에는 `3 + □` 같은 식을 칸에 적었는데, 영숙님이 그림을 그려 주어 그림이
  // 그 자리를 대신한다 — "카드로 짝맞추기랑 빈칸 채우기 두 개를 다 나눠서
  // 작업했어."
  { key: 'five', name: '5 만들기', desc: '3 + □ = 5' },
  { key: 'ten', name: '10 만들기', desc: '7 + □ = 10' },
  { key: 'big', name: '두 자리 수', desc: '27 + □ = 30' },
];

/** 한 판의 성적. 끝난 화면에서 보여 준다. */
interface RoundResult {
  /** 걸린 시간(초) */
  sec: number;
  /** 받은 메달. 못 받았으면 null. */
  medal: Medal | null;
  /** 최고 기록을 깼는가 */
  broke: boolean;
  /** 그림을 보고 찾았는가. 기록을 따로 센다. */
  withPictures: boolean;
}

/** 빈칸 채우기·오늘의 숫자 한 판의 성적. */
interface QuizResult {
  /** 한 판에 걸린 시간(초). 이것이 성적이다. */
  sec: number;
  /** 3초 안에 바로 맞힌 문제 수. 곁들여 보여 준다. */
  fast: number;
  medal: Medal | null;
  /** 최고 기록을 깼는가 */
  broke: boolean;
  /** 기록을 둔 자리. 단계마다 따로 세려고 들고 다닌다. */
  key: string;
}

/**
 * 지금까지 제일 빠른 시간 한 줄 — **메달 그림과 시간만.**
 *
 * 영숙님이 그려 준 모양이다.
 *
 *     [그림]  5 만들기
 *             🥇 42초
 *
 * **몇 초가 금메달인지는 적지 않는다.** 범위를 보여 주면 아이가 해 보기도 전에
 * 접는다. 겨눌 것은 어제의 자기 기록 하나다.
 *
 * 숫자로 세운 기록을 먼저 보여 준다. 그것이 목표이기 때문이다. 아직 숫자로
 * 해낸 적이 없으면 그림으로 세운 기록을 보여 준다 — 시윤이도 겨눌 것이 있어야
 * 한다.
 */
function BestLine({ childId, target }: { childId: string; target: PairTarget }) {
  const num = bestOf(childId, target, false);
  const pic = bestOf(childId, target, true);
  const withPictures = num === null;
  const best = num ?? pic;
  if (best === null) return null;

  const medal = medalOf(best, target, withPictures);
  return (
    <span
      data-testid="pair-best"
      data-medal={medal ?? 'none'}
      className="mt-1 block text-sm font-bold text-glow-600"
    >
      {medal ? medalInfo(medal).icon : '⏱'} {timeText(best)}
      {withPictures ? ' (그림으로)' : ''}
    </span>
  );
}

/** 빈칸 채우기·오늘의 숫자의 제일 빠른 시간. 생김새는 위와 같다. */
function QuizBestLine({ childId, quizKey }: { childId: string; quizKey: string }) {
  const best = quizBestOf(childId, quizKey);
  if (best === null) return null;
  const medal = quizMedalOf(best, quizKey);
  return (
    <span
      data-testid="quiz-best"
      data-medal={medal ?? 'none'}
      className="mt-1 block text-sm font-bold text-glow-600"
    >
      {medal ? medalInfo(medal).icon : '⏱'} {timeText(best)}
    </span>
  );
}

/** 놀이 셋. 차례는 쉬운 것부터다. */
const GAMES: { key: PairGame; name: string; desc: string }[] = [
  { key: 'cards', name: '카드 짝 맞추기', desc: '빠르게 다 찾으면 🥇' },
  { key: 'blank', name: '빈칸 채우기', desc: '7 + □ = 10' },
  { key: 'daily', name: '오늘의 숫자', desc: '한 수만 파고들어요' },
];
