-- 영어 이름.
--
-- 영숙님이 정했다 — "아니면 프로필에 영문명도 넣을까? **영어 활동에서는 그
-- 이름으로 불리게.**"
--
--   라윤 July · 시윤 May · 도윤 Austin
--
-- 영어 활동(Book Talk·Spell It·Listen and find)은 화면이 온통 영어다. 거기에
-- 한글 이름만 섞여 있으면 눈에 걸리고, 종이로 뽑아 책으로 묶었을 때도 겉돈다.
-- 라윤이는 국제학교에서 이 이름으로 불리므로 아이에게도 자기 이름이다.
--
-- 처음에는 앱 코드에 이름 셋을 적어 두었는데, 영숙님이 프로필로 옮기자고 했다.
-- 그 편이 맞다 — 이름은 아이에 딸린 것이지 활동에 딸린 것이 아니고, 설정
-- 화면에서 고칠 수 있어야 한다.
--
-- nullable 이다. 비어 있으면 화면이 부르던 이름(given_name·display_name)으로
-- 되돌아간다 — 영어 이름이 없는 아이도 영어 활동을 할 수 있어야 한다.
alter table public.profiles
  add column english_name text;

comment on column public.profiles.english_name is
  '영어 활동에서 부를 이름. 비어 있으면 given_name/display_name 으로 대신한다.';
