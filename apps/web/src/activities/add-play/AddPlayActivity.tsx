import { useState } from 'react';
import { Button, Card } from '@dailyglow/ui';
import { hasMenuArt, MenuIcon } from '@/components/MenuIcon';
import { useProfile } from '@/stores/profile';
import { spawnConfetti } from '@/lib/confetti';
import type { ActivityProps } from '@/activities/types';
import { Finished } from '@/activities/Finished';
import { Grading } from '@/activities/Grading';
import { Progress } from '@/activities/Progress';
import {
  createQuiz,
  currentIndex,
  nextRound,
  submit,
  type QuizState,
} from '@/activities/quiz-flow';
import {
  ADD_SETTINGS,
  addHint,
  equationOf,
  makeAddSet,
  showsBridge,
  showsIcons,
  type AddProblem,
  type AddSetting,
} from './generate';
import { addBridgeText, bridgeAdd, bridgeSub, subBridgeText } from './bridge';

const PROBLEM_COUNT = 10;
const ROUND_TITLE: Record<number, string> = {
  2: '틀린 문제를 다시 풀어봐요',
  3: '이번엔 힌트를 보고 풀어봐요',
};

export function AddPlayActivity({ onFinish }: ActivityProps) {
  const isPreReader = useProfile((s) => s.profile?.reading_level) === 'pre_reader';

  const [setting, setSetting] = useState<AddSetting | null>(null);
  const [problems, setProblems] = useState<AddProblem[]>([]);
  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  /** 3차에서 방금 틀렸을 때만 쓰는 안내 */
  const [retryMessage, setRetryMessage] = useState('');

  function begin(chosen: AddSetting) {
    setSetting(chosen);
    setProblems(makeAddSet(chosen, PROBLEM_COUNT));
    setQuiz(createQuiz(PROBLEM_COUNT));
    setStartedAt(Date.now());
    setRetryMessage('');
  }

  function finish(state: QuizState) {
    spawnConfetti();
    onFinish({
      totalCount: state.total,
      correctCount: state.firstTryCorrect,
      durationSec: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
      meta: { setting, roundScores: state.roundScores },
    });
  }

  function pick(value: number) {
    if (!quiz) return;
    const index = currentIndex(quiz);
    if (index === null) return;

    const isCorrect = value === problems[index]!.answer;
    // 3차에서 틀리면 같은 문제에 머문다 — 흐름은 submit 이 알아서 처리한다.
    setRetryMessage(quiz.round === 3 && !isCorrect ? '괜찮아요, 다시 세어볼까? 🤔' : '');
    if (isCorrect) spawnConfetti(6);

    // 다 맞혔으면 채점 화면을 건너뛴다. "5개 중 5개 맞았어요" 와
    // "5문제 중 5개 맞혔어요" 를 잇달아 보여주고 계속하기까지 누르게 할 이유가 없다.
    const next = submit(quiz, isCorrect);
    const settled =
      next.phase === 'grading' && next.missed.length === 0 ? nextRound(next) : next;
    setQuiz(settled);
    if (settled.phase === 'done') finish(settled);
  }

  /** 하던 판을 놓고 무엇을 연습할지 고르는 화면으로 돌아간다. */
  function backToMenu() {
    setQuiz(null);
    setSetting(null);
    setRetryMessage('');
  }

  function goOn() {
    if (!quiz) return;
    const next = nextRound(quiz);
    setQuiz(next);
    setRetryMessage('');
    if (next.phase === 'done') finish(next);
  }

  // ── 무엇을 연습할지 고르기 ─────────────────────────────
  if (!quiz || setting === null) {
    return (
      <div className="flex flex-col gap-4">
        <h1
          className={`text-center font-bold text-glow-600 ${isPreReader ? 'text-4xl' : 'text-3xl'}`}
        >
          뭘 연습해볼까?
        </h1>
        <p className="text-center text-slate-500">그림을 보면서 세어봐도 좋아요</p>
        {ADD_SETTINGS.map((s) => (
          <button
            key={s.setting}
            onClick={() => begin(s.setting)}
            className="min-h-touch rounded-3xl bg-white p-5 text-left ring-1 ring-black/5 transition-transform active:scale-95"
          >
            <span className="flex items-center gap-5">
              <span className="flex w-16 shrink-0 justify-center text-5xl">
                {hasMenuArt(s.art) ? (
                  <MenuIcon id={s.art} alt={s.name} className="h-16 w-16" />
                ) : (
                  s.icon
                )}
              </span>
              <span>
                <span
                  className={`block font-bold text-slate-700 ${isPreReader ? 'text-2xl' : 'text-xl'}`}
                >
                  {s.name}
                </span>
                <span className="block text-sm text-slate-400">{s.desc}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
    );
  }

  // ── 끝 ────────────────────────────────────────────────
  if (quiz.phase === 'done') {
    return <Finished emoji="🎉➕✨" quiz={quiz} />;
  }

  // ── 채점 ──────────────────────────────────────────────
  // 다 맞힌 판은 pick 에서 곧장 끝으로 보내므로, 이 화면은 틀린 문제가 있을 때만 뜬다.
  if (quiz.phase === 'grading') {
    return <Grading quiz={quiz} retryLabel="다시 풀기" onNext={goOn} />;
  }

  // ── 문제 풀기 ─────────────────────────────────────────
  const index = currentIndex(quiz);
  if (index === null) return null;
  const problem = problems[index]!;
  const done = quiz.cursor;
  const left = quiz.queue.length - quiz.cursor;

  return (
    <div className="flex flex-col gap-5">
      {quiz.round > 1 ? (
        <p className="text-center font-bold text-glow-600">{ROUND_TITLE[quiz.round]}</p>
      ) : null}

      <Progress total={quiz.queue.length} done={done} />

      <Card className="flex flex-col items-center gap-5 text-center">
        {/* 무엇으로 보여줄지는 단계가 정한다 — 세는 그림 · 십틀 · 아무것도 없음. */}
        <ProblemPicture problem={problem} setting={setting} />

        {/* 쪼개는 단계에서는 가는 길을 보여준다. 답은 적지 않는다. */}
        {showsBridge(setting) ? <BridgeSteps problem={problem} /> : null}

        <div
          data-testid="equation"
          className={`font-bold text-slate-700 ${isPreReader ? 'text-6xl' : 'text-4xl'}`}
        >
          {equationOf(problem)}
        </div>

        {quiz.round === 3 ? (
          <p
            data-testid="hint"
            className="rounded-2xl bg-glow-50 px-4 py-3 text-lg text-glow-700"
          >
            💡 {addHint(problem)}
          </p>
        ) : null}

        <div className="flex justify-center gap-4">
          {problem.choices.map((c) => (
            <button
              key={c}
              data-testid="choice"
              onClick={() => pick(c)}
              className="min-h-touch min-w-touch rounded-3xl bg-glow-100 px-6 text-3xl font-bold text-slate-700 transition-transform active:scale-95"
            >
              {c}
            </button>
          ))}
        </div>

        <p className="min-h-[1.75rem] font-bold text-glow-600">
          {retryMessage || (quiz.round === 1 ? `${left}개 남았어요` : '')}
        </p>
      </Card>

      {/* 하던 판을 놓고 다른 것을 고르러 가는 길. 껍데기의 단추는 활동을 통째로
          나가 버리므로, 이것이 없으면 아이가 판에 갇힌다. */}
      <Button variant="ghost" onClick={backToMenu}>
        ← 다시 고르기
      </Button>
    </div>
  );
}

/**
 * 문제를 눈에 보이게 그린다.
 *
 * 단계마다 다르다.
 *   - **세는 그림** (1~3, 7단계) — 하나하나 세어서 푼다
 *   - **십틀** (4·8·9단계) — 10칸 틀에 채운다. 10을 넘나드는 자리다
 *   - **아무것도 없음** (5·6·10단계) — 외운 것이나 거꾸로 생각하기로 푼다
 */
function ProblemPicture({
  problem,
  setting,
}: {
  problem: AddProblem;
  setting: AddSetting;
}) {
  if (problem.tenFrame) return <TenFrames problem={problem} />;
  if (!showsIcons(setting)) return null;

  // 빼기는 덜어내는 것이라 지워진 자리를 흐리게 남긴다 — 무엇이 빠졌는지 보인다.
  if (problem.shape === 'sub') {
    return (
      <div
        data-testid="objects"
        className="flex min-h-[3.5rem] flex-wrap items-center justify-center gap-1 rounded-2xl bg-glow-50 px-3 py-2 text-3xl"
      >
        {Array.from({ length: problem.a }).map((_, i) => (
          <span key={i} className={i >= problem.answer ? 'opacity-25 line-through' : ''}>
            {problem.icon}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div
      data-testid="objects"
      className="flex min-h-[3.5rem] flex-wrap items-center justify-center gap-3 text-3xl"
    >
      <span className="flex flex-wrap justify-center gap-1 rounded-2xl bg-glow-50 px-3 py-2">
        {Array.from({ length: problem.a }).map((_, i) => (
          <span key={i}>{problem.icon}</span>
        ))}
      </span>
      <span className="text-slate-400">＋</span>
      <span className="flex flex-wrap justify-center gap-1 rounded-2xl bg-glow-50 px-3 py-2">
        {Array.from({ length: problem.b }).map((_, i) => (
          <span key={i}>{problem.icon}</span>
        ))}
      </span>
    </div>
  );
}

/**
 * 십틀(ten frame) — 10칸 짜리 틀.
 *
 * 미국 유치원에서 가장 많이 쓰는 도구다. **10이 눈에 보이게** 하는 것이 전부다.
 * 8 + 5 에서 첫 틀에 여덟 칸이 차 있으면 "두 칸만 더 넣으면 꽉 찬다" 가 보이고,
 * 그래서 5를 2와 3으로 가르게 된다. 말로 설명하기 어려운 것을 그림이 한다.
 *
 * 10 가르기에서는 **한 틀만** 보여준다 — 빈칸이 곧 답이다.
 */
function TenFrames({ problem }: { problem: AddProblem }) {
  // 가르기는 "10 중 몇이 찼나" 를 보여준다. 나머지 단계는 두 수를 이어 채운다.
  const filled = problem.shape === 'split' ? problem.b : problem.a;
  const second = problem.shape === 'split' ? 0 : problem.b;
  const total = filled + second;

  return (
    <div data-testid="ten-frame" className="flex flex-wrap justify-center gap-4">
      {[0, 1].map((frame) => {
        // 두 번째 틀은 10을 넘을 때만 그린다.
        if (frame === 1 && total <= 10) return null;
        return (
          <div key={frame} className="grid grid-cols-5 gap-1 rounded-2xl bg-glow-50 p-2">
            {Array.from({ length: 10 }).map((_, i) => {
              const index = frame * 10 + i;
              const isFirst = index < filled;
              const isSecond = index >= filled && index < total;
              return (
                <span
                  key={i}
                  data-filled={isFirst || isSecond ? 'yes' : undefined}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 ${
                    isFirst
                      ? 'border-glow-500 bg-glow-300'
                      : isSecond
                        ? 'border-sky-400 bg-sky-200'
                        : 'border-dashed border-glow-300'
                  }`}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 쪼개는 과정.
 *
 * 영숙님이 짜 주었다 — "8 + 7 → 8은 2가 있으면 10, 7을 2와 5로 나눠서 →
 * 10 + 5 = 15. 화면에 쪼개는 과정을 보여주고, 익숙해지면 과정 없이 답만."
 *
 * **마지막 줄은 가린다.** 세 걸음을 다 보여주면 답이 그대로 적혀 있어 아이가
 * 읽기만 하면 된다. 두 걸음까지만 보여주고 마지막은 아이가 맞춘다.
 *
 * 빼기는 **두 길을 다 보여준다.** 영숙님이 둘 다 지원하라고 했다 — 아이마다
 * 손에 붙는 길이 다르고, 두 길이 같은 답에 닿는다는 것 자체가 배울 거리다.
 */
function BridgeSteps({ problem }: { problem: AddProblem }) {
  if (problem.shape === 'add') {
    const steps = addBridgeText(bridgeAdd(problem.a, problem.b));
    return (
      <div data-testid="bridge" className="flex w-full flex-col gap-2">
        {steps.slice(0, -1).map((line, i) => (
          <p
            key={line}
            className="rounded-2xl bg-glow-50 px-4 py-3 text-lg text-glow-700"
          >
            <b className="mr-2">{i + 1}</b>
            {line}
          </p>
        ))}
        <p className="rounded-2xl border-2 border-dashed border-glow-300 px-4 py-3 text-lg text-slate-400">
          <b className="mr-2">3</b>이제 더하면 얼마일까요?
        </p>
      </div>
    );
  }

  if (problem.shape !== 'sub') return null;

  // 빼기 — 두 길을 나란히 보여준다.
  const down = subBridgeText(bridgeSub(problem.a, problem.b, 'downToTen'));
  const from = subBridgeText(bridgeSub(problem.a, problem.b, 'fromTen'));

  return (
    <div data-testid="bridge" className="flex w-full flex-col gap-3">
      <p className="text-sm text-slate-400">두 가지 길이 있어요. 편한 쪽으로 해보세요.</p>

      <div className="flex flex-col gap-2 rounded-2xl bg-glow-50 p-3">
        <p className="text-sm font-bold text-glow-600">① 10까지 내려가기</p>
        {down.slice(0, -1).map((line) => (
          <p key={line} className="text-lg text-glow-700">
            {line}
          </p>
        ))}
      </div>

      <div className="flex flex-col gap-2 rounded-2xl bg-sky-50 p-3">
        <p className="text-sm font-bold text-sky-600">② 10에서 빼기</p>
        {from.slice(0, -1).map((line) => (
          <p key={line} className="text-lg text-sky-700">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}
