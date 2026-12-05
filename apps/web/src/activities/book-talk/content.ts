/**
 * Book Talk — 읽은 책을 두고 영어로 묻고 답하는 카드.
 *
 * 영숙님이 직접 만들어 넷리파이에 올려 두었던 앱을 옮겼다 — "오늘 만들었어.
 * 데일리글로우로 옮겨 두면 더 좋을 것 같아."
 *
 * **옮기는 까닭은 기록이다.** 넷리파이 쪽은 기록이 그 아이패드 안에만 남아
 * 기기를 바꾸면 사라지고 엄마 폰에서도 안 보인다. 영숙님이 짚었다 — "지금
 * 넷리파이로는 기록이 아마 라윤이 아이패드에만 남을 거라서."
 *
 * ## 덱이 아니라 사다리다
 *
 * 원래 앱은 질문을 두 덱으로 나누어 두었다 — 라윤이는 July, 시윤이는 May.
 * 영숙님이 바로잡았다:
 *
 * > "사실 이게 지금은 라윤 시윤이의 난이도를 나눠 둔 거지만, 언젠가 시윤이
 * > 단계가 오르면 지금 라윤이 난이도의 질문으로 넘어가야 하고 도윤이는
 * > 처음부터 시작해야 하고 그런 거거든. 그래서 라시도윤이에게 모두 같은
 * > 포맷을 주고 문제의 난이도를 선택해서 고르게 하는 것도 좋을 것 같아."
 *
 * 맞는 말이다. **덱은 지금 이 순간의 아이 이름일 뿐이고, 사다리는 남는다.**
 * 아이 이름을 코드에 박아 두면 아이가 자랄 때마다 코드를 고쳐야 한다.
 *
 * 그래서 **레벨 1~5 하나**로 둔다. 셋이 같은 화면을 쓰고 어려움만 고른다.
 * 시윤이가 2에서 3으로 올라가는 것이 곧 "지금 라윤이 질문" 으로 넘어가는
 * 일이고, 도윤이는 1에서 시작한다. 아무것도 새로 만들 것이 없다.
 *
 * **단계는 다 펼쳐 둔다.** 영숙님이 다른 활동에서도 정한 규칙이다 — "단계는
 * 그냥 다 보이게 해 주고 알아서 골라서 하게."
 *
 * ## 자료는 그대로 옮긴다
 *
 * 영숙님이 고른 질문 51장을 한 글자도 바꾸지 않았다. 쓰면서 다듬은 것들이라
 * 내가 손볼 자리가 아니다. 두 덱에서 레벨만 뽑아 한 줄로 합쳤다.
 */

export interface TalkCard {
  /** 1(되짚기) ~ 5(따져 보기) */
  level: number;
  /** 아이에게 보일 물음. 영어 그대로다. */
  q: string;
}

/**
 * 레벨 하나의 이름과 설명. **아이 화면이라 영어로 적는다.**
 *
 * ## 설명은 지금 화면에 안 보인다
 *
 * 한동안 칩 아래 한 줄로 띄웠는데 영숙님이 걷어냈다 — **"레벨에 대한 설명
 * 지우고 내용만 기억해놔줘, 그걸 띄우는 방식은 내가 좋은 예를 찾아서
 * 보여줄게."**
 *
 * 그래서 **글은 여기 그대로 두고 화면에서만 뺐다.** 영숙님이 좋은 방식을
 * 가져오면 이 자료를 그대로 쓰면 된다 — 다시 쓸 일이 없다.
 */
export interface TalkLevel {
  level: number;
  name: string;
  about: string;
}

/**
 * 다섯 단계.
 *
 * 미국 읽기 수업의 질문 층을 따른다 — 되짚기(retell) → 짐작(infer) →
 * 따져 보기(analyze). 레벨이 오를수록 **책에 그대로 적혀 있지 않은 것**을
 * 묻는다. 1·2는 읽었으면 답할 수 있고, 4·5는 생각해서 만들어야 한다.
 */
export const TALK_LEVELS: TalkLevel[] = [
  { level: 1, name: 'Retell', about: 'Who, where, what happened' },
  { level: 2, name: 'Tell me more', about: 'Feelings and favorite parts' },
  { level: 3, name: 'Think about it', about: 'Problems, lessons, your opinion' },
  { level: 4, name: 'Dig deeper', about: 'Why characters do what they do' },
  { level: 5, name: 'Read between the lines', about: 'Theme, clues, what the author means' },
];

