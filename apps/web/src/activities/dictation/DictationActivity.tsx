import { useState } from 'react';
import { Button, Card } from '@dailyglow/ui';
import { MenuIcon } from '@/components/MenuIcon';
import { spawnConfetti } from '@/lib/confetti';
import { speak } from '@/lib/speak';
import type { ActivityProps } from '@/activities/types';
import type { SheetRow } from '@/activities/worksheet/generate';
import {
  isRuled,
  labelOf,
  makeDictation,
  optionsForStage,
  type DictationKind,
} from './generate';

/**
 * 받아쓰기는 평소보다 느리게 읽는다. 들으면서 손으로 써야 하기 때문이다.
 * 다만 **낱말씩 끊지는 않는다** — 끊어 읽으면 띄어쓰기를 알려주는 꼴이 된다.
 */
const DICTATION_RATE = 0.75;

/** 한 번 읽고 다시 읽기까지 쉬는 틈. 긴 문장일수록 오래 쉰다. */
function pauseFor(text: string): number {
  return Math.min(9000, 2200 + text.length * 220);
}

/**
 * 받아쓰기.
 *
 * 영숙님이 뿌리깊은 독해 교재를 보고 "받아쓰기 읽어주고 쓰게 시키더라고" 라고
 * 했다. 종이 교재에서는 부모가 읽어 주어야 하는 일을 **앱이 맡는다.**
 *
 * 화면은 세 걸음이다.
 *   ① 무엇을 받아쓸지 고른다
 *   ② 받아쓰기 종이를 인쇄하고, 번호를 눌러 들으며 쓴다
 *   ③ 다 쓰면 **그때** 답안지가 나온다
 *
 * **받아쓰는 동안 글자를 보여주지 않는다.** 보이면 받아쓰기가 아니라
 * 베껴쓰기가 된다. 그래서 답안지는 "다 썼어요" 를 누른 뒤에야 나타난다.
 */
