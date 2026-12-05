import './book-talk.css';

/**
 * 손으로 쓰는 종이 — **영숙님이 라윤이에게 주던 그 양식 그대로.**
 *
 * 영숙님이 PDF 를 보내 주며 말했다 — "writing sheet 도 마찬가지로 내가 올린
 * 그대로를 쓰면 좋겠어. 양식과 글씨체 글씨색 등 모든 것을 똑같이 엎어줘.
 * **이름도 스스로 적을 수 있도록 지워줘.**"
 *
 * 그래서 이름은 앱이 채우지 않는다. 라윤이가 자기 손으로 쓴다 — 자기 이름을
 * 쓰는 것부터가 그 종이를 자기 것으로 만드는 일이다.
 *
 * ## 질문은 뽑은 카드가 있으면 적어 준다
 *
 * 카드를 뽑은 뒤에 인쇄하면 그 물음이 적혀 나온다. 앱이 어느 카드인지 알고
 * 있으니 베껴 쓸 까닭이 없다. 빈 종이로도 뽑는다 — 종이 카드를 쓸 때는 물음이
 * 카드에 있으므로 비워 두는 것이 맞다.
 *
 * 다 쓰면 사진으로 올린다. 글자로 옮겨져 창고에 쌓이고 일기장에서 함께 넘겨
 * 본다. 종이로 쓰는 것과 기록이 남는 것이 어긋나지 않게 하는 것이 이 활동을
 * 데일리글로우로 옮긴 까닭이다.
 */
export function WritingSheet({
  book,
  question,
  answer,
  name,
  date,
  bare,
  onBack,
}: {
  /** 지금 읽는 책. 비어 있으면 빈 줄로 둔다. */
  book?: string;
  /** 뽑은 카드의 물음. 없으면 아이가 카드를 보고 적는다. */
  question?: string;
  /** 이미 쓴 답. 있으면 줄 대신 글이 적혀 나온다. */
  answer?: string;
  name?: string;
  date?: string;
  /** 종이 한 장만 그린다 — 일기장이 여러 장을 이어 붙일 때 쓴다. */
  bare?: boolean;
  onBack?: () => void;
}) {
  const sheet = (
    <div className="wsheet" data-testid="writing-sheet">
      <h2>📖 My Book Talk Writing</h2>

      {/* 이름은 비워 둔다 — 영숙님이 "스스로 적을 수 있도록 지워줘" 라고 했다.
          다만 답이 적혀 나오는 종이에는 누구 것인지 적어야 한다. */}
      <div className="wrow">
        <span className="wfield">
          <b>Name</b>
          <span>{name ?? ''}</span>
        </span>
        <span className="wfield" style={{ flex: '0 1 260px' }}>
          <b>Date</b>
          <span>{date ?? ''}</span>
        </span>
      </div>
      <div className="wrow">
        <span className="wfield title">
          <b>Book title</b>
          <span data-testid="sheet-book">{book ?? ''}</span>
        </span>
      </div>

      <div className="wq">
        <div className="wqh">
          <b>My question</b>
          {question ? null : <small>Copy the question from your card</small>}
        </div>
        {question ? (
          <p className="qtext" data-testid="sheet-question">
            {question}
          </p>
        ) : (
          <>
            <span className="wline" />
            <span className="wline" />
          </>
        )}
      </div>

      <div className="wa">
        <b>My answer</b>
        {answer ? (
          // 이미 쓴 답. 줄은 긋지 않는다 — 글이 있으므로 거추장스럽다.
          <p className="wfilled" data-testid="sheet-answer">
            {answer}
          </p>
        ) : (
          // 쓸 줄. 영숙님 양식과 같은 수다.
          Array.from({ length: 12 }).map((_, i) => <span key={i} className="wline" />)
        )}
      </div>
    </div>
  );

  if (bare) return sheet;

  return (
    <div className="bt">
      <div className="go noprint">
        <button
          type="button"
          className="big"
          data-testid="writing-print"
          onClick={() => window.print()}
        >
          🖨️ Print
        </button>
        <button type="button" className="ghost" onClick={onBack}>
          ← Back
        </button>
      </div>

      <p className="msg noprint">
        {question
          ? '질문과 책 제목이 적힌 채로 나와요. 이름과 날짜는 손으로 쓰면 돼요.'
          : '빈 종이로 나와요. 여러 장 뽑아 두고 쓰셔도 돼요.'}
      </p>

      {sheet}
    </div>
  );
}
