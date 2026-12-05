/**
 * 글을 못 읽는 아이를 위해 화면의 말을 소리로 읽어준다.
 *
 * 브라우저에 이미 들어 있는 음성 합성 기능만 쓴다 — 바깥 서비스를 부르지 않으므로
 * 인터넷이 끊겨도 동작하고, 비용도 들지 않는다.
 *
 * **다만 목소리는 골라 쓴다.** 기기에는 보통 여러 목소리가 깔려 있고, 아무것도
 * 고르지 않으면 그중 가장 오래된 것이 나온다. 그래서 소리가 기계 같았다.
 * 요즘 기기에는 훨씬 자연스러운 목소리(Google·Microsoft 것)가 함께 들어 있으므로
 * 있으면 그것을 쓴다.
 */

/** 이 브라우저가 소리 내어 읽어줄 수 있는지 */
export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * 한국어 목소리 중 가장 자연스러운 것을 고른다.
 *
 * 앞에 적힌 것일수록 먼저 고른다. Google 목소리가 가장 사람에 가깝고, 그다음이
 * 요즘 윈도의 Natural 목소리다. 이름으로 고르는 것이 투박해 보이지만, 브라우저가
 * "이 목소리가 얼마나 자연스러운가" 를 알려주지 않으므로 다른 방법이 없다.
 *
 * **아이패드에서는 Google 목소리가 없다.** 애플 기기의 웹은 애플 목소리만 쓸 수
 * 있어서, 맥에서 듣던 것과 아이패드에서 듣는 것이 다르다. 애플의 한국어 목소리
 * (유나)는 기본으로 깔린 것이 가장 가벼운 판이라 기계 같다. 기기에서 **고급·프리미엄
 * 판을 내려받으면** 목록에 따로 나타나므로, 있으면 그것을 먼저 고른다.
 * (아이패드: 설정 → 손쉬운 사용 → 콘텐츠 말하기 → 음성 → 한국어)
 */
const VOICE_RANK = [
  /google/i,
  /premium|enhanced|고급|프리미엄/i,
  /natural/i,
  /neural/i,
  /yuna|sunhi|injoon|heami|유나/i,
];

export function pickKoreanVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const korean = voices.filter((v) => v.lang.toLowerCase().startsWith('ko'));
  if (korean.length === 0) return null;

  for (const rank of VOICE_RANK) {
    const found = korean.find((v) => rank.test(v.name));
    if (found) return found;
  }
  return korean[0]!;
}

/**
 * 고른 목소리를 기억해 둔다.
 *
 * 목소리 목록은 브라우저가 뒤늦게 채워 넣는 일이 많아, 처음 한 번은 비어 있을 수
 * 있다. 그때는 목록이 채워졌다는 알림(`voiceschanged`)을 받아 다시 고른다.
 */
let cached: SpeechSynthesisVoice | null = null;
let bound = false;

function voiceFor(): SpeechSynthesisVoice | null {
  if (cached) return cached;
  cached = pickKoreanVoice(window.speechSynthesis.getVoices());
  if (!bound && 'onvoiceschanged' in window.speechSynthesis) {
    bound = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cached = pickKoreanVoice(window.speechSynthesis.getVoices());
    });
  }
  return cached;
}

/**
 * 한국어를 읽어준다.
 *
 * `rate` 로 속도를 조절한다. 받아쓰기처럼 **들으면서 손으로 써야 하는** 자리는
 * 더 느리게 읽어야 아이가 따라온다.
 */
export function speak(text: string, rate = 0.9): void {
  if (!canSpeak()) return;
  try {
    // 앞서 읽던 것이 남아 겹치지 않게 끊는다.
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    const voice = voiceFor();
    if (voice) utterance.voice = voice;
    // 유아가 따라올 수 있게 조금 느리게. 부르는 쪽에서 더 늦출 수 있다.
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
  } catch {
    // 읽어주기는 보조 수단이다. 안 되더라도 문제 풀이를 막지 않는다.
  }
}

/**
 * 영어 목소리 중 가장 자연스러운 것을 고른다.
 *
 * 파닉스는 **소리가 곧 문제**라, 기계 같은 목소리로는 아이가 무슨 소리인지
 * 갈라낼 수 없다. 한국어와 같은 기준으로 고르되, 애플 기기에 기본으로 깔린
 * 영어 목소리(Samantha) 를 마지막 차례에 둔다.
 */
const EN_VOICE_RANK = [
  /google/i,
  /premium|enhanced/i,
  /natural/i,
  /neural/i,
  /samantha|ava|allison|karen/i,
];

export function pickEnglishVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (english.length === 0) return null;

  // 미국 영어를 먼저 본다. 영숙님이 영어는 미국 것으로 맞추기로 했다.
  const us = english.filter((v) => v.lang.toLowerCase().replace('_', '-') === 'en-us');
  const pool = us.length > 0 ? us : english;

  for (const rank of EN_VOICE_RANK) {
    const found = pool.find((r) => rank.test(r.name));
    if (found) return found;
  }
  return pool[0]!;
}

let cachedEn: SpeechSynthesisVoice | null = null;
let boundEn = false;

function englishVoice(): SpeechSynthesisVoice | null {
  if (cachedEn) return cachedEn;
  cachedEn = pickEnglishVoice(window.speechSynthesis.getVoices());
  if (!boundEn && 'onvoiceschanged' in window.speechSynthesis) {
    boundEn = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cachedEn = pickEnglishVoice(window.speechSynthesis.getVoices());
    });
  }
  return cachedEn;
}

/**
 * 영어를 읽어준다. 파닉스에서는 이 소리가 곧 문제다.
 *
 * **빠르기를 받는다.** 파닉스는 낱말 하나를 또렷이 듣는 일이라 느리게(0.8)
 * 읽지만, Book Talk 은 문장을 통째로 듣는 일이라 단계에 따라 달리 읽는다 —
 * 낮은 단계는 또박또박, 높은 단계는 보통 빠르기로.
 */
export function speakEnglish(text: string, rate = 0.8): void {
  if (!canSpeak()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    const voice = englishVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
  } catch {
    // 소리가 안 나더라도 화면은 그대로 굴러간다.
  }
}
