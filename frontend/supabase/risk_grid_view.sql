-- FR-02 100m 격자 위험지수 뷰 (RGN2-59)
-- Supabase SQL Editor 에 전체 붙여넣고 Run. 여러 번 실행해도 됨.
-- 기준 (Jira RGN2-59, 2026-11-04 변경 기준)
--   위험지수 = 단속 건수 점수만 사용 (CCTV 제외), 최대 50점
--   단계(10점 단위): 1~10 낮음(1) · 11~20 보통(2) · 21~30 주의(3) · 31~40 경계(4) · 41~50 위험(5)
--   단속 건수 → 점수: 1건 = 1점, 50건 이상 50점 (임시, RGN2-64에서 구간 재조정)
-- ⚠ 기준점(37.5, 127.0)·격자 간격·점수 규칙은 frontend/src/lib/grid.js, riskScore.js 와 같아야 한다.
-- 필요 테이블: enforcement(lat, lng · 단속 1건 = 1행)

-- 이전 기준(0~100점·CCTV 차감) 뷰·함수가 있으면 지운다 (컬럼이 바뀌어서 replace 불가)
drop view if exists public.risk_grid;
drop function if exists public.risk_cctv_deduction(double precision);

-- 1) 위도·경도 → 격자 ID ('i_j')
create or replace function public.grid_cell_id(lat double precision, lng double precision)
returns text language sql immutable set search_path = '' as $$
  select floor((lat - 37.5::float8) / 0.00089831117499101685::float8)::bigint::text
      || '_' ||
         floor((lng - 127.0::float8) / 0.0011337404441629274::float8)::bigint::text
$$;

-- 2) 단속 건수 → 점수(0~50)
create or replace function public.risk_count_score(cnt integer)
returns integer language sql immutable set search_path = '' as $$
  select least(greatest(cnt, 0), 50)
$$;

-- 3) 점수 → 단계(1~5), 0점은 0
create or replace function public.risk_level(score integer)
returns integer language sql immutable set search_path = '' as $$
  select case when score <= 0  then 0
              when score <= 10 then 1
              when score <= 20 then 2
              when score <= 30 then 3
              when score <= 40 then 4
              else 5 end
$$;

-- 4) 위험지수 뷰: 단속이 1건 이상 있는 격자만 나온다
--    컬럼 이름은 가짜 데이터(frontend/public/data/fake_risk_grid.json)와 같다.
create view public.risk_grid with (security_invoker = true) as
with g as (                                   -- 격자 간격 (grid.js D_LAT, D_LNG)
  select 0.00089831117499101685::float8 as d_lat,
         0.0011337404441629274::float8  as d_lng
),
enf as (                                      -- 단속 1건 → 격자 번호 i, j
  select floor((e.lat::float8 - 37.5::float8) / g.d_lat)::bigint  as i,
         floor((e.lng::float8 - 127.0::float8) / g.d_lng)::bigint as j
  from public.enforcement e cross join g
  where e.lat is not null and e.lng is not null
),
cells as (                                    -- 격자별 단속 건수 + 경계
  select i, j, count(*)::int as enforcement_count,
         37.5::float8  + i * g.d_lat as south,
         127.0::float8 + j * g.d_lng as west,
         g.d_lat, g.d_lng
  from enf cross join g
  group by i, j, g.d_lat, g.d_lng
),
scored as (
  select c.*, public.risk_count_score(c.enforcement_count) as score
  from cells c
)
select i::text || '_' || j::text                     as cell_id,
       enforcement_count,
       score,
       public.risk_level(score)                      as level,
       (array['낮음','보통','주의','경계','위험'])[public.risk_level(score)] as level_label,
       south + d_lat / 2 as center_lat,
       west  + d_lng / 2 as center_lng,
       south, west, south + d_lat as north, west + d_lng as east
from scored;

grant select on public.risk_grid to anon, authenticated;

-- 확인용
-- select level, level_label, count(*) from risk_grid group by 1, 2 order by 1;
-- select * from risk_grid order by score desc limit 20;

