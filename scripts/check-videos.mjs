/**
 * 과학 영상이 아직 살아 있는지 확인한다.
 *
 * `pnpm videos:check` 로 돌린다.
 *
 * **왜 필요한가.** 영상은 우리가 만든 것이 아니라 남의 유튜브 채널에 있다.
 * 올린 사람이 지우거나 비공개로 돌리면 우리 화면에서는 "동영상을 재생할 수
 * 없습니다" 만 뜬다. 앱 코드는 멀쩡하므로 테스트로는 절대 잡히지 않는다.
 *
 * 2026년 11월, 영숙님이 라윤이 화면에서 처음 발견했다 — "이번주 과학영상 중
 * 한글영상이 동영상을 재생할 수 없다고 나온다고." 확인해 보니 **스물다섯 편이
 * 한꺼번에 막혀 있었다.** 아이가 알려 줄 때까지 아무도 몰랐다.
 *
 * ## 무엇을 보아야 하는가 — 한 번 틀렸던 자리
 *
 * 처음에는 "영상이 아직 있는가" 를 물었다(oembed). 그것으로는 **못 잡는다.**
 * 막힌 스물다섯 편은 전부 유튜브에 멀쩡히 있었다. 올린 사람이 **"다른 사이트에
 * 퍼가기 금지"** 를 걸어 둔 것뿐이었다. 유튜브에서 직접 열면 잘 나오니 더
 * 놓치기 쉽다.
 *
 * 그래서 보는 것은 **`playableInEmbed` 하나**다. 이것이 false 면 우리 화면
 * 안에서 "동영상을 재생할 수 없습니다" 가 뜬다. 영상이 아예 없어진 때도 같이
 * 걸린다.
 *
 * ## 천천히 묻는다
 *
 * 한꺼번에 여러 개를 물으면 유튜브가 응답을 끊는다. 그때 그 침묵을 "없어졌다"
 * 로 읽으면 **멀쩡한 영상을 갈아치우게 된다.** 실제로 그럴 뻔했다. 그래서
 * 한 번에 둘씩만 묻고, 답이 없으면 쉬었다가 네 번까지 다시 묻는다. 173편에
 * 몇 분이 걸리지만 한 달에 한 번 하는 일이다.
 */

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(here, '..', 'apps', 'web', 'src', 'lib', 'science-topics.ts');

/** 한 번에 몇 편씩 물어볼까. 많이 물으면 유튜브가 응답을 끊는다. */
const AT_ONCE = 2;

/** 답이 없을 때 몇 번까지 다시 물을까. */
const RETRIES = 4;

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36';

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * 영상 하나를 들여다본다.
 *
 * **답이 없는 것과 막힌 것을 가른다.** 네 번을 물어도 답이 없으면 `unknown` 으로
 * 둔다 — 모르는 것을 "깨졌다" 라고 적으면 멀쩡한 영상을 갈아치우게 된다.
 */
async function check(video) {
  for (let attempt = 0; attempt < RETRIES; attempt += 1) {
    let page;
    try {
      page = await fetch(`https://www.youtube.com/watch?v=${video.id}`, {
        headers: { 'user-agent': UA },
      }).then((r) => r.text());
    } catch {
      await wait(4000 * (attempt + 1));
      continue;
    }

    const embed = page.match(/"playableInEmbed":(\w+)/);
    if (embed) {
      const channel = page.match(/"ownerChannelName":"(.*?)"/);
      const title = page.match(/"title":"(.*?)","lengthSeconds"/);
      const length = page.match(/"lengthSeconds":"(\d+)"/);
      return {
        ...video,
        state: embed[1] === 'true' ? 'ok' : 'blocked',
        channel: channel ? channel[1] : '',
        title: title ? title[1] : '',
        seconds: length ? Number(length[1]) : 0,
      };
    }

    // 영상이 아예 없어졌거나 비공개로 바뀐 때.
    if (/"status":"(ERROR|UNPLAYABLE)"/.test(page)) {
      return { ...video, state: 'gone' };
    }

    await wait(4000 * (attempt + 1));
  }
  return { ...video, state: 'unknown' };
}

