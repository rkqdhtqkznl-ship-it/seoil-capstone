import test from 'node:test'
import assert from 'node:assert/strict'
import { watchCurrentLocation } from '../src/lib/geolocation.js'

test('GPS 좌표를 전달하고 화면 종료 시 구독을 정리한다', () => {
  let success, failure, options, cleared
  const locations = [], errors = []
  const stop = watchCurrentLocation({
    watchPosition(ok, fail, settings) { success=ok; failure=fail; options=settings; return 0 },
    clearWatch(id) { cleared=id },
  }, value=>locations.push(value), value=>errors.push(value))
  success({coords:{latitude:37.6,longitude:127.09}})
  assert.deepEqual(locations,[{lat:37.6,lng:127.09}])
  assert.equal(errors.at(-1),'')
  assert.equal(options.timeout,15000)
  stop()
  assert.equal(cleared,0)
  success({coords:{latitude:37.7,longitude:127.1}})
  failure({code:1})
  assert.equal(locations.length,1)
  assert.equal(errors.length,1)
})

test('위치 권한 거부와 시간 초과를 구분하고 잘못된 좌표는 표시하지 않는다', () => {
  let success, failure
  const errors=[], locations=[]
  watchCurrentLocation({watchPosition(ok,fail){success=ok;failure=fail;return 1},clearWatch(){}},v=>locations.push(v),v=>errors.push(v))
  failure({code:1}); assert.match(errors.at(-1),/권한/)
  failure({code:3}); assert.match(errors.at(-1),/시간이 초과/)
  success({coords:{latitude:NaN,longitude:127}})
  success({coords:{latitude:100,longitude:127}})
  assert.equal(locations.length,0)
  assert.match(errors.at(-1),/유효한/)
})

test('위치 미지원 또는 API 예외에도 지도를 계속 사용할 수 있다', () => {
  const errors=[]
  const stop=watchCurrentLocation(undefined,()=>assert.fail(),v=>errors.push(v))
  assert.match(errors.at(-1),/지원하지/)
  assert.doesNotThrow(stop)
  const stopFailed=watchCurrentLocation({watchPosition(){throw {code:1}},clearWatch(){}},()=>assert.fail(),v=>errors.push(v))
  assert.match(errors.at(-1),/권한/)
  assert.doesNotThrow(stopFailed)
})
