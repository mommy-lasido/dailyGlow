/**
 * 공책에 쓴 글을 사진으로 올려 글자로 받아 오기.
 *
 * 라윤이는 답을 화면에 치는 대신 **공책에 쓴다** — 쓰기 연습을 겸하기
 * 때문이다. 쓴 것을 사진으로 찍으면 이 길을 거쳐 글자가 되어 돌아오고, 그
 * 글자가 창고에 쌓인다.
 *
 * **고쳐 오지 않는다.** 서버 쪽(`functions/api/read-writing.ts`)이 "틀린 철자도
 * 틀린 채로" 를 못 박아 두었다. 영숙님이 정한 것이다 — "그냥 스펠링은 나중에
 * 자기가 알게 되겠지. 그냥 저것만 잘 모아놔 주자."
 *
 * 돌아온 글은 **라윤이가 보고 고칠 수 있다.** AI 가 글씨를 잘못 읽었을 수
 * 있는데, 그대로 저장하면 쓰지 않은 글이 자기 글로 남는다.
 */

import { fileToBase64 } from '@/lib/photo';

const ENDPOINT = '/api/read-writing';

/** 사진 읽기를 쓸 수 있는가. 열쇠가 없으면 앱이 사진 단추를 아예 감춘다. */
export async function photoReadingAvailable(): Promise<boolean> {
  try {
    const res = await fetch(ENDPOINT);
    if (!res.ok) return false;
    const body = (await res.json()) as { available?: boolean };
    return body.available === true;
  } catch {
    // 인터넷이 끊겼거나 아직 올라가지 않았다. 단추를 감추면 될 뿐이다.
    return false;
  }
}

/** 사진 한 장을 글자로. 실패하면 사람이 읽을 말로 던진다. */
export async function readWriting(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('사진 파일이 아니에요.');
  }
  const imageBase64 = await fileToBase64(file);

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ imageBase64, mediaType: file.type }),
  });

  const body = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok) throw new Error(body.error ?? '사진을 읽지 못했어요.');
  return body.text ?? '';
}