export function DictationActivity({ lesson, onFinish }: ActivityProps) {
  const stage = Math.max(1, lesson.childLevel);
  // 맞춤법 받아쓰기는 한글 단계가 아니라 학년으로 연다 — 한글을 다 뗀 뒤의 일이다.
  const grade = gradeOf(lesson.config);
  const options = optionsForStage(stage, grade);

  const [kind, setKind] = useState<DictationKind | null>(null);
  const [rows, setRows] = useState<SheetRow[]>([]);
  /** 방금 읽어 준 번호. 어디까지 불렀는지 아이가 알 수 있게 짚어 준다. */
  const [at, setAt] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  /** 다 썼는가. 이때부터 답안지가 보인다. */
  const [done, setDone] = useState(false);
  /**
   * 무엇을 인쇄할 차례인가.
   *
   * 받아쓰기 종이와 답안지가 한 화면에 있으므로, 그냥 인쇄하면 **둘이 같이
   * 나온다.** 아이 종이에 정답이 붙어 나오면 받아쓰기가 아니게 된다.
   * 누른 단추에 따라 한 장만 남기고 나머지는 숨긴다.
   */
  const [printing, setPrinting] = useState<'sheet' | 'answer'>('sheet');

  function begin(chosen: DictationKind) {
    setKind(chosen);
    setRows(makeDictation(chosen, stage));
    setAt(null);
    setStartedAt(Date.now());
    setDone(false);
  }

  /**
   * 한 문제를 읽어 준다.
   *
   * **천천히 두 번 읽는다.** 받아쓰기는 들으면서 손으로 써야 하므로 한 번
   * 스쳐 가면 따라오지 못한다. 한 번 읽고 잠깐 쉬었다가 다시 읽어 준다.
   * 그래도 모자라면 번호를 다시 누르면 된다 — 몇 번이든 다시 들을 수 있다.
   */
  /**
   * 한 장만 골라 인쇄한다.
   *
   * 화면이 다시 그려진 뒤에 인쇄 창을 열어야 숨김이 반영된다. 그래서 상태를
   * 바꾸고 한 박자 쉰 다음 부른다.
   */
  function printOnly(what: 'sheet' | 'answer') {
    setPrinting(what);
    window.setTimeout(() => window.print(), 120);
  }

  function read(index: number) {
    const row = rows[index];
    if (!row) return;
    setAt(index);
    // 문장을 통째로 읽는다. 낱말씩 끊으면 어디서 띄울지를 알려주게 된다 —
    // 띄어쓰기를 보려고 내는 문제인데 답을 불러 주는 셈이다.
    speak(row.sound, DICTATION_RATE);
    window.setTimeout(() => speak(row.sound, DICTATION_RATE), pauseFor(row.sound));
  }

  // ── ① 무엇을 받아쓸지 고르기 ──────────────────────────
  if (kind === null) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-center text-3xl font-bold text-glow-600">받아쓰기</h1>
        <p className="text-center text-slate-500">
          종이에 인쇄하고, 들으면서 연필로 써요.
        </p>

        {options.length === 0 ? (
          <Card className="text-center text-lg text-slate-500">
            아직 받아쓰기를 할 단계가 아니에요. 글자를 조금 더 배우면 열려요.
          </Card>
        ) : (
          options.map((o) => (
            <button
              key={o.kind}
              type="button"
              data-testid="dictation-kind"
              data-kind={o.kind}
              onClick={() => begin(o.kind)}
              className="min-h-touch flex items-center gap-4 rounded-3xl bg-white p-5 text-left ring-1 ring-black/5 transition-transform active:scale-95"
            >
              <MenuIcon id="worksheet" alt="" className="h-14 w-14 shrink-0" />
              <span className="min-w-0">
                <span className="block text-2xl font-bold text-glow-700">{o.label}</span>
                <span className="block text-sm text-slate-400">{o.hint}</span>
              </span>
            </button>
          ))
        )}
      </div>
    );
  }

  // ── ② 받아쓰기 ────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold text-glow-600">{labelOf(kind)}</h1>
        <Button variant="ghost" onClick={() => setKind(null)}>
          ← 다시 고르기
        </Button>
      </div>

      <Card className="flex flex-wrap gap-2 print:hidden">
        <Button size="lg" data-testid="print-sheet" onClick={() => printOnly('sheet')}>
          🖨️ 받아쓰기 종이 인쇄
        </Button>
        <Button variant="ghost" onClick={() => begin(kind)}>
          🔄 다른 것으로
        </Button>
      </Card>

      {/* 아이가 쓸 종이. 번호와 쓸 자리만 있고 **정답은 없다.** */}
      <div className={printing === 'sheet' ? '' : 'print:hidden'}>
        <DictationSheet rows={rows} ruled={isRuled(kind)} />
      </div>

      {/* 듣는 자리. 인쇄물에는 나오지 않는다. */}
      <Card className="flex flex-col gap-4 print:hidden">
        <p className="text-center text-slate-500">
          번호를 누르면 읽어줘요. 몇 번이든 다시 들을 수 있어요.
        </p>

        {/*
          **번호마다 스피커를 단다.** 영숙님이 짚었다 — 번호만 있으면 그것이
          눌러서 듣는 것인 줄 아이가 모른다. 스피커가 보이면 누른다.

          한 줄에 다섯 칸. 문장은 수가 적어 더 큼직하게 들어간다.
        */}
        <div className="grid grid-cols-5 gap-2">
          {rows.map((row, i) => (
            <button
              key={row.text}
              type="button"
              data-testid="dictation-say"
              data-index={i}
              onClick={() => read(i)}
              aria-label={`${i + 1}번 읽어주기`}
              className={`min-h-touch flex flex-col items-center justify-center gap-0.5 rounded-2xl py-3 transition-transform active:scale-95 ${
                at === i ? 'bg-glow-300 text-slate-700' : 'bg-glow-50 text-glow-700'
              }`}
            >
              <span className="text-2xl leading-none">🔊</span>
              <span className="text-xl font-bold leading-none">{i + 1}</span>
            </button>
          ))}
        </div>

        {at !== null ? (
          <p className="text-center text-lg font-bold text-glow-600">
            {at + 1}번을 읽어주고 있어요
          </p>
        ) : null}
      </Card>

      {/* ── ③ 다 쓰면 그때 답안지 ───────────────────────── */}
      {done ? (
        <>
          <Card className="flex flex-col gap-3 print:hidden">
            <p className="font-bold text-glow-600">답안지</p>
            <p className="text-sm text-slate-500">
              채점할 때 보세요. 종이로 뽑으려면 인쇄를 누르면 돼요.
            </p>
            <Button size="lg" data-testid="print-answer" onClick={() => printOnly('answer')}>
              🖨️ 답안지 인쇄
            </Button>
          </Card>

          <div className={printing === 'answer' ? '' : 'print:hidden'}>
            <AnswerSheet rows={rows} title={labelOf(kind)} />
          </div>
        </>
      ) : (
        <Card className="flex flex-col items-center gap-3 text-center print:hidden">
          {/* 다 쓰기 전에는 답안지를 꺼내지 않는다 — 보이면 베껴쓰기가 된다. */}
          <p className="text-slate-500">종이에 다 쓰고 나면 눌러주세요.</p>
          <Button
            size="lg"
            data-testid="dictation-done"
            onClick={() => {
              setDone(true);
              spawnConfetti();
              onFinish({
                totalCount: rows.length,
                // 종이에 쓴 글씨는 앱이 채점하지 않는다. "했다" 만 남긴다.
                correctCount: rows.length,
                durationSec: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
                mode: 'paper',
                meta: { kind, stage, scored: false },
              });
            }}
          >
            다 썼어요
          </Button>
        </Card>
      )}
    </div>
  );
}

