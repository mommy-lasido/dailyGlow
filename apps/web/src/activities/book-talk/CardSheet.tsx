import { useState } from 'react';
import { Button, Card } from '@dailyglow/ui';
import { TALK_CARDS, TALK_LEVELS } from './content';

/**
 * 종이 카드 — **영숙님이 쓰던 양식 그대로.**
 *
 * 영숙님이 이미 이 카드를 PDF 로 뽑아 라윤이에게 주고 있었다 — "내가 라윤이한테
 * 이 양식을 주고 여기에 적으라고 했거든. 이걸 같은 양식으로 넣어 줄 수 있어?"
 *
 * 그래서 앱 밖에 따로 PDF 를 두지 않고 **여기서 뽑는다.** 질문을 고치거나 더하면
 * 종이 쪽도 저절로 따라온다 — 두 군데를 맞춰 둘 일이 없어진다.
 *
 * ## 자기 질문 카드
 *
 * 영숙님 PDF 끝에는 빈 카드가 다섯 장 있었다. 아이가 **자기 질문을 직접 쓰는**
 * 자리다. 앱에는 없던 것인데, 질문을 만드는 일이야말로 가장 높은 단계의
 * 생각이라 그대로 가져왔다.
 *
 * ## 한 장에 여덟 칸
 *
 * A4 를 반으로, 다시 반으로 접으면 카드 크기가 된다. 2칸 × 4줄 = 여덟 장이
 * 영숙님이 쓰던 그대로다. 잘라 쓰기 좋게 점선을 둘렀다.
 */
export function CardSheet({ onBack }: { onBack: () => void }) {
  /** 어느 단계를 뽑을까. 안 고르면 다 뽑는다. */
  const [only, setOnly] = useState<number | null>(null);

  const cards = TALK_CARDS.filter((c) => only === null || c.level === only);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold text-glow-600">Print cards</h1>
        <div className="flex gap-2">
          <Button data-testid="sheet-print" onClick={() => window.print()}>
            🖨️ Print
          </Button>
          <Button variant="ghost" onClick={onBack}>
            ← Back
          </Button>
        </div>
      </div>

      <Card className="flex flex-wrap gap-2 print:hidden">
        <button
          type="button"
          data-testid="sheet-level"
          data-level="all"
          data-on={only === null ? 'yes' : undefined}
          onClick={() => setOnly(null)}
          className={`min-h-touch rounded-2xl px-4 py-2 font-bold transition-transform active:scale-95 ${
            only === null ? 'bg-glow-300 text-slate-700' : 'bg-glow-50 text-glow-700'
          }`}
        >
          All {TALK_CARDS.length}
        </button>
        {TALK_LEVELS.map((lv) => (
          <button
            key={lv.level}
            type="button"
            data-testid="sheet-level"
            data-level={lv.level}
            data-on={only === lv.level ? 'yes' : undefined}
            onClick={() => setOnly(lv.level)}
            className={`min-h-touch rounded-2xl px-4 py-2 font-bold transition-transform active:scale-95 ${
              only === lv.level ? 'bg-glow-300 text-slate-700' : 'bg-glow-50 text-glow-700'
            }`}
          >
            ★{lv.level}
          </button>
        ))}
      </Card>

      <p className="text-sm text-slate-400 print:hidden">
        {cards.length}장 + 자기 질문 카드 3장이 나와요. 잘라서 쓰세요.
      </p>

      {/* 카드판. 화면에서도 종이에서도 같은 모양이다. */}
      <div
        data-testid="card-sheet"
        className="grid grid-cols-2 gap-2 print:gap-0 print:text-[11pt]"
      >
        {cards.map((c, i) => (
          <PaperCard key={`${c.level}-${i}`} no={i + 1} level={c.level} q={c.q} />
        ))}
        {/* 자기 질문 카드. 영숙님 PDF 에 있던 것이다. */}
        {[0, 1, 2].map((i) => (
          <PaperCard key={`mine-${i}`} mine />
        ))}
      </div>
    </div>
  );
}

/** 카드 한 장. 자를 수 있게 점선을 두른다. */
function PaperCard({
  no,
  level,
  q,
  mine,
}: {
  no?: number;
  level?: number;
  q?: string;
  /** 아이가 질문을 직접 쓰는 빈 카드 */
  mine?: boolean;
}) {
  return (
    <div
      data-testid={mine ? 'my-question-card' : 'paper-card'}
      data-level={level}
      className={`flex aspect-[4/3] break-inside-avoid flex-col gap-2 rounded-2xl border-2 p-3 ${
        mine ? 'border-emerald-300 bg-emerald-50/40' : 'border-glow-300 bg-glow-50/40'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`rounded-full px-2 py-0.5 text-[0.7em] font-bold text-white ${
            mine ? 'bg-emerald-600' : 'bg-glow-600'
          }`}
        >
          📖 {mine ? 'My Question' : 'Book Talk'}
        </span>
        {mine ? null : (
          <span className="text-[0.7em] font-bold text-slate-500">
            No. {String(no).padStart(2, '0')}{' '}
            <span className="text-glow-500">
              {'★'.repeat(level ?? 0)}
              {'☆'.repeat(Math.max(0, 5 - (level ?? 0)))}
            </span>
          </span>
        )}
      </div>

      {mine ? (
        <div className="flex flex-1 flex-col justify-center gap-3">
          <p className="text-center font-bold text-emerald-800">My own question</p>
          {/* 쓸 줄. 영숙님 양식에 세 줄이 있었다. */}
          {[0, 1, 2].map((i) => (
            <span key={i} className="block border-b border-emerald-300" />
          ))}
        </div>
      ) : (
        <p className="flex flex-1 items-center justify-center text-center font-bold leading-snug text-slate-700">
          {q}
        </p>
      )}
    </div>
  );
}
