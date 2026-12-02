import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

test('4페이지가 develop 데이터 형식으로 렌더링된다', async () => {
 Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true})
 const server=await createServer({server:{middlewareMode:true},appType:'custom'})
 const zone={id:1,name:'통합테스트초등학교',type:'초등학교',lat:37.6,lng:127.09}
 const report={id:7,type:'parking',memo:'통합테스트제보',lat:37.6,lng:127.09,createdAt:'2026-11-04T00:00:00Z'}
 const store={zones:[zone],cctvs:[],enforcement:[],reports:[report],myReports:[report],grids:[],sources:{report:{source:'db',count:1}},coverage:{south:37.58,north:37.62,west:127.07,east:127.12},levelAt:()=>0,gridAt:()=>null,loading:false,loadFailed:false,baseDate:'',reload:()=>{},submitReport:()=>{}}
 store.mapData={...store}
 try {
  for(const [file,props,expected] of [
   ['MapPage',{store,resetKey:0,onReset:()=>{}},'우리 동네 통학로 지도'],
   ['ListPage',{data:store.mapData,goToMap:()=>{}},'위험정보 목록'],
   ['ReportPage',{store},'위험 지점 제보하기'],
   ['MyReportsPage',{store,goToMap:()=>{}},'통합테스트제보'],
  ]) {
   const {default:Page}=await server.ssrLoadModule(`/src/pages/${file}.jsx`)
   const html=renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(Page,props)))
   assert.ok(html.includes(expected),`${file}: 필수 UI 누락`)
  }
 } finally { await server.close() }
})
