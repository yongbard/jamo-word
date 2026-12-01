-- 표 열람 권한. 새 Supabase 프로젝트는 새 표를 anon·authenticated 에 자동으로 열어 주지 않는다(2026-12-01 확인).
-- 실제로 누가 어떤 행을 보고 쓰는지는 20261201000000_ranking.sql 의 행 권한(RLS)이 정한다.
grant select on answers, dict_words to anon, authenticated;
grant select on profiles, daily_games, practice_games, comments to authenticated;
-- 댓글은 이 네 칸만 쓸 수 있다(created_at 은 서버 시각 그대로).
grant insert (day, board_user, author, body) on comments to authenticated;
grant delete on comments to authenticated;
