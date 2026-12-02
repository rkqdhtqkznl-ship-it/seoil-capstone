-- 제보 저장·조회를 위한 report 테이블 준비
-- ⚠ DB 담당자와 상의한 뒤 Supabase 대시보드 > SQL Editor 에서 실행하세요. 여러 번 실행해도 안전합니다.
--
-- 기존 report 테이블: report_id, type, lat, lng, created_at
-- 이 앱이 필요한 것: (선택) memo 컬럼, 등록·조회 권한(RLS 정책)
-- 제보는 익명이라 작성자(user_id) 컬럼은 사용하지 않습니다.

-- 1) 메모 컬럼 (최종 UI: 메모는 선택 입력, 최대 100자. 비워서 제출하면 이 컬럼 없이도 저장됩니다)
alter table public.report add column if not exists memo varchar(100);

-- 2) 등록 시각 기본값 (이미 설정돼 있으면 영향 없음)
alter table public.report alter column created_at set default now();

-- 3) 접근 권한
grant select, insert on public.report to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 4) 행 단위 보안(RLS): 누구나 조회·등록 (수정·삭제 정책은 만들지 않으므로 불가)
alter table public.report enable row level security;

drop policy if exists "report_select_all" on public.report;
create policy "report_select_all" on public.report
  for select to anon, authenticated using (true);

drop policy if exists "report_insert_own" on public.report;
drop policy if exists "report_insert_all" on public.report;
create policy "report_insert_all" on public.report
  for insert to anon, authenticated with check (true);

-- 5) 새 컬럼을 API 가 바로 인식하도록 스키마 캐시를 새로고침
notify pgrst, 'reload schema';