/**
 * 아이가 쓸 종이.
 *
 * **정답을 적지 않는다.** 번호와 쓸 자리만 둔다.
 *
 * 글자·낱말은 네모 칸에, 문장은 줄에 쓴다 — 쓰기 연습지와 같은 까닭이다.
 * 문장을 칸에 가두면 띄어쓰기가 사라지고 줄공책과 모양이 달라진다.
 */
function DictationSheet({ rows, ruled }: { rows: SheetRow[]; ruled: boolean }) {
  return (
    <div data-testid="dictation-sheet" className="flex flex-col gap-5 print:gap-8">
      {/* 인쇄물에만 나오는 머리글. 이름을 적을 자리를 둔다. */}
      <div className="hidden print:flex print:items-end print:justify-between">
        <span className="text-xl font-bold">받아쓰기</span>
        <span className="text-sm">이름 ____________ 날짜 ____________</span>
      </div>

      {rows.map((row, i) => (
        <div key={row.text} data-testid="dictation-row" className="flex items-start gap-3">
          <span className="w-7 shrink-0 pt-3 text-lg font-bold text-slate-400">{i + 1}</span>

          {ruled ? (
            // 문장 — 줄 위에 쓴다.
            <span className="mt-8 block flex-1 border-b-2 border-slate-300" />
          ) : (
            // 글자·낱말 — 네모 칸에 한 글자씩. 글자 수만큼 칸을 준다.
            <span className="flex flex-wrap gap-2">
              {Array.from({ length: Math.max(2, [...row.text].length) }).map((_, j) => (
                <span
                  key={j}
                  className="block h-14 w-14 rounded-lg border-2 border-slate-300 print:h-16 print:w-16"
                />
              ))}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * 답안지. 채점하는 사람이 본다.
 *
 * 아이가 **다 쓴 뒤에만** 화면에 나타난다. 받아쓰는 동안 보이면 받아쓰기가
 * 아니라 베껴쓰기가 되기 때문이다.
 */
function AnswerSheet({ rows, title }: { rows: SheetRow[]; title: string }) {
  return (
    <div data-testid="answer-sheet" className="flex flex-col gap-2">
      <div className="hidden print:flex print:items-end print:justify-between">
        <span className="text-xl font-bold">{title} — 답안지</span>
        <span className="text-sm">이름 ____________ 날짜 ____________</span>
      </div>

      <Card className="flex flex-col gap-2 print:p-0 print:shadow-none print:ring-0">
        {rows.map((row, i) => (
          <p key={row.text} data-testid="answer-row" className="text-xl text-slate-700">
            <span className="mr-3 font-bold text-slate-400">{i + 1}</span>
            {row.text}
          </p>
        ))}
      </Card>
    </div>
  );
}

/** lesson.config.grade 에서 학년 숫자를 꺼낸다. 없으면 0(미취학). */
function gradeOf(config: unknown): number {
  if (config && typeof config === 'object') {
    const grade = (config as { grade?: unknown }).grade;
    if (typeof grade === 'number') return grade;
  }
  return 0;
}
