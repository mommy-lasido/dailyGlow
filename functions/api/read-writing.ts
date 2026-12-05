/**
 * 공책에 쓴 영어 글을 사진에서 읽어 글자로 옮겨 준다. (Cloudflare Pages Function)
 *
 * 라윤이가 Book Talk 질문에 공책으로 답하고 사진을 찍으면, 이 함수가 **적혀
 * 있는 그대로** 옮겨 적는다. 영숙님이 바란 것은 그것 하나다 — "사진으로 올린
 * 걸 텍스트로 바꿔 주는 건 할 수 있지? 그냥 저것만 잘 모아놔 주자."
 *
 * ## 고치지 않는다
 *
 * **이 함수가 지켜야 할 가장 중요한 일이다.** 영숙님이 첨삭을 넣지 않기로
 * 정했다 — "어떤 식으로든 생각을 방해하고, 자꾸 틀렸다고 한다고 안 적고
 * 싶어하면 그것도 안 좋은 것 같아. 그냥 스펠링은 나중에 자기가 알게 되겠지."
 *
 * 그런데 **옮겨 적는 일만 시켜도 AI 는 가만두지 않는다.** 철자를 바로잡고
 * 대문자를 세우고 문장을 다듬어 놓는다. 그러면 첨삭을 안 하기로 한 뜻이
 * 사라지고, 라윤이는 자기가 쓴 글이 아닌 것을 자기 글로 저장하게 된다.
 *
 * 그래서 아래 지시가 "틀린 철자도 틀린 채로 옮겨라" 에 매달려 있다. 이 부분을
 * 느슨하게 고치면 안 된다.
 *
 * ## 판단은 하지 않는다
 *
 * 잘 썼는지, 질문에 맞는 답인지 묻지 않는다. 사진에서 글자를 꺼내 오는 일
 * 하나만 한다. `read-sheet.ts` 와 같은 규칙이다 — **읽는 일은 AI 가, 나머지는
 * 앱이.** 여기서는 나머지가 아예 없다.
 *
 * 열쇠(ANTHROPIC_API_KEY)는 Cloudflare 화면에서 넣는다. 저장소에는 두지
 * 않는다 — 쓸 때마다 돈이 나가는 열쇠다. 열쇠가 없으면 `available: false` 만
 * 돌려주고 앱이 사진 단추를 감춘다.
 */

interface Ctx {
  request: Request;
  env: Env;
}

interface Env {
  ANTHROPIC_API_KEY?: string;
}

/** 사진 한 장의 크기 한도(대략 6MB). read-sheet 와 같게 둔다. */
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

/**
 * 손글씨를 읽는 일이라 값싼 모델로는 모자란다. 100칸 계산의 숫자와 달리
 * 아이가 흘려 쓴 영어 문장을 알아봐야 한다.
 */
const MODEL = 'claude-sonnet-5';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface ReadRequest {
  /** 사진. data: 접두어를 뺀 base64 */
  imageBase64: string;
  mediaType: string;
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** 열쇠가 있는지만 알려 준다. 앱은 이것으로 사진 단추를 보일지 정한다. */
export const onRequestGet = ({ env }: Ctx): Response =>
  json(200, { available: Boolean(env.ANTHROPIC_API_KEY) });

export const onRequestPost = async ({ request, env }: Ctx): Promise<Response> => {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) return json(503, { error: '사진 읽기는 아직 켜지지 않았어요.' });

  let body: ReadRequest;
  try {
    body = (await request.json()) as ReadRequest;
  } catch {
    return json(400, { error: '사진을 받지 못했어요.' });
  }

  const { imageBase64, mediaType } = body;
  if (!imageBase64 || !ALLOWED_TYPES.includes(mediaType)) {
    return json(400, { error: '읽을 수 있는 사진이 아니에요.' });
  }
  // base64 는 원본보다 4/3 쯤 길다. 되돌린 크기로 견준다.
  if ((imageBase64.length * 3) / 4 > MAX_IMAGE_BYTES) {
    return json(413, { error: '사진이 너무 커요. 다시 찍어볼까요?' });
  }

  const prompt = [
    '사진은 아이가 공책에 **영어로 쓴 글**입니다.',
    '적혀 있는 그대로 글자로 옮겨 적어 주세요.',
    '',
    '**가장 중요한 규칙 — 아무것도 고치지 마세요.**',
    '- 철자가 틀렸어도 **틀린 그대로** 옮기세요. (becuase 를 because 로 고치지 마세요.)',
    '- 대문자·소문자를 쓴 그대로 두세요. 문장 첫 글자가 소문자여도 그대로 두세요.',
    '- 마침표가 없으면 없는 채로 두세요. 넣지 마세요.',
    '- 문법이 어색해도 다듬지 마세요. 낱말을 바꾸거나 더하거나 빼지 마세요.',
    '',
    '이 글은 고쳐 주려고 읽는 것이 아니라 **아이가 쓴 그대로 보관하려고** 읽습니다.',
    '고쳐서 옮기면 아이가 쓰지 않은 글이 아이 글로 남습니다.',
    '',
    '그 밖에:',
    '- 줄을 바꾼 자리는 줄바꿈으로 옮기세요.',
    '- 지우고 다시 쓴 흔적이 있으면 마지막에 쓴 것을 읽으세요.',
    '- 알아볼 수 없는 낱말은 ? 로 두세요. 짐작해서 채우지 마세요.',
    '- 글이 없으면 빈 문자열로 두세요.',
    '',
    'JSON 만 보내 주세요. 다른 말은 붙이지 마세요.',
    '{ "text": "읽은 글 그대로" }',
  ].join('\n');

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1500,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: mediaType, data: imageBase64 },
              },
              { type: 'text', text: prompt },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      // 무엇이 잘못됐는지는 기록에만 남기고, 화면에는 쉬운 말로 알린다.
      console.error('[read-writing] anthropic', res.status, await res.text());
      return json(502, { error: '사진을 읽는 데 실패했어요. 잠시 뒤에 다시 해볼까요?' });
    }

    const payload = (await res.json()) as { content?: { type: string; text?: string }[] };
    const out = (payload.content ?? [])
      .map((b) => (b.type === 'text' ? (b.text ?? '') : ''))
      .join('')
      .trim();

    // 모델이 앞뒤에 말을 붙였을 수 있으니 가장 바깥 중괄호만 떼어 읽는다.
    const start = out.indexOf('{');
    const end = out.lastIndexOf('}');
    if (start < 0 || end < 0) return json(502, { error: '글씨를 알아보지 못했어요.' });

    const parsed = JSON.parse(out.slice(start, end + 1)) as { text?: unknown };
    if (typeof parsed.text !== 'string') {
      return json(502, { error: '글씨를 알아보지 못했어요. 다시 찍어볼까요?' });
    }

    return json(200, { text: parsed.text.trim() });
  } catch (e) {
    console.error('[read-writing]', e);
    return json(502, { error: '사진을 읽는 데 실패했어요.' });
  }
};
