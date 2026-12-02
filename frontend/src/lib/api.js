import { supabase } from './supabase'
import { REPORT_COLUMNS, REPORT_USE_MEMO } from './schema'

const PAGE = 1000 // Supabase 기본 조회 한도(요청 1회당 최대 행 수)
const BATCH = 6 // 동시에 보내는 요청 수

// 후보 테이블 이름을 순서대로 시도합니다.
// 전체 행 수를 먼저 확인한 뒤, 1,000건씩 나눠서 여러 요청을 동시에 보내 로딩 시간을 줄입니다.
export async function loadTable(tableNames, normalize, orderBy, client = supabase) {
  if (!client) return { rows: [], error: 'Supabase 환경변수(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)가 없어요.' }
  let lastError = ''

  for (const table of tableNames) {
    const head = await client.from(table).select('*', { count: 'exact', head: true })
    let total = head.count ?? 0
    if (head.error) {
      // HEAD 요청은 응답 본문이 없어 실패해도 사유가 비어 있어요. 일반 조회로 실제 사유를 확인합니다.
      const probe = await client.from(table).select('*').range(0, PAGE - 1)
      if (probe.error) { lastError = `${table}: ${probe.error.message || `HTTP ${probe.status}`}`; continue }
      if (probe.data.length < PAGE) return { table, rows: probe.data.map(normalize), error: '' }
      total = PAGE * 30 // 전체 행 수를 알 수 없으면 최대 30페이지까지 시도
    }
    if (total === 0) return { table, rows: [], error: '' }

    const pageCount = Math.ceil(total / PAGE)
    const fetchPage = async (page, useOrder) => {
      let query = client.from(table).select('*')
      if (useOrder && orderBy) query = query.order(orderBy, { ascending: true })
      return query.range(page * PAGE, page * PAGE + PAGE - 1)
    }

    let failed = ''
    const rows = []
    for (let start = 0; start < pageCount && !failed; start += BATCH) {
      const pages = Array.from({ length: Math.min(BATCH, pageCount - start) }, (_, i) => start + i)
      let results = await Promise.all(pages.map(p => fetchPage(p, true)))
      // 정렬 컬럼이 없어서 실패하면 정렬 없이 다시 시도합니다.
      if (results.some(r => r.error) && orderBy) results = await Promise.all(pages.map(p => fetchPage(p, false)))
      const bad = results.find(r => r.error)
      if (bad) { failed = `${table}: ${bad.error.message}`; break }
      results.forEach(r => rows.push(...r.data))
    }
    if (failed) { lastError = failed; continue }
    return { table, rows: rows.map(normalize), error: '' }
  }
  return { rows: [], error: lastError }
}

// 제보를 저장하고 오류 문구를 돌려줍니다. (성공하면 빈 문자열) 메모는 입력했을 때만 보냅니다.
export async function insertReport(table, { type, memo, lat, lng }, client = supabase) {
  const row = {
    [REPORT_COLUMNS.type]: type,
    ...(REPORT_USE_MEMO && memo ? { [REPORT_COLUMNS.memo]: memo } : {}),
    [REPORT_COLUMNS.lat]: lat,
    [REPORT_COLUMNS.lng]: lng,
  }
  const { data, error } = await client.from(table).insert(row).select('report_id, created_at').single()
  return { row: data, error: error ? error.message || `HTTP ${error.code || 'error'}` : '' }
}