/** 질문 카드 51장. 차례는 영숙님이 적어 둔 그대로다 — 섞는 일은 화면이 한다. */
export const TALK_CARDS: TalkCard[] = [
  // ── 레벨 1 · Retell ──
  { level: 1, q: 'Who is in the story (characters)?' },
  { level: 1, q: 'Where does the story happen (setting)?' },
  { level: 1, q: 'What did the character do?' },
  { level: 1, q: 'What happened first?' },
  { level: 1, q: 'What happened at the end?' },
  { level: 1, q: 'What is the title of the book?' },
  { level: 1, q: 'What animal do you see in the story?' },
  { level: 1, q: 'What is the character\'s name?' },
  { level: 1, q: 'What did the character eat?' },
  { level: 1, q: 'Where did the character go?' },
  { level: 1, q: 'What did the character find?' },
  { level: 1, q: 'Who helped the character?' },

  // ── 레벨 2 · Tell me more ──
  { level: 2, q: 'What happened in the story?' },
  { level: 2, q: 'How did the character feel?' },
  { level: 2, q: 'What was your favorite part of the story?' },
  { level: 2, q: 'Did you like the story? Why?' },
  { level: 2, q: 'What is the story about?' },
  { level: 2, q: 'Was the character happy or sad? Why?' },
  { level: 2, q: 'What did you like about the story?' },
  { level: 2, q: 'Would you like to be in this story?' },
  { level: 2, q: 'Do you like the main character? Why?' },

  // ── 레벨 3 · Think about it ──
  { level: 3, q: 'What did you learn from the story?' },
  { level: 3, q: 'What was the biggest problem the character faced, and how did he or she solve it?' },
  { level: 3, q: 'Which part of the story was the most meaningful to you? Why?' },
  { level: 3, q: 'Would you recommend this book to a friend? Why or why not?' },
  { level: 3, q: 'What did the character learn throughout the story?' },
  { level: 3, q: 'Which character did you relate to the most? Why?' },
  { level: 3, q: 'What was the biggest challenge the character faced?' },
  { level: 3, q: 'What is one important message you will remember from this story?' },
  { level: 3, q: 'Have you ever experienced something similar to what happened in the story?' },

  // ── 레벨 4 · Dig deeper ──
  { level: 4, q: 'How did the main character change from the beginning to the end of the story?' },
  { level: 4, q: 'Why do you think the character made that decision? Would you have done the same?' },
  { level: 4, q: 'What do you think would have happened if the character had made a different choice?' },
  { level: 4, q: 'What lesson do you think the author wants readers to learn?' },
  { level: 4, q: 'If you could change the ending of the story, how would you change it?' },
  { level: 4, q: 'What can you learn from the main character\'s mistakes or experiences?' },
  { level: 4, q: 'What do you think motivated the character to make that decision?' },
  { level: 4, q: 'What would you have done differently if you were the main character?' },
  { level: 4, q: 'Do you think the character made the right decision? Why or why not?' },
  { level: 4, q: 'Was there another way the character could have solved the problem?' },
  { level: 4, q: 'Which event was the most important in solving the problem?' },
  { level: 4, q: 'What message does this story teach us about friendship, courage, or kindness?' },
  { level: 4, q: 'Why do you think the author chose this title?' },
  { level: 4, q: 'If you could change one event in the story, what would it be?' },

  // ── 레벨 5 · Read between the lines ──
  { level: 5, q: 'What do you think is the theme of the story? What details support your answer?' },
  { level: 5, q: 'What do you think will happen next? What clues from the story support your prediction?' },
  { level: 5, q: 'How do you think the character felt even though the author didn\'t directly tell us?' },
  { level: 5, q: 'What can you infer about the character from his or her actions?' },
  { level: 5, q: 'Why do you think the author included this particular event?' },
  { level: 5, q: 'What do you think the author wants readers to understand?' },
  { level: 5, q: 'Do you agree with the main character\'s choices? Explain your thinking using evidence from the story.' },

];

/**
 * 말문 틔우기 — **답을 알려 주지 않고 시작만 거들어 준다.**
 *
 * 영어로 답하라고 하면 아이가 첫 마디에서 막힌다. 틀을 보여 주면 거기에 얹어서
 * 말이 나온다. 뒤는 아이가 채운다.
 *
 * 레벨에 맞춰 틀도 달라진다. 1·2는 문장 하나를 세우는 틀이고, 3 위로는 **까닭을
 * 붙이는** 틀이다 — 그 레벨의 질문이 "왜 그렇게 생각해?" 를 묻기 때문이다.
 */
export const STARTERS: Record<number, string[]> = {
  1: [
    'The story is about ___.',
    'The character went to ___.',
    'First, ___.',
    'The character felt ___.',
  ],
  2: [
    'My favorite part is ___.',
    'The character felt ___ because ___.',
    'I learned ___.',
    'First ___, then ___.',
  ],
  3: [
    'I think ___ because ___.',
    'My favorite part is ___ because ___.',
    'I would tell my friend ___.',
    'This story taught me ___.',
  ],
  4: [
    'I think ___ because ___.',
    'At first, the character ___, but later ___.',
    'If I were the character, I would ___.',
    'The character did that because ___.',
  ],
  5: [
    'I think ___ because ___.',
    'One detail from the story that supports my idea is ___.',
    'I agree/disagree with ___ because ___.',
    'The author probably wants us to ___.',
  ],
};

/**
 * 읽어 주는 빠르기.
 *
 * 낮은 레벨일수록 느리게 읽는다. 영숙님이 시윤이 덱에 0.85 를 두었던 값을
 * 레벨로 옮겼다 — 영어를 듣는 귀가 아직 익지 않은 아이에게는 또박또박이
 * 먼저다. 레벨이 오르면 보통 빠르기로 듣는다.
 */
export function readRate(level: number): number {
  return level <= 2 ? 0.85 : 1;
}
