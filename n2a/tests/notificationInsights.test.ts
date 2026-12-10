import {describe,it,expect} from 'vitest';
import type {Briefing,PhoneState,Proposal} from '../shared/types';
import {notificationInsights,nowInsights,briefingRoute} from '../phone/ui/xiaoyi-v3/notificationInsights';
const make=()=>({time:100,notifications:[
  {id:'rain',appId:'weather',title:'天气',body:'雨',timestamp:50},
  {id:'family',appId:'wechat',title:'陈可',body:'晚餐',timestamp:60},
  {id:'parcel',appId:'sms',title:'快递',body:'取件',timestamp:70},
  {id:'mail',appId:'email',title:'附件',body:'v2',sourceMessageId:'m1',timestamp:80},
  {id:'ads',appId:'bilibili',title:'抽奖',body:'抽奖',timestamp:90},
],briefings:[]} as unknown as PhoneState);
const brief=(key:string,sources:Briefing['sources'],time=80)=>({key,version:1,domain:'life',title:key,conclusion:key+'结论',basis:key+'依据',next:'看下一步',sources,updatedAt:time,validUntil:200,stale:false} as Briefing);
const source=(id:string)=>({kind:'notification' as const,id});
describe('source-linked processing details and Now subjects',()=>{
 it('includes every current subject beyond the first approval without turning information into actions',()=>{
  const s=make(),p={id:'p1',sourceNotificationId:'family'} as Proposal;
  s.briefings=[brief('rain',[source('rain')]),brief('family',[source('family')]),brief('parcel',[source('parcel'),source('family')]),brief('work',[{kind:'email',id:'m1'}]),brief('finance',[source('parcel')])];
  const before=JSON.stringify(s);
  expect(nowInsights(s,[p]).map(b=>b.key)).toEqual(['finance','parcel','rain','work']);
  expect(notificationInsights(s,'mail').map(b=>b.key)).toEqual(['work']);
  expect(notificationInsights(s,'ads')).toEqual([]);
  expect(JSON.stringify(s)).toBe(before);
 });
 it('never matches only by App/title and keeps expired details out of current Now',()=>{
  const s=make();s.briefings=[brief('old',[source('rain')]),brief('other',[source('missing')])];s.briefings[0].validUntil=100;
  expect(notificationInsights(s,'rain')).toEqual([]);
  expect(notificationInsights(s,'rain',true).map(b=>[b.key,b.stale])).toEqual([['old',true]]);
  expect(nowInsights(s,[]).map(b=>b.key)).toEqual(['other']);
  expect(notificationInsights(s,'ads',true)).toEqual([]);
 });
 it('deduplicates only exact proposal or primary-source overlap, retaining related independent matters',()=>{
  const s=make(),p={id:'p1',sourceNotificationId:'family'} as Proposal;
  s.briefings=[brief('proposal',[{kind:'proposal',id:'p1'}]),brief('family',[source('family')]),brief('parcel',[source('parcel'),source('family')])];
  expect(nowInsights(s,[p]).map(b=>b.key)).toEqual(['parcel']);
  expect(briefingRoute('生活/下班:今晚')).toBe('briefing:'+encodeURIComponent('生活/下班:今晚'));
 });
});
