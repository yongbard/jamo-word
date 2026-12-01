-- 다섯 낱자: 닉네임·오늘의 단어 판·연습 판·댓글.
-- 게임 표는 아래 함수로만 바뀐다(직접 쓰기 정책 없음). 읽기는 행 단위 권한(RLS)이 막는다.
-- 규칙: 오늘의 단어를 끝낸 사람만 그날 남의 판·댓글을 본다.

-- 시계. 시험에서는 app.now 로 정한다(클라이언트는 이 값을 바꿀 수 없다).
create function app_now() returns timestamptz language sql stable as $$
  select coalesce(nullif(current_setting('app.now', true), '')::timestamptz, now())
$$;

-- KST 오늘 번호. 2026-12-01 = 1번 (src/core/daily.ts dayNumber 와 같은 식)
create function server_day() returns int language sql stable as $$
  select (floor((extract(epoch from app_now()) + 32400) / 86400)
        - floor(extract(epoch from timestamptz '2026-12-01 00:00:00+00') / 86400))::int + 1
$$;

create table answers (idx int primary key, jamo text not null, word text not null);
create table dict_words (jamo text primary key);

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique,
  created_at timestamptz not null default now()
);

create table daily_games (
  user_id uuid not null references profiles (id) on delete cascade,
  day int not null,
  guesses text[] not null default '{}',
  solved boolean not null default false,
  finished boolean not null default false,
  untimed boolean not null default false,
  started_at timestamptz,
  finished_at timestamptz,
  primary key (user_id, day)
);

create table practice_games (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  answer_idx int not null,
  guesses text[] not null default '{}',
  status text not null default 'playing' check (status in ('playing', 'won', 'lost')),
  started_at timestamptz not null,
  finished_at timestamptz
);
create index practice_games_started on practice_games (started_at);

create table comments (
  id bigint generated always as identity primary key,
  day int not null,
  board_user uuid not null references profiles (id) on delete cascade,
  author uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index comments_day on comments (day);

-- ---------- 도우미 ----------

create function me() returns uuid language plpgsql stable as $$
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  return auth.uid();
end $$;

create function require_profile() returns uuid language plpgsql stable security definer set search_path = public as $$
declare uid uuid := me();
begin
  if not exists (select 1 from profiles where id = uid) then raise exception 'no_profile'; end if;
  return uid;
end $$;

create function has_finished(uid uuid, d int) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from daily_games where user_id = uid and day = d and finished)
$$;

create function answer_for(d int) returns text language sql stable security definer set search_path = public as $$
  select jamo from answers where idx = (((d - 1) % (select count(*) from answers)::int) + (select count(*) from answers)::int)
                                       % (select count(*) from answers)::int
$$;

create function check_word(g text) returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from dict_words where jamo = g) then raise exception 'not_a_word'; end if;
end $$;

-- ---------- 닉네임 ----------

create function set_nickname(p_nickname text) returns profiles language plpgsql security definer set search_path = public as $$
declare uid uuid := me(); n text := btrim(p_nickname); r profiles;
begin
  if n is null or char_length(n) not between 2 and 10 then raise exception 'nickname_invalid'; end if;
  insert into profiles (id, nickname) values (uid, n)
    on conflict (id) do update set nickname = excluded.nickname
    returning * into r;
  return r;
exception when unique_violation then
  raise exception 'nickname_taken';
end $$;

-- ---------- 오늘의 단어 ----------

create function daily_start(p_day int) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := require_profile();
begin
  if p_day <> server_day() then raise exception 'wrong_day'; end if;
  insert into daily_games (user_id, day, started_at) values (uid, p_day, app_now()) on conflict do nothing;
end $$;

create function daily_guess(p_day int, p_guess text) returns daily_games language plpgsql security definer set search_path = public as $$
declare uid uuid := require_profile(); g daily_games;
begin
  if p_day <> server_day() then raise exception 'wrong_day'; end if;
  insert into daily_games (user_id, day, started_at) values (uid, p_day, app_now()) on conflict do nothing;
  select * into g from daily_games where user_id = uid and day = p_day for update;
  if g.finished then raise exception 'game_over'; end if;
  perform check_word(p_guess);
  g.guesses := g.guesses || p_guess;
  g.solved := p_guess = answer_for(p_day);
  g.finished := g.solved or cardinality(g.guesses) >= 6;
  update daily_games set guesses = g.guesses, solved = g.solved, finished = g.finished,
         finished_at = case when g.finished then app_now() end
   where user_id = uid and day = p_day
   returning * into g;
  return g;
end $$;

