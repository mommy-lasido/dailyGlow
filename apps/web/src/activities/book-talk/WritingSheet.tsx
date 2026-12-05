import { Button, Card } from '@dailyglow/ui';
import { useProfile } from '@/stores/profile';

/**
 * 손으로 쓰는 종이 — **영숙님이 라윤이에게 주던 그 양식.**
 *
 * 영숙님이 쓰던 PDF 를 그대로 옮겼다 — "내가 라윤이한테 이 양식을 주고 여기에
 * 적으라고 했거든. 이걸 같은 양식으로 넣어 줄 수 있어?"
 *
 * 라윤이에게는 Book Talk 이 쓰기 연습이기도 하다. 화면에 치는 것과 손으로
 * 쓰는 것은 다른 일이라, 종이를 없애지 않고 **앱이 종이를 뽑아 준다.**
 *
 * ## 뽑는 길이 둘이다
 *
 * **카드를 뽑은 뒤에 인쇄하면 질문이 적혀 나온다.** 앱이 어느 카드인지 알고
 * 있으니 아이가 베껴 쓸 까닭이 없다. 이름·날짜·책 제목도 미리 적는다.
 *
 * **빈 종이로도 뽑는다.** 여러 장 미리 뽑아 두고 쓰는 쪽이 편할 때가 있고,
 * 종이 카드를 뽑아서 쓸 때는 질문이 카드에 있으므로 종이에는 비워 두는 것이
 * 맞다.
 *
 * ## 다 쓰면 사진으로
 *
 * 쓴 종이를 찍어 올리면 글자로 옮겨져 창고에 쌓이고, 일기장에서 함께 넘겨
 * 본다. 종이로 쓰는 것과 기록이 남는 것이 어긋나지 않게 하는 것이 이
 * 활동을 데일리글로우로 옮긴 까닭이다.
 */
export function WritingSheet({
  book,
  question,
  onBack,
}: {
  /** 지금 읽는 책. 비어 있으면 빈 줄로 둔다. */
  book?: string;
  /** 뽑은 카드의 물음. 없으면 아이가 카드를 보고 적는다. */
  question?: string;
  onBack: () => void;
}) {
  const name = useProfile((s) => s.profile?.display_name ?? '');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold text-glow-600">Writing sheet</h1>
        <div className="flex gap-2">
          <Button data-testid="writing-print" onClick={() => window.print()}>
            🖨️ Print
          </Button>
          <Button variant="ghost" onClick={onBack}>
            ← Back
          </Button>
        </div>
      </div>

      <p className="text-sm text-slate-400 print:hidden">
        {question
          ? '질문과 책 제목이 적힌 채로 나와요. 다 쓰면 사진으로 올리세요.'
          : '빈 종이로 나와요. 여러 장 뽑아 두고 쓰셔도 돼요.'}
      </p>

      {/* 종이. 화면에서도 같은 모양으로 미리 보인다. */}
      <Card
        data-testid="writing-sheet"
        className="flex flex-col gap-5 print:border-0 print:shadow-none print:ring-0"
      >
        <h2 className="border-b-4 border-glow-600 pb-2 text-3xl font-bold text-glow-700">
          📖 My Book Talk Writing
        </h2>

        <div className="flex flex-wrap gap-6">
          <Field label="Name" value={name} grow />
          <Field label="Date" />
        </div>
        <Field label="Book title" value={book} grow />

        {/* 물음. 앱이 알고 있으면 적어 주고, 모르면 아이가 카드를 보고 적는다. */}
        <div className="rounded-2xl border-2 border-glow-600 p-4">
          <p className="mb-2 text-xl font-bold text-glow-700">
            My question{' '}
            {question ? null : (
              <span className="text-sm font-normal text-slate-400">
                Copy the question from your card
              </span>
            )}
          </p>
          {question ? (
            <p data-testid="sheet-question" className="text-lg text-slate-700">
              {question}
            </p>
          ) : (
            <>
              <Line />
              <Line />
            </>
          )}
        </div>

        <div>
          <p className="mb-2 text-xl font-bold text-glow-700">My answer</p>
          {/* 쓸 줄. 영숙님 양식과 같은 수다. */}
          {Array.from({ length: 15 }).map((_, i) => (
            <Line key={i} />
          ))}
        </div>
      </Card>
    </div>
  );
}

/** 이름·날짜·책 제목처럼 한 줄에 적는 자리. */
function Field({
  label,
  value,
  grow,
}: {
  label: string;
  value?: string;
  grow?: boolean;
}) {
  return (
    <div className={`flex items-baseline gap-3 ${grow ? 'min-w-[14rem] flex-1' : 'w-48'}`}>
      <span className="shrink-0 font-bold text-slate-600">{label}</span>
      <span className="min-w-0 flex-1 border-b-2 border-slate-300 pb-0.5 text-slate-700">
        {value ?? ' '}
      </span>
    </div>
  );
}

/** 글씨를 쓸 빈 줄. 아이 손글씨가 들어갈 만큼 띄운다. */
function Line() {
  return <span className="block border-b-2 border-slate-200 pt-7" />;
}
