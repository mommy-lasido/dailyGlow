import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card } from '@dailyglow/ui';
import { spawnConfetti } from '@/lib/confetti';
import { useProfile } from '@/stores/profile';
import type { ActivityProps } from '@/activities/types';
import {
  answerAt,
  cellAt,
  DRILL_OPS,
  DRILL_SIZES,
  formatTime,
  isCellCorrect,
  isCellFilled,
  levelsOf,
  makePuzzle,
  sideOf,
  type CellInput,
  type DrillCells,
  type DrillOp,
  type DrillPuzzle,
} from './generate';
import {
  compareToHistory,
  fetchDrillRecords,
  improvement,
  matching,
  recent,
  summarize,
} from './records';
import { TimeChart } from './TimeChart';
import { photoGradingAvailable, readAndGrade, type PhotoResult } from './photo';

/**
 * 화면의 세 걸음.
 *   고르기 — 셈·단계·칸 수를 정한다
 *   문제   — 표를 보고 무엇을 할지 정한다 (화면에서 풀기 / 인쇄 / 새 문제 / 종이 기록)
 *   풀기   — 표의 칸에 직접 적는다
 */
type Step = 'setup' | 'problem' | 'solve';

/**
 * 100칸 계산.
 *
 * 예전 앱의 짜임을 그대로 옮겼다 — 네 가지 셈, 25·64·100칸, 단계별 수 범위,
 * 화면에서 풀기와 인쇄해서 종이로 풀기.
 *
 * 처음에는 고르는 화면에 표까지 얹었는데 너무 번잡했다. 정할 것을 다 정한 뒤에
 * 문제를 보여주고, **문제를 보면서** 화면에서 풀지 인쇄할지 정하게 한다.
 *
 * 다른 활동의 3단계 흐름은 쓰지 않는다. 백 칸을 한 칸씩 물어보면 표를 채우는 맛이
 * 사라지고 빠르기를 재는 일도 어그러진다. 다 채우고 채점한 뒤 틀린 칸만 고친다.
 */
