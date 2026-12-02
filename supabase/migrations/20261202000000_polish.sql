-- 2026-12-02 고도화: 정답 표 닫기, 오늘 끝낸 사람 수, 공백 댓글·닉네임 공백 막기.

-- 정답 표는 서버 함수(answer_for, practice_guess 등, security definer)만 읽는다. 화면은 자기 목록을 쓴다.
drop policy "누구나 읽음" on answers;
revoke select on answers from anon, authenticated;

-- 오늘을 끝낸 사람 수(누구인지는 없이). 순위를 열기 전 안내 문구에 쓴다.
create function daily_finished_count(p_day int) returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from daily_games where day = p_day and finished
$$;
revoke execute on function daily_finished_count(int) from public, anon;
grant execute on function daily_finished_count(int) to authenticated;

-- 보이지 않는 글자(폭 없는 공백 등)는 지우고, 유니코드 공백·한글 채움 문자는 보통 공백 하나로, 앞뒤는 자른다.
create function clean_text(t text) returns text language sql immutable as $$
  select btrim(regexp_replace(regexp_replace(t, '[\u200b-\u200d\u2060\ufeff]', '', 'g'),
               '[\s\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\u3164\u115f\u1160]+', ' ', 'g'))
$$;

alter table comments add constraint comments_body_not_blank check (clean_text(body) <> '');

create or replace function set_nickname(p_nickname text) returns profiles language plpgsql security definer set search_path = public as $$
declare uid uuid := me(); n text := clean_text(p_nickname); r profiles;
begin
  if n is null or char_length(n) not between 2 and 10 then raise exception 'nickname_invalid'; end if;
  insert into profiles (id, nickname) values (uid, n)
    on conflict (id) do update set nickname = excluded.nickname
    returning * into r;
  return r;
exception when unique_violation then
  raise exception 'nickname_taken';
end $$;
