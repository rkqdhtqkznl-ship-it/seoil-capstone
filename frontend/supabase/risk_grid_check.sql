-- risk_grid_view.sql 실행 후 SQL Editor 에서 돌리는 경계값 확인 (RGN2-59)
-- result 열이 전부 PASS 면 tests/test.html 과 같은 기준으로 동작하는 것.
select tc, input, expected, actual,
       case when actual is not distinct from expected then 'PASS' else 'FAIL' end as result
from (values
  ('SQL-01', 'score 10',      1,  public.risk_level(10)),
  ('SQL-02', 'score 11',      2,  public.risk_level(11)),
  ('SQL-03', 'score 20',      2,  public.risk_level(20)),
  ('SQL-04', 'score 21',      3,  public.risk_level(21)),
  ('SQL-05', 'score 30',      3,  public.risk_level(30)),
  ('SQL-06', 'score 31',      4,  public.risk_level(31)),
  ('SQL-07', 'score 40',      4,  public.risk_level(40)),
  ('SQL-08', 'score 41',      5,  public.risk_level(41)),
  ('SQL-09', 'score 50',      5,  public.risk_level(50)),
  ('SQL-10', 'score 1',       1,  public.risk_level(1)),
  ('SQL-11', 'score 0',       0,  public.risk_level(0)),
  ('SQL-12', 'count 0',       0,  public.risk_count_score(0)),
  ('SQL-13', 'count 1',       1,  public.risk_count_score(1)),
  ('SQL-14', 'count 50',      50, public.risk_count_score(50)),
  ('SQL-15', 'count 51',      50, public.risk_count_score(51)),
  ('SQL-16', 'count 376',     50, public.risk_count_score(376))
) t(tc, input, expected, actual)
union all
select 'SQL-17', 'cell (37.6, 127.09)', null, null,
       case when public.grid_cell_id(37.6, 127.09) = '111_79' then 'PASS' else 'FAIL' end
union all
select 'SQL-18', 'cell (37.5, 127.0)', null, null,
       case when public.grid_cell_id(37.5, 127.0) = '0_0' then 'PASS' else 'FAIL' end
union all
select 'SQL-19', 'risk_grid 조회', null, (select count(*)::int from public.risk_grid),
       case when (select count(*) from public.risk_grid) > 0 then 'PASS' else 'FAIL' end
union all
select 'SQL-20', '최대 50점 초과 없음', null, (select max(score) from public.risk_grid),
       case when (select max(score) from public.risk_grid) <= 50 then 'PASS' else 'FAIL' end
order by tc;