export function GridDrillActivity({ lesson, onFinish }: ActivityProps) {
  const profile = useProfile((st) => st.profile);
  const [step, setStep] = useState<Step>('setup');
  const [op, setOp] = useState<DrillOp>('+');
  const [levelId, setLevelId] = useState(1);
  const [cells, setCells] = useState<DrillCells>(100);

  const [puzzle, setPuzzle] = useState<DrillPuzzle | null>(null);
  const [wrote, setWrote] = useState<Record<number, CellInput>>({});
  const [graded, setGraded] = useState(false);
  /** 처음 채점했을 때 맞은 칸 수. 실력은 이 숫자로 잰다. */
  const [firstScore, setFirstScore] = useState<number | null>(null);
  const [showAnswers, setShowAnswers] = useState(false);

  /** 시계는 **첫 글자를 적는 순간** 시작한다. 표를 들여다보는 시간은 세지 않는다. */
  const startedAt = useRef<number | null>(null);
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState(0);
  const [finalSec, setFinalSec] = useState<number | null>(null);
  /** 끝낼 때 창고에 있던 기록 수. 이번 판이 창고에 닿았는지 가리는 데 쓴다. */
  const countAtFinish = useRef(0);

  /**
   * 종이로 풀 때의 기록. 인쇄한 종이에는 앱이 손을 댈 수 없으므로, 옆에서
   * 스톱워치를 눌러 시간을 재고 채점한 개수를 적어 넣는다.
   */
  const paperStart = useRef<number | null>(null);
  const [paperRunning, setPaperRunning] = useState(false);
  const [paperSec, setPaperSec] = useState(0);
  const [paperCorrect, setPaperCorrect] = useState('');
  const [paperSaved, setPaperSaved] = useState(false);

  /**
   * 사진으로 채점하기. 열쇠가 넷리파이에 없으면 이 칸은 아예 나타나지 않는다.
   * 열쇠를 쓰지 않고 물어보는 것이라 이 확인에는 돈이 들지 않는다.
   */
  const { data: photoReady = false } = useQuery({
    queryKey: ['photo-grading-available'],
    queryFn: photoGradingAvailable,
    staleTime: 1000 * 60 * 60,
  });
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photo, setPhoto] = useState<PhotoResult | null>(null);

  async function onPhoto(file: File | undefined) {
    if (!file || !puzzle) return;
    setPhotoBusy(true);
    setPhotoError('');
    setPhoto(null);
    try {
      const result = await readAndGrade(puzzle, file);
      setPhoto(result);
      // 읽어 온 개수를 기록 칸에 미리 채워 준다. 부모가 보고 고칠 수 있다.
      setPaperCorrect(String(result.correct));
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : '사진을 읽지 못했어요.');
    } finally {
      setPhotoBusy(false);
    }
  }

  /**
   * 지난 기록. 목표 시간을 들이대는 대신 **자기 기록이 줄어드는지**만 본다.
   * 기록을 못 읽어도 문제는 풀 수 있어야 하므로 화면을 막지 않는다.
   */
  const { data: records = [], refetch: refetchRecords } = useQuery({
    queryKey: ['drill-records', profile?.id, lesson.id],
    enabled: Boolean(profile),
    queryFn: () => fetchDrillRecords(profile!.id, lesson.id),
  });
  /**
   * 지금 어느 쪽 기록을 보는가.
   *
   * 영숙님이 물어서 갈랐다 — "종이로 푼 기록을 넣으면 그건 어떻게 합쳐져서
   * 랭킹에 기록되는 거야?" 그 전에는 **그냥 섞였다.** 화면에서는 숫자를 눌러
   * 넣고 종이에서는 연필로 쓰는데, 쓰는 쪽이 칸마다 몇 초씩 더 걸린다. 섞어
   * 두면 종이로 아무리 잘해도 화면 기록을 못 깨서, 정작 연필로 하는 날만
   * 기록이 나빠 보인다.
   *
   * `solve` 는 화면에서 푸는 자리, `problem` 은 종이로 풀고 시간을 재는
   * 자리다. 각 화면이 자기 쪽 기록만 본다.
   */
  const mode: 'screen' | 'paper' = step === 'solve' ? 'screen' : 'paper';
  const mine = matching(records, op, levelId, cells, mode);
  const history = summarize(mine);
  /** 화면에 적을 이름. 무슨 기록인지 알아야 견줄 수 있다. */
  const modeName = mode === 'paper' ? '종이' : '화면';
  /**
   * 종이 기록 막대. 저장을 누른 뒤에만 이번 판을 얹는다.
   *
   * 화면 쪽과 달리 창고에서 다시 읽어 오지 않으므로 늘 얹어도 두 번 세지
   * 않는다.
   */
  const paperLog = paperSaved
    ? recent([...mine, { durationSec: paperSec, op, cells, levelId, mode: 'paper' as const }])
    : recent(mine);
  /**
   * 아이에게 보여 줄 지난 기록. **이번 판까지 넣어** 그린다.
   *
   * 창고에 기록이 닿는 데는 1.5초쯤 걸리는데, 끝난 그 자리에서 "방금 내 막대"
   * 가 안 보이면 빨라진 것을 느낄 수가 없다. 그래서 화면에서 먼저 붙인다.
   *
   * **다만 두 번 붙이면 안 된다.** 영숙님 화면에 0:49 가 두 줄로 떴다 — 창고에서
   * 다시 읽어 온 뒤에도 내가 또 더하고 있었다. 끝낼 때 세어 둔 개수보다 늘었으면
   * 창고 쪽이 이미 이번 판을 담고 있다는 뜻이므로, 그때는 더하지 않는다.
   */
  const landed = finalSec !== null && mine.length > countAtFinish.current;
  const log =
    finalSec === null || landed
      ? recent(mine)
      : recent([...mine, { durationSec: finalSec, op, cells, levelId, mode }]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!paperRunning) return;
    const id = setInterval(() => {
      if (paperStart.current !== null) {
        setPaperSec(Math.round((Date.now() - paperStart.current) / 1000));
      }
    }, 200);
    return () => clearInterval(id);
  }, [paperRunning]);

  /** 표를 새로 만들고 적은 것·시간·기록을 모두 비운다. */
  function freshPuzzle() {
    setPuzzle(makePuzzle(op, cells, levelId));
    setWrote({});
    setGraded(false);
    setFirstScore(null);
    setShowAnswers(false);
    startedAt.current = null;
    setRunning(false);
    setFinalSec(null);
    paperStart.current = null;
    setPaperRunning(false);
    setPaperSec(0);
    setPaperCorrect('');
    setPaperSaved(false);
    // 사진으로 읽어 온 것도 함께 지운다. 새 표에는 예전 답이 아무 뜻이 없고,
    // 그대로 두면 지난 사진의 숫자가 새 표 위에 얹혀 엉뚱하게 채점된다.
    setPhoto(null);
    setPhotoError('');
    setPhotoBusy(false);
  }

  function type(index: number, field: 'value' | 'remainder', text: string) {
    // 숫자만 받는다. 답이 음수가 되는 단계는 없으므로 빼기표는 받지 않는다.
    const clean = text.replace(/[^0-9]/g, '').slice(0, 4);
    if (startedAt.current === null) {
      startedAt.current = Date.now();
      setNow(Date.now());
      setRunning(true);
    }
    setWrote((prev) => ({
      ...prev,
      [index]: { value: '', ...prev[index], [field]: clean },
    }));
  }

  function grade() {
    if (!puzzle) return;
    const correct = countCorrect(puzzle, wrote);
    setGraded(true);
    const first = firstScore ?? correct;
    if (firstScore === null) setFirstScore(correct);

    if (correct !== puzzle.cells) return;

    const sec = startedAt.current
      ? Math.max(1, Math.round((Date.now() - startedAt.current) / 1000))
      : 1;
    countAtFinish.current = mine.length;
    setFinalSec(sec);
    setRunning(false);
    spawnConfetti();
    // 새 기록이 남았으니 다음 판에서는 그것과 견준다.
    setTimeout(() => void refetchRecords(), 1500);
    onFinish({
      totalCount: puzzle.cells,
      // 실력은 처음 채점했을 때의 점수로 잰다 — 고친 뒤의 만점으로는 재지 못한다.
      correctCount: first,
      durationSec: sec,
      mode: 'screen',
      meta: { op: puzzle.op, cells: puzzle.cells, levelId, elapsedSec: sec },
    });
  }

  // ── ① 고르기 ──────────────────────────────────────────
  if (step === 'setup' || !puzzle) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-center text-3xl font-bold text-glow-600">100칸 계산</h1>

        <Card className="flex flex-col gap-3">
          <p className="font-bold text-glow-700">어떤 셈을 할까요?</p>
          <div className="flex flex-wrap gap-2">
            {DRILL_OPS.map((o) => (
              <button
                key={o.op}
                data-testid="op"
                data-op={o.op}
                onClick={() => {
                  setOp(o.op);
                  setLevelId(1);
                }}
                className={`min-h-touch flex-1 rounded-2xl px-4 text-lg font-bold ${
                  op === o.op ? 'bg-glow-500 text-white' : 'bg-glow-100 text-slate-700'
                }`}
              >
                {o.label} {o.op}
              </button>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <p className="font-bold text-glow-700">어느 단계로 할까요?</p>
          <div className="flex flex-col gap-2">
            {levelsOf(op).map((l) => (
              <button
                key={l.id}
                data-testid="level"
                data-level={l.id}
                onClick={() => setLevelId(l.id)}
                className={`min-h-touch rounded-2xl px-4 text-left text-lg font-bold ${
                  levelId === l.id ? 'bg-glow-500 text-white' : 'bg-glow-100 text-slate-700'
                }`}
              >
                {l.badge} {l.label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <p className="font-bold text-glow-700">몇 칸으로 할까요?</p>
          <div className="flex flex-wrap gap-2">
            {DRILL_SIZES.map((s) => (
              <button
                key={s.cells}
                data-testid="size"
                data-cells={s.cells}
                onClick={() => setCells(s.cells)}
                className={`min-h-touch flex-1 rounded-2xl px-3 text-base font-bold ${
                  cells === s.cells ? 'bg-glow-500 text-white' : 'bg-glow-100 text-slate-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          {/* 목표 시간은 적지 않는다. 견줄 상대는 남이 아니라 어제의 자기다. */}
          {history.bestSec !== null ? (
            <p data-testid="my-record" className="text-sm text-slate-500">
              {modeName}에서 가장 빠른 기록 {formatTime(history.bestSec)} · {history.count}번
              했어요
            </p>
          ) : null}
          <p className="text-sm text-slate-400">
            100칸이 어려우면 25칸부터 도전해도 괜찮아요.
          </p>
        </Card>

        <Button
          size="lg"
          onClick={() => {
            freshPuzzle();
            setStep('problem');
          }}
        >
          문제 보기
        </Button>
      </div>
    );
  }

  const typed = Number(paperCorrect);
  const canSavePaper =
    paperCorrect !== '' && typed >= 0 && typed <= puzzle.cells && paperSec > 0;

  // ── ② 문제 ────────────────────────────────────────────
  if (step === 'problem') {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h1 className="text-2xl font-bold text-glow-600">
            {puzzle.op} {puzzle.cells}칸
            {history.bestSec !== null ? (
              <span data-testid="my-record" className="ml-3 text-lg text-slate-500">
                {modeName} 기록 {formatTime(history.bestSec)}
              </span>
            ) : null}
          </h1>
          <Button variant="ghost" onClick={() => setStep('setup')}>
            ← 다시 고르기
          </Button>
        </div>

        {/* 네 가지를 한 줄에 둔다. 화면이 좁으면 저절로 다음 줄로 넘어간다. */}
        <Card className="flex flex-wrap items-center gap-2 print:hidden">
          <Button onClick={() => setStep('solve')}>💻 화면에서 풀기</Button>
          <Button onClick={() => window.print()}>🖨️ 인쇄하기</Button>
          <Button variant="ghost" onClick={freshPuzzle}>
            🎲 새 문제 만들기
          </Button>
          {/* 답을 볼 때와 감출 때의 그림이 서로 달라야, 지금 어느 쪽인지 한눈에 보인다. */}
          <Button variant="ghost" onClick={() => setShowAnswers((v) => !v)}>
            {showAnswers ? '🙈 답 숨기기' : '👀 답 보기'}
          </Button>
        </Card>

        <PuzzleTable
          puzzle={puzzle}
          wrote={{}}
          readOnly
          showAnswers={showAnswers}
          photoWrong={photo?.wrongIndexes}
          photoCells={photo?.cells}
        />

        {/* 종이로 푼 기록은 앱이 저절로 알 수 없다. 옆에서 재고 적어 넣는다. */}
        <Card className="flex flex-col gap-4 print:hidden">
          <p className="font-bold text-glow-700">
            종이로 풀었다면 기록 남기기
          </p>

          <div className="flex items-center justify-between gap-3">
            <span data-testid="paper-timer" className="text-3xl font-bold text-glow-600">
              {formatTime(paperSec)}
            </span>
            <div className="flex gap-2">
              {paperRunning ? (
                <Button onClick={() => setPaperRunning(false)}>멈춤</Button>
              ) : (
                <Button
                  onClick={() => {
                    paperStart.current = Date.now() - paperSec * 1000;
                    setPaperRunning(true);
                  }}
                >
                  {paperSec > 0 ? '이어서' : '시작'}
                </Button>
              )}
              <Button
                variant="ghost"
                onClick={() => {
                  setPaperRunning(false);
                  paperStart.current = null;
                  setPaperSec(0);
                }}
              >
                되돌리기
              </Button>
            </div>
          </div>

          {/* 사진으로 채점하기. 읽어 온 개수를 아래 칸에 미리 채워 준다. */}
          {photoReady ? (
            <div data-testid="photo" className="flex flex-col gap-2 rounded-2xl bg-glow-50 p-3">
              <label className="flex flex-wrap items-center gap-3">
                <span className="min-h-touch flex cursor-pointer items-center rounded-2xl bg-glow-500 px-5 font-bold text-white">
                  📷 사진으로 채점하기
                  <input
                    data-testid="photo-input"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => void onPhoto(e.target.files?.[0])}
                  />
                </span>
                {photoBusy ? (
                  <span className="text-slate-500">사진을 읽는 중이에요…</span>
                ) : null}
              </label>

              {photoError ? (
                <p data-testid="photo-error" className="font-bold text-red-500">
                  {photoError}
                </p>
              ) : null}

              {photo ? (
                <div data-testid="photo-result" className="text-slate-600">
                  <p className="font-bold text-glow-700">
                    {photo.total}칸 중 {photo.correct}칸 맞았어요.
                    {photo.wrongIndexes.length > 0
                      ? ` ${photo.wrongIndexes.length}칸은 틀렸어요.`
                      : ''}
                  </p>
                  {/* 안 쓴 칸과 못 읽은 칸은 다른 이야기다. 안 쓴 것은 사진 탓이 아니다. */}
                  {photo.blankIndexes.length > 0 ? (
                    <p data-testid="photo-blank" className="text-sm text-slate-500">
                      {photo.blankIndexes.length}칸은 아직 안 썼어요.
                    </p>
                  ) : null}
                  {photo.unreadIndexes.length > 0 ? (
                    <p data-testid="photo-unread" className="text-sm text-slate-500">
                      {photo.unreadIndexes.length}칸은 흐려서 못 읽었어요. 눈으로 보고
                      개수를 고쳐주세요.
                    </p>
                  ) : null}
                  {photo.shifted ? (
                    <p data-testid="photo-shifted" className="text-sm text-slate-500">
                      표의 차례가 어긋나게 읽혀서 바로잡았어요.
                    </p>
                  ) : null}
                  <p className="text-sm text-slate-400">
                    표에 읽어 온 값이 적혀 있어요. 다르게 읽은 것이 있으면 개수를 고쳐주세요.
                  </p>
                </div>
              ) : null}

              <p className="text-sm text-slate-400">
                표 전체가 나오게, 밝은 곳에서 똑바로 찍어주세요.
              </p>
            </div>
          ) : null}

          <label className="flex items-center gap-3">
            <span className="text-slate-600">{puzzle.cells}칸 중 맞은 개수</span>
            <input
              data-testid="paper-correct"
              inputMode="numeric"
              value={paperCorrect}
              onChange={(e) =>
                setPaperCorrect(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))
              }
              className="min-h-touch w-24 rounded-2xl bg-glow-50 px-4 text-center text-2xl font-bold text-slate-700 outline-none"
            />
          </label>

          {paperSaved ? (
            <>
              <p data-testid="paper-saved" className="font-bold text-glow-600">
                기록했어요! {formatTime(paperSec)} 만에 {typed}칸 맞았어요.
              </p>

              {/* **종이로 한 것도 막대로 보여 준다.** 계산 연습은 종이로 하는
                  것이 이 집의 규칙이라, 오히려 이쪽이 아이가 빨라지는 것을
                  느껴야 하는 자리다. */}
              {paperLog.length >= 2 ? (
                <div className="mt-2 w-full">
                  <p className="mb-2 text-sm font-bold text-slate-500">
                    내가 빨라진 기록 (종이)
                  </p>
                  <TimeChart records={paperLog} justNow={paperSec} />
                  {(() => {
                    const gain = improvement(paperLog);
                    return gain !== null ? (
                      <p className="mt-3 font-bold text-glow-600">
                        처음 할 때보다 {formatTime(gain)} 빨라졌어요! 🚀
                      </p>
                    ) : null;
                  })()}
                </div>
              ) : null}
            </>
          ) : (
            <Button
              size="lg"
              disabled={!canSavePaper}
              onClick={() => {
                setPaperSaved(true);
                spawnConfetti();
                onFinish({
                  totalCount: puzzle.cells,
                  correctCount: typed,
                  durationSec: paperSec,
                  mode: 'paper',
                  meta: {
                    op: puzzle.op,
                    cells: puzzle.cells,
                    levelId,
                    elapsedSec: paperSec,
                  },
                });
              }}
            >
              기록 저장
            </Button>
          )}
        </Card>

      </div>
    );
  }

  // ── ③ 화면에서 풀기 ───────────────────────────────────
  const elapsed =
    finalSec ?? (startedAt.current ? Math.round((now - startedAt.current) / 1000) : 0);
  const filledCount = Array.from({ length: puzzle.cells }).filter((_, i) =>
    isCellFilled(puzzle.op, wrote[i]),
  ).length;
  const done = finalSec !== null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between px-1">
        <span className="text-slate-500">
          {filledCount} / {puzzle.cells}칸
        </span>
        <span className="flex items-baseline gap-2">
          <span data-testid="timer" className="text-xl font-bold text-glow-600">
            {formatTime(elapsed)}
          </span>
          {history.bestSec !== null ? (
            <span data-testid="my-record" className="text-sm text-slate-400">
              / {modeName} 기록 {formatTime(history.bestSec)}
            </span>
          ) : null}
        </span>
      </div>

      <PuzzleTable puzzle={puzzle} wrote={wrote} graded={graded} onType={type} />

      {done ? (
        <Card className="flex flex-col items-center gap-3 text-center">
          <span className="text-5xl">🎉</span>
          <h2 className="text-2xl font-bold text-glow-600">다 맞혔어요!</h2>
          <p data-testid="result" className="text-slate-600">
            {formatTime(finalSec!)} 만에 {puzzle.cells}칸을 다 채웠어요.
          </p>
          <p data-testid="record-result" className="font-bold text-glow-600">
            {(() => {
              const c = compareToHistory(finalSec!, history);
              if (c.kind === 'first') return '첫 기록이에요! 다음엔 이 시간을 줄여봐요.';
              if (c.kind === 'best')
                return `내 기록을 ${formatTime(c.deltaSec)} 이나 줄였어요! 🎉`;
              return `${modeName}에서 가장 빠른 기록은 ${formatTime(history.bestSec!)} 이에요. 다음에 줄여봐요.`;
            })()}
          </p>
          {firstScore !== null && firstScore < puzzle.cells ? (
            <p className="text-sm text-slate-400">
              처음 채점에서는 {firstScore}칸이 맞았어요.
            </p>
          ) : null}

          {/*
            **지난 기록을 막대로 보여 준다.** 영숙님이 내준 일이다 — "본인이
            스스로 빨라졌다는 걸 느낄 수 있게 해보고 싶어."

            숫자 한 줄로는 빨라지는 것이 보이지 않는다. 여러 번을 나란히 놓아야
            줄어드는 모습이 드러난다.
          */}
          {log.length >= 2 ? (
            <div className="mt-2 w-full">
              <p className="mb-2 text-sm font-bold text-slate-500">
                내가 빨라진 기록 ({modeName})
              </p>
              <TimeChart records={log} justNow={finalSec!} />
              {(() => {
                const gain = improvement(log);
                return gain !== null ? (
                  <p data-testid="improvement" className="mt-3 font-bold text-glow-600">
                    처음 할 때보다 {formatTime(gain)} 빨라졌어요! 🚀
                  </p>
                ) : null;
              })()}
            </div>
          ) : null}
          <div className="flex gap-3">
            <Button
              onClick={() => {
                freshPuzzle();
                setStep('problem');
              }}
            >
              🎲 새 문제
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col items-center gap-3 text-center">
          {graded ? (
            <p data-testid="score" className="text-lg font-bold text-glow-600">
              {puzzle.cells}칸 중 {countCorrect(puzzle, wrote)}칸 맞았어요. 빨간 칸을
              고쳐볼까요?
            </p>
          ) : (
            <p className="text-slate-500">
              다 채우면 채점해요. 엔터를 누르면 다음 칸으로 가요.
            </p>
          )}
          <div className="flex gap-3">
            <Button size="lg" onClick={grade}>
              채점하기
            </Button>
            <Button variant="ghost" onClick={() => setStep('problem')}>
              ← 문제 화면으로
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function countCorrect(p: DrillPuzzle, wrote: Record<number, CellInput>): number {
  let n = 0;
  for (let i = 0; i < p.cells; i += 1) {
    if (isCellCorrect(p, i, wrote[i] ?? { value: '' })) n += 1;
  }
  return n;
}

/**
 * 표.
 *
 * 인쇄할 때는 표만 남기고 나머지를 감춘다(`print:hidden`).
 */
function PuzzleTable({
  puzzle,
  wrote,
  graded = false,
  readOnly = false,
  showAnswers = false,
  photoWrong,
  photoCells,
  onType,
}: {
  puzzle: DrillPuzzle;
  wrote: Record<number, CellInput>;
  graded?: boolean;
  readOnly?: boolean;
  showAnswers?: boolean;
  /** 사진으로 채점했을 때 틀린 칸 */
  photoWrong?: number[];
  /** 사진에서 읽어 온 것. 표에 그대로 보여줘 무엇을 잘못 읽었는지 눈으로 알게 한다. */
  photoCells?: string[][];
  onType?: (index: number, field: 'value' | 'remainder', text: string) => void;
}) {
  const side = sideOf(puzzle.cells);

  /** 엔터를 누르면 다음 칸으로. 예전 앱과 같다. */
  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const inputs = Array.from(
      e.currentTarget.closest('table')?.querySelectorAll('input') ?? [],
    ) as HTMLInputElement[];
    const i = inputs.indexOf(e.currentTarget);
    if (i >= 0 && i < inputs.length - 1) inputs[i + 1]!.focus();
    else e.currentTarget.blur();
  }

  return (
    <div className="overflow-x-auto">
      <table data-testid="drill-table" className="mx-auto border-collapse">
        <tbody>
          <tr>
            <td className="h-12 w-12 border border-glow-300 bg-glow-500 text-center text-lg font-bold text-white">
              {puzzle.op}
            </td>
            {puzzle.colHeaders.map((c, ci) => (
              <td
                key={ci}
                className="h-12 w-12 border border-glow-300 bg-glow-100 text-center font-bold text-glow-700"
              >
                {c}
              </td>
            ))}
          </tr>
          {puzzle.rowHeaders.map((r, ri) => (
            <tr key={ri}>
              <td className="h-12 w-12 border border-glow-300 bg-glow-100 text-center font-bold text-glow-700">
                {r}
              </td>
              {puzzle.colHeaders.map((_, ci) => {
                const index = ri * side + ci;
                const a = answerAt(puzzle, index);
                const mine = wrote[index] ?? { value: '' };
                const wrong =
                  (graded && !isCellCorrect(puzzle, index, mine)) ||
                  (photoWrong?.includes(index) ?? false);
                const { row, col } = cellAt(puzzle, index);
                return (
                  <td
                    key={ci}
                    data-testid="cell"
                    data-index={index}
                    className={`h-12 w-12 border border-glow-300 text-center ${
                      wrong ? 'bg-red-50' : ''
                    }`}
                  >
                    {readOnly ? (
                      <span className="flex flex-col leading-tight">
                        {/* 사진에서 읽어 온 것 — 아이가 쓴 것으로 본 값 */}
                        {photoCells ? (
                          <span
                            data-testid="photo-cell"
                            className={`text-sm font-bold ${
                              wrong ? 'text-red-500' : 'text-slate-600'
                            }`}
                          >
                            {photoCells[ri]?.[ci] || '·'}
                          </span>
                        ) : null}
                        {/* 바른 답 — 틀린 칸이거나 답 보기를 켰을 때만 */}
                        {showAnswers || wrong ? (
                          <span className="text-xs font-bold text-glow-700">
                            {puzzle.op === '÷' ? `${a.quotient}…${a.remainder}` : a.value}
                          </span>
                        ) : null}
                      </span>
                    ) : puzzle.op === '÷' ? (
                      <span className="flex flex-col">
                        <input
                          data-testid="input"
                          data-index={index}
                          data-field="value"
                          inputMode="numeric"
                          aria-label={`${row} 나누기 ${col} 의 몫`}
                          value={mine.value}
                          onKeyDown={onKeyDown}
                          onChange={(e) => onType?.(index, 'value', e.target.value)}
                          className="w-full bg-transparent text-center text-sm font-bold outline-none"
                          placeholder="몫"
                        />
                        <input
                          data-testid="input"
                          data-index={index}
                          data-field="remainder"
                          inputMode="numeric"
                          aria-label={`${row} 나누기 ${col} 의 나머지`}
                          value={mine.remainder ?? ''}
                          onKeyDown={onKeyDown}
                          onChange={(e) => onType?.(index, 'remainder', e.target.value)}
                          className="w-full bg-transparent text-center text-xs text-slate-500 outline-none"
                          placeholder="나머지"
                        />
                      </span>
                    ) : (
                      <input
                        data-testid="input"
                        data-index={index}
                        data-field="value"
                        inputMode="numeric"
                        aria-label={`${row} ${puzzle.op} ${col}`}
                        value={mine.value}
                        onKeyDown={onKeyDown}
                        onChange={(e) => onType?.(index, 'value', e.target.value)}
                        className="w-full bg-transparent text-center text-lg font-bold outline-none"
                      />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
