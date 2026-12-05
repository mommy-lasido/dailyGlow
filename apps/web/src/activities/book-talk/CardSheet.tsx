import { useState } from 'react';
import { TALK_CARDS, TALK_LEVELS } from './content';
import { cardNo } from './generate';
import './book-talk.css';

/**
 * 종이 카드 — **영숙님이 뽑아 쓰던 PDF 그대로.**
 *
 * 영숙님이 이미 이 카드를 뽑아 아이들에게 주고 있었다 — 학교놀이도 하고
 * 직접 써 보기도 했다. 그래서 모양을 바꾸지 않았다:
 *
 * > "프린트 카드도 내가 올린 파일을 그대로 적용해줘, 글씨체/배경 등 모두
 * > 적용해서. 왜냐하면 이걸로 지금 아이들이 실제로 학교놀이를 하거나 써보는
 * > 걸 해봤는데 새로 적응하게 하기 싫어서 그래, 기존의 퀄리티가 나쁜 편도
 * > 아니었고."
 *
 * 색·글씨·배지·별·점선까지 PDF 와 같다. 앱 밖에 PDF 를 따로 두지 않고 여기서
 * 뽑으므로, 질문을 고치거나 더하면 종이도 저절로 따라온다.
 *
 * 끝에는 **자기 질문 카드**가 붙는다. 영숙님 PDF 에 있던 초록 빈 카드다 —
 * 질문을 만드는 일이야말로 가장 높은 단계의 생각이다.
 */
export function CardSheet({ onBack }: { onBack: () => void }) {
  /** 어느 단계를 뽑을까. 안 고르면 다 뽑는다. */
  const [only, setOnly] = useState<number | null>(null);

  const cards = TALK_CARDS.filter((c) => only === null || c.level === only);

  return (
    <div className="bt">
      <div className="bar noprint">
        <span className="f">Print cards</span>
        <span className="stars">
          <button
            type="button"
            className="chip"
            data-testid="sheet-level"
            data-level="all"
            aria-pressed={only === null}
            onClick={() => setOnly(null)}
          >
            All {TALK_CARDS.length}
          </button>
          {TALK_LEVELS.map((lv) => (
            <button
              key={lv.level}
              type="button"
              className="chip"
              data-testid="sheet-level"
              data-level={lv.level}
              aria-pressed={only === lv.level}
              onClick={() => setOnly(lv.level)}
            >
              {'★'.repeat(lv.level)}
            </button>
          ))}
        </span>
      </div>

      <div className="go noprint">
        <button type="button" className="big" data-testid="sheet-print" onClick={() => window.print()}>
          🖨️ Print
        </button>
        <button type="button" className="ghost" onClick={onBack}>
          ← Back
        </button>
      </div>

      <p className="msg noprint">
        {cards.length}장 + 자기 질문 카드 3장이 나와요. 점선대로 잘라서 쓰세요.
      </p>

      <div className="sheet" data-testid="card-sheet">
        {cards.map((c, i) => (
          // 번호는 그 단계 안의 차례다 — 화면 카드에 찍히는 번호와 같아야
          // 아이가 "아까 그 카드" 를 알아본다.
          <PaperCard key={`${c.level}-${i}`} no={cardNo(c)} level={c.level} q={c.q} />
        ))}
        {[0, 1, 2].map((i) => (
          <PaperCard key={`mine-${i}`} mine />
        ))}
      </div>
    </div>
  );
}

/** 카드 한 장. 영숙님 PDF 의 배지·번호·별까지 같다. */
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
  // 별 1~2 는 기초 카드라 해 색. 영숙님이 덱을 그렇게 갈라 두었다.
  const cls = mine ? 'pcard mine' : `pcard${(level ?? 0) <= 2 ? ' s' : ''}`;

  return (
    <div className={cls} data-testid={mine ? 'my-question-card' : 'paper-card'} data-level={level}>
      <div className="prow">
        <span className="badge">📖 {mine ? 'My Question' : 'Book Talk'}</span>
        {mine ? null : (
          <span className="no">
            No. {String(no).padStart(2, '0')}{' '}
            <em>{'★'.repeat(level ?? 0)}</em>
            <span style={{ opacity: 0.35 }}>
              {'★'.repeat(Math.max(0, 5 - (level ?? 0)))}
            </span>
          </span>
        )}
      </div>

      {mine ? (
        <>
          <p className="pq">My own question</p>
          <div className="mineLines">
            <span />
            <span />
            <span />
          </div>
        </>
      ) : (
        <p className="pq">{q}</p>
      )}
    </div>
  );
}
