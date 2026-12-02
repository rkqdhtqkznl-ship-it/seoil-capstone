import test from 'node:test'
import assert from 'node:assert/strict'
import { searchSchools, hasSchoolCoordinates, initialMapState, INITIAL_VIEW } from '../src/lib/mapSearch.js'
const zones = [{ id: 1, name: '중랑초등학교', lat: 37.6, lng: 127.08 }, { id: 2, name: '서울중랑초등학교', lat: null, lng: null }]
test('학교 검색은 전체 일치 우선·부분 일치·공백 제거를 지원한다', () => {
 assert.equal(searchSchools(zones, ' 중랑 초등학교 ')[0].id, 1)
 assert.equal(searchSchools(zones, '중랑').length, 2)
})
test('빈 검색과 결과 없음은 빈 배열', () => {
 assert.deepEqual(searchSchools(zones, '  '), [])
 assert.deepEqual(searchSchools(zones, '없는학교'), [])
})
test('좌표 없는 결과는 이동 대상에서 제외', () => {
 assert.equal(hasSchoolCoordinates(zones[0]), true)
 assert.equal(hasSchoolCoordinates(zones[1]), false)
})
test('초기화 상태는 검색어·목록·선택·안내를 비우고 레벨 5로 복귀', () => {
 assert.deepEqual(initialMapState(), {selected:null,query:'',hint:'',results:null,chosenSchool:null,level:5})
 assert.deepEqual(INITIAL_VIEW, {lat:37.5953,lng:127.0873,level:5})
})
