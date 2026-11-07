import { useEffect, useRef, useState } from 'react';
import { Button, Card } from '@dailyglow/ui';
import { spawnConfetti } from '@/lib/confetti';
import {
  isFast,
  makeQuizSet,
  QUIZ_COUNT,
  TRICKS,
  type QuizProblem,
  type QuizSetting,
} from './quiz';
import { NumberFrame, pickFace } from './NumberFrame';

/** 한 문제를 푼 기록. */
export interface QuizAnswer {
  pairKey: string;
  ms: number;
  correct: boolean;
  fast: boolean;
}

/**
 * 빠르기를 재는 한 판.
 *
 * 빈칸 채우기 · 오늘의 숫자가 이 화면을 쓴다. 묻는 글만 다르고 하는 일은 같다 —
 * **빨리 답하면 ⭐, 느리면 그 짝이 다시 나온다.**
 *
 * 왜 빠르기를 재는가. 받아올림은 7을 보면 3이 *생각하지 않고* 떠올라야
 * 빨라진다. 맞히기만 보면 손가락을 세어서 맞힌 아이와 바로 아는 아이가 같은
 * 점수를 받는다.
 */
export function QuizRound({
  setting,
  title,
  onDone,
  onQuit,
}: {
  setting: QuizSetting;
  title: string;
  onDone: (answers: QuizAnswer[]) => void;
  onQuit: () => void;
}) {
  const [problems, setProblems] = useState<QuizProblem[]>(() => makeQuizSet(setting));
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  /** 방금 누른 보기와 그 결과. 잠깐 보여주고 넘어간다. */
  const [just, setJust] = useState<{ value: number; correct: boolean; fast: boolean } | null>(
    null,
  );
  /** 이 문제에서 한 번이라도 틀렸는가 */
  const [missed, setMissed] = useState(false);
  /**
   * **그림틀을 보여 줄 것인가.**
   *
   * 영숙님이 물었다 — "빈칸 채우기는 시윤이가 하기 어려울 것 같은데, 이건
   * 난이도 조정을 어떻게 해야 하지?" 식만 보여 주면 세어 볼 데가 없다.
   *
   * 5·10 단계에서는 **처음부터 켜 둔다.** 그 단계를 고르는 아이는 아직 그림이
   * 필요하고, 필요 없는 아이는 스위치를 끄거나 두 자리 단계로 간다. 카드 짝
   * 맞추기와 같은 방식이다.
   */
  const [showFrame, setShowFrame] = useState(true);
  /** 이 판에서 쓸 그림. 한 판 안에서 섞이면 개수가 아니라 그림을 보게 된다. */
  const [face] = useState(() => pickFace());

  /** 문제가 화면에 뜬 때. 여기서부터 잰다. */
  const shownAt = useRef(Date.now());
  useEffect(() => {
    shownAt.current = Date.now();
  }, [at]);

  const problem = problems[at];
  if (!problem) return null;

  function pick(value: number) {
    if (!problem || just) return;

    const ms = Date.now() - shownAt.current;
    const correct = value === problem.answer;
    const fast = correct && !missed && isFast(ms);

    setJust({ value, correct, fast });

    if (!correct) {
      setMissed(true);
      // 틀리면 그 자리에 머문다. 답을 알려주지 않고 다시 고르게 한다.
      window.setTimeout(() => setJust(null), 800);
      return;
    }

    if (fast) spawnConfetti(8);

    const next = [...answers, { pairKey: problem.pairKey, ms, correct: !missed, fast }];
    setAnswers(next);

    window.setTimeout(() => {
      setJust(null);
      setMissed(false);

      // **느렸거나 틀린 짝은 다시 나온다.** 영숙님이 정한 방식이다.
      if (!fast && problems.length < QUIZ_COUNT + 4) {
        setProblems([...problems, problem]);
      }

      if (at + 1 >= problems.length) {
        onDone(next);
        return;
      }
      setAt(at + 1);
    }, 900);
  }

  const left = problems.length - at;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-glow-600">{title}</p>
        <p className="text-slate-400">{left}개 남았어요</p>
      </div>

      <Card className="flex flex-col items-center gap-6 text-center">
        <p
          data-testid="quiz-question"
          className="text-5xl font-bold leading-tight text-slate-700"
        >
          {problem.question}
        </p>

        {/*
          **아는 쪽을 그림으로 채워 보여 준다.**

          `7 + □ = 10` 이면 열 칸 가운데 일곱 칸이 그림이고 셋이 비어 있다.
          빈칸을 세면 답이 나온다 — 식을 읽는 법을 배우는 동안 수는 눈으로
          확인한다. 아는 아이에게는 거슬리지 않게, 스위치로 끌 수 있다.
        */}
        {problem.frame ? (
          <>
            {showFrame ? (
              <NumberFrame
                value={problem.frame.known}
                total={problem.frame.total}
                face={face}
                size="lg"
              />
            ) : null}
            <button
              type="button"
              data-testid="toggle-frame"
              data-on={showFrame ? 'yes' : undefined}
              onClick={() => setShowFrame(!showFrame)}
              className={`min-h-touch rounded-2xl px-5 py-2 font-bold transition-transform active:scale-95 ${
                showFrame ? 'bg-glow-100 text-glow-700' : 'bg-glow-50 text-glow-700'
              }`}
            >
              {showFrame ? '🔢 식만 보기' : '🐻 그림으로 보기'}
            </button>
          </>
        ) : null}

        <div className="flex flex-wrap justify-center gap-3">
          {problem.choices.map((c) => {
            const chosen = just?.value === c;
            return (
              <button
                key={c}
                type="button"
                data-testid="quiz-choice"
                data-value={c}
                disabled={Boolean(just)}
                onClick={() => pick(c)}
                className={`min-h-touch min-w-touch rounded-3xl px-7 py-4 text-4xl font-bold transition-transform active:scale-95 ${
                  chosen
                    ? just!.correct
                      ? 'bg-glow-300 text-slate-700'
                      : 'bg-rose-100 text-rose-400'
                    : 'bg-glow-50 text-slate-700'
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>

        {/* 빨리 맞히면 ⭐. 맞았지만 느렸으면 그 짝이 다시 나온다고 알려준다. */}
        <p
          data-testid="quiz-mark"
          className="min-h-[2.5rem] text-3xl font-bold text-glow-600"
        >
          {just?.correct ? (just.fast ? '⭐' : '맞았어요') : just ? '다시 골라볼까요?' : ''}
        </p>

        {/* 느리거나 틀렸을 때만 요령을 짚어 준다. */}
        {missed ? (
          <p data-testid="quiz-hint" className="rounded-2xl bg-glow-50 px-4 py-3 text-lg text-glow-700">
            💡 {problem.hint}
          </p>
        ) : null}
      </Card>

      {/* 오늘의 숫자는 요령 카드를 늘 띄워 둔다 — 그 수를 파고드는 날이라서. */}
      {setting.mode === 'daily' ? (
        <Card data-testid="trick-card" className="bg-glow-50 text-lg text-glow-700">
          🎯 <b>+{setting.dayNumber} 요령</b> — {TRICKS[setting.dayNumber]}
        </Card>
      ) : null}

      <Button variant="ghost" onClick={onQuit}>
        ← 다시 고르기
      </Button>
    </div>
  );
}