/**
 * 소스에서 영상을 모은다.
 *
 * 정규식으로 읽는다 — 이 파일 하나를 보려고 타입스크립트를 통째로 띄울 까닭이
 * 없다. 어느 수업의 영상인지 알아야 고칠 수 있으므로 둘레의 제목도 같이 집는다.
 */
async function collect() {
  const lines = (await readFile(SOURCE, 'utf8')).split('\n');
  const found = [];
  let topic = '';
  let section = '';

  lines.forEach((line, i) => {
    const t = line.match(/^ {4}title: '([^']+)'/);
    if (t) {
      topic = t[1];
      section = '';
    }
    const h = line.match(/heading: '([^']+)'/);
    if (h) section = h[1];

    const v = line.match(/(video\w*): \{ id: '([A-Za-z0-9_-]{11})'/);
    if (!v) return;
    // 바로 위 주석에 출처를 적어 두는 것이 이 파일의 버릇이다.
    const note = (lines[i - 1] ?? '').match(/^\s*\/\/ (.+)$/);
    found.push({
      id: v[2],
      kind: v[1],
      line: i + 1,
      topic,
      section,
      note: note ? note[1] : '',
    });
  });

  return found;
}

const videos = await collect();
console.log(`과학 영상 ${videos.length}편을 확인합니다. 천천히 물어보느라 몇 분 걸려요…\n`);

const results = [];
for (let i = 0; i < videos.length; i += AT_ONCE) {
  results.push(...(await Promise.all(videos.slice(i, i + AT_ONCE).map(check))));
  process.stdout.write(`\r  ${Math.min(i + AT_ONCE, videos.length)} / ${videos.length}`);
  await wait(1200);
}
console.log('\n');

const broken = results.filter((r) => r.state === 'blocked' || r.state === 'gone');
const unsure = results.filter((r) => r.state === 'unknown');

if (broken.length === 0) {
  console.log(`✅ ${results.length - unsure.length}편 모두 아이 화면에서 잘 나옵니다.`);
} else {
  console.log(`❌ ${broken.length}편이 아이 화면에서 안 나옵니다.\n`);
  for (const b of broken) {
    const why =
      b.state === 'gone' ? '없어졌거나 비공개' : '올린 사람이 바깥 사이트 재생을 막음';
    console.log(`  ${b.topic} › ${b.section}`);
    console.log(`    ${b.id}  (${why})  science-topics.ts:${b.line}`);
    if (b.note) console.log(`    지금 것: ${b.note}`);
    console.log('');
  }

  // **바로 찾아 나설 수 있게 검색어까지 적어 준다.** 영숙님이 짚었다 —
  // "점검 후에 바로 대체영상을 찾을 수도 있어야 할 것 같은데." 점검만 하고
  // 끝나면 고치는 일이 그대로 숙제로 남는다.
  console.log('── 대체 영상 찾을 때 쓸 검색어 ──\n');
  for (const b of broken) {
    console.log(`  ${b.section} → "${b.section} ${b.topic} 초등 과학 영상"`);
  }
  console.log('');
  console.log('  고를 때 지킬 것');
  console.log('   · 교과서 출판사·공공기관·교사 채널을 먼저 본다');
  console.log('   · 오락 채널은 넣지 않는다 (산만해진다)');
  console.log('   · 2~6분이 알맞다. 1분짜리는 얕고 10분짜리는 안 본다');
  console.log('   · 넣기 전에 이 도구로 그 영상이 재생되는지 확인한다');
  console.log('');
}

if (unsure.length > 0) {
  console.log(`❓ ${unsure.length}편은 확인하지 못했습니다(유튜브가 응답하지 않음).`);
  console.log('   깨졌다는 뜻이 아닙니다. 잠시 뒤 다시 돌려 보세요.\n');
  for (const u of unsure) console.log(`   ${u.id}  ${u.topic} › ${u.section}`);
}

// 깨진 것이 있으면 0이 아닌 값으로 끝난다 — 나중에 자동으로 돌릴 때를 위해서다.
process.exit(broken.length > 0 ? 1 : 0);