-- 로그인 전에 한 줄들을 한꺼번에 올린다. 시간은 없음(untimed).
create function daily_upload(p_day int, p_guesses text[]) returns daily_games language plpgsql security definer set search_path = public as $$
declare uid uuid := require_profile(); g text; solved boolean := false; n int := 0; r daily_games;
begin
  if p_day <> server_day() then raise exception 'wrong_day'; end if;
  if exists (select 1 from daily_games where user_id = uid and day = p_day and cardinality(guesses) > 0) then
    raise exception 'already_played';
  end if;
  foreach g in array coalesce(p_guesses, '{}') loop
    if solved or n >= 6 then raise exception 'game_over'; end if;
    perform check_word(g);
    n := n + 1;
    solved := g = answer_for(p_day);
  end loop;
  if n = 0 then return null; end if;
  insert into daily_games (user_id, day, guesses, solved, finished, untimed, started_at, finished_at)
  values (uid, p_day, p_guesses, solved, solved or n >= 6, true, null,
          case when solved or n >= 6 then app_now() end)
  on conflict (user_id, day) do update
    set guesses = excluded.guesses, solved = excluded.solved, finished = excluded.finished,
        untimed = true, started_at = null, finished_at = excluded.finished_at
  returning * into r;
  return r;
end $$;

-- ---------- 연습 ----------

-- 새 문제. 끝나지 않은 판은 진 것으로 친다(연승을 지키려 나가기 못 함).
create function practice_new() returns practice_games language plpgsql security definer set search_path = public as $$
declare uid uuid := require_profile(); r practice_games;
begin
  update practice_games set status = 'lost', finished_at = app_now() where user_id = uid and status = 'playing';
  insert into practice_games (user_id, answer_idx, started_at)
  values (uid, floor(random() * (select count(*) from answers))::int, app_now())
  returning * into r;
  return r;
end $$;

create function practice_guess(p_id bigint, p_guess text) returns practice_games language plpgsql security definer set search_path = public as $$
declare uid uuid := require_profile(); g practice_games;
begin
  select * into g from practice_games where id = p_id and user_id = uid for update;
  if not found then raise exception 'no_game'; end if;
  if g.status <> 'playing' then raise exception 'game_over'; end if;
  perform check_word(p_guess);
  g.guesses := g.guesses || p_guess;
  if p_guess = (select jamo from answers where idx = g.answer_idx) then g.status := 'won';
  elsif cardinality(g.guesses) >= 6 then g.status := 'lost';
  end if;
  update practice_games set guesses = g.guesses, status = g.status,
         finished_at = case when g.status <> 'playing' then app_now() end
   where id = p_id
   returning * into g;
  return g;
end $$;

-- ---------- 주간 합계 ----------

-- 하루 점수 = 맞히면 7 - 시도 수, 못 맞히면 0. 오늘을 끝내지 않은 사람에게는 남의 오늘 점수를 넣지 않는다.
create function weekly_points(p_week_start int)
returns table (user_id uuid, nickname text, points int, solved_days int, total_tries int)
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := me(); today int := server_day(); see_today boolean := has_finished(uid, today);
begin
  return query
  select g.user_id, p.nickname,
         sum(case when g.solved then 7 - cardinality(g.guesses) else 0 end)::int,
         (count(*) filter (where g.solved))::int,
         sum(cardinality(g.guesses))::int
    from daily_games g join profiles p on p.id = g.user_id
   where g.finished and g.day between p_week_start and p_week_start + 6
     and (g.day <> today or g.user_id = uid or see_today)
   group by g.user_id, p.nickname
   order by 3 desc, 4 desc, 5 asc, p.nickname;
end $$;

-- ---------- 탈퇴 ----------

create function delete_account() returns void language plpgsql security definer set search_path = public as $$
begin
  delete from auth.users where id = me();
end $$;

-- ---------- 권한 ----------

alter table answers enable row level security;
alter table dict_words enable row level security;
alter table profiles enable row level security;
alter table daily_games enable row level security;
alter table practice_games enable row level security;
alter table comments enable row level security;

create policy "누구나 읽음" on answers for select to anon, authenticated using (true);
create policy "누구나 읽음" on dict_words for select to anon, authenticated using (true);
create policy "참여자가 읽음" on profiles for select to authenticated using (true);
create policy "자기 판, 또는 그날을 끝낸 사람" on daily_games for select to authenticated
  using (user_id = auth.uid() or has_finished(auth.uid(), day));
create policy "자기 판, 또는 끝난 판" on practice_games for select to authenticated
  using (user_id = auth.uid() or status <> 'playing');
create policy "그날을 끝낸 사람이 읽음" on comments for select to authenticated
  using (has_finished(auth.uid(), day));
create policy "끝낸 사람이 끝난 판에 씀" on comments for insert to authenticated
  with check (author = auth.uid() and has_finished(auth.uid(), day) and has_finished(board_user, day));
create policy "자기 댓글만 지움" on comments for delete to authenticated using (author = auth.uid());

-- 도우미는 RPC 로 부르지 못하게(has_finished 는 위 정책이 쓰므로 로그인 사용자에게만)
revoke execute on function require_profile(), answer_for(int), check_word(text) from public, anon, authenticated;
revoke execute on function has_finished(uuid, int) from public, anon;
grant execute on function has_finished(uuid, int) to authenticated;
