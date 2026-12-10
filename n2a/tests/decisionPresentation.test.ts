import {describe,it,expect} from 'vitest';
import {decisionPreview,requestMatchesSource} from '../phone/ui/xiaoyi-v3/decisionPresentation';
import {decisionZh as c, decisionEn} from '../phone/ui/xiaoyi-v3/res/decision';
import type {PhoneState} from '../shared/types';
import meeting from '../public/ui-replays/meeting-task.json';
import world from '../public/ui-replays/luma-world-task.json';
const f={date:(n:number)=>String(Math.floor(n/86400000)),time:(n:number)=>String(n%86400000)};
const snapshot=()=>structuredClone(meeting.stages[2].state) as unknown as PhoneState;
const worldState=()=>structuredClone(world.stages[7].state) as unknown as PhoneState;
const message=(s:PhoneState)=>s.proposals.find(p=>p.actions[0]?.method==='wechat.messages.send')!;

describe('a compact request describes intent while details preserve exact action content',()=>{
 it('keeps the authored request separate from the complete outgoing draft without mutating it',()=>{
  const s=snapshot();
  for(const p of s.proposals){
   const before=structuredClone(p),v=decisionPreview(p,s,c,f);
   expect(v.title).toContain('回复');
   expect(v.request).toBe(p.actionRequest);
   expect(v.body).toBe(p.actions[0].params.content??p.actions[0].params.body);
   expect(v.quick).toBe(true);
   expect(v.request).not.toBe(v.body);
   expect(p).toEqual(before);
  }
 });
 it('uses the actual channel and recipient even when the source claims another app',()=>{
  const s=snapshot(),p=message(s);
  s.contacts.find(c=>c.wxid===p.actions[0].params.wxid)!.name='张伟 · 项目组';
  p.sourceNotificationId=s.notifications.find(n=>n.appId==='email')!.id;
  const v=decisionPreview(p,s,c,f);
  expect(v.appId).toBe('wechat');
  expect(v.displayTitle).toBe('回复张伟 · 项目组');
  expect(v.title).toBe('回复张伟 · 项目组 · 微信');
  expect(requestMatchesSource(p,s)).toBe(false);
 });
 it('uses the action recipient even if summary and source claim another person',()=>{
  const s=snapshot(),p=message(s);p.summary='回复妈妈，确认参加';p.sourceNotificationId='missing';
  const v=decisionPreview(p,s,c,f);
  expect(v.title).toContain('张伟');expect(v.title).not.toContain('妈妈');
  expect(v.body).not.toContain('确认参加');expect(requestMatchesSource(p,s)).toBe(false);
 });
 it('allows a long multiline draft through a concise authored request without shortening the draft',()=>{
  const s=snapshot(),p=message(s);
  const body=['资料已经收到，谢谢。','我还需要核对日程，暂时不能确认出席。','详细问题：'+ '资料附件中的预算需要逐项核对。'.repeat(30)].join('\n');
  p.actions[0].params.content=body;p.actionRequest='回复收到，核对日程后答复';
  const v=decisionPreview(p,s,c,f);
  expect(v.quick).toBe(true);expect(v.request).toBe(p.actionRequest);expect(v.body).toBe(body);
 });
 it.each([undefined,'字'.repeat(21),'回复...','回复\n收到'])('requires details when legacy request metadata is missing or invalid: %j',request=>{
  const s=snapshot(),p=message(s);p.actionRequest=request;
  const v=decisionPreview(p,s,c,f);
  expect(v.quick).toBe(false);expect(v.request).toBe(c.requestReply);
  expect(v.body).toBe(p.actions[0].params.content);
 });
 it('does not turn a valid label into approval for an unknown recipient or empty draft',()=>{
  const s=snapshot(),p=message(s);s.contacts=[];
  expect(decisionPreview(p,s,c,f).quick).toBe(false);
  const known=snapshot(),q=message(known);q.actions[0].params.content='  ';
  expect(decisionPreview(q,known,c,f).quick).toBe(false);
 });
 it('uses the edited draft and invalidates the old request until it has been reviewed',()=>{
  const s=snapshot(),p=message(s),v=decisionPreview(p,s,c,f,{0:'明天无法参加。'});
  expect(v.body).toBe('明天无法参加。');expect(v.request).toBe(c.requestEdited);expect(v.quick).toBe(false);
  expect(decisionPreview(p,s,c,f,{0:''}).quick).toBe(false);
  expect(decisionPreview(p,s,c,f,{}).quick).toBe(true);
 });
 it('renders Feishu full text with its actual target and compact request',()=>{
  const s=worldState(),p=s.proposals.find(p=>p.actions[0]?.method==='feishu.messages.send')!,v=decisionPreview(p,s,c,f);
  expect(v.title).toContain('Atlas');expect(v.title).toContain('飞书');
  expect(v.request).toBe('询问17:30演示，说明录屏备选');expect(v.body).toBe(p.actions[0].params.content);
 });
 it('requires selection and does not reuse a proposal-level request for a selected option',()=>{
  const s=snapshot(),p=message(s);
  p.options=[{id:'decline',label:'Decline',actions:[{method:'wechat.messages.send',params:{wxid:p.actions[0].params.wxid,content:'不能参加。'}}]}];
  expect(decisionPreview(p,s,c,f).request).toBe(c.requestChoose);
  expect(decisionPreview(p,s,c,f,undefined,'missing').quick).toBe(false);
  const selected=decisionPreview(p,s,c,f,undefined,'decline');
  expect(selected.body).toBe('不能参加。');expect(selected.request).toBe(c.requestPlan);expect(selected.quick).toBe(false);
 });
 it('discloses every operation and drops the old single-message request after another action is added',()=>{
  const s=snapshot(),p=message(s);p.actions.push({method:'calendar.events.delete',params:{id:'one'}});
  const v=decisionPreview(p,s,c,f);
  expect(v.quick).toBe(false);expect(v.count).toBe(2);expect(v.body).toContain('2 项操作');expect(v.request).toBe(c.requestPlan);
 });
 it('keeps travel alternatives behind review even after a choice is selected',()=>{
  const s=snapshot(),p=message(s);p.actions=[];p.actionRequest='恢复日本行程';
  p.options=[{id:'later',label:'改乘晚班并延后酒店',actions:[{method:'ctrip.flights.change',params:{orderId:'flight',flightId:'later'}},{method:'ctrip.hotels.change',params:{orderId:'hotel',checkIn:'2026-11-13'}}]}];
  expect(decisionPreview(p,s,c,f).quick).toBe(false);
  const v=decisionPreview(p,s,c,f,undefined,'later');
  expect(v.request).toBe(c.requestPlan);expect(v.quick).toBe(false);expect(v.count).toBe(2);
 });
 it('preserves both calendar ranges but keeps schedule changes behind detail review',()=>{
  const s=structuredClone(world.stages.find(s=>s.state.proposals.some(p=>p.status==='pending'&&p.actions[0]?.method==='calendar.events.update'))!.state) as unknown as PhoneState;
  const p=s.proposals.find(p=>p.status==='pending'&&p.actions[0]?.method==='calendar.events.update')!,v=decisionPreview(p,s,c,f);
  expect(v.title).toContain('Atlas');expect(v.body).toContain(' → ');expect(v.quick).toBe(false);
  (p.actions[0].params.patch as Record<string,unknown>).description='also change this';
  expect(decisionPreview(p,s,c,f).quick).toBe(false);
 });
 it('rejects required-review, empty and unknown operations despite a valid request',()=>{
  const s=snapshot(),p=message(s);p.needsReview=true;expect(decisionPreview(p,s,c,f).quick).toBe(false);
  p.needsReview=false;p.actions=[];expect(decisionPreview(p,s,c,f).count).toBe(0);
  p.actions=[{method:'alipay.payments.submit',params:{amount:500}}];expect(decisionPreview(p,s,c,f).quick).toBe(false);
 });
 it('localizes UI labels while preserving authored intent and outgoing body',()=>{
  const s=snapshot(),p=message(s),v=decisionPreview(p,s,decisionEn,f);
  expect(v.title).toContain('Reply to');expect(v.request).toBe(p.actionRequest);expect(v.body).toBe(p.actions[0].params.content);
 });
});

describe('source-row quick approval belongs to its visible recipient',()=>{
 it('matches exact WeChat recipients and rejects a different chat or app',()=>{
  const s=snapshot(),p=message(s),n=s.notifications.find(n=>n.id===p.sourceNotificationId)!;
  expect(requestMatchesSource(p,s)).toBe(true);n.wxid='wxid_someone_else';expect(requestMatchesSource(p,s)).toBe(false);
  n.wxid=p.actions[0].params.wxid as string;n.appId='email';expect(requestMatchesSource(p,s)).toBe(false);
 });
 it('matches the exact email being replied to',()=>{
  const s=snapshot(),p=s.proposals.find(p=>p.actions[0].method==='email.messages.reply')!,n=s.notifications.find(n=>n.id===p.sourceNotificationId)!;
  expect(requestMatchesSource(p,s)).toBe(true);n.sourceMessageId='another-mail';expect(requestMatchesSource(p,s)).toBe(false);
 });
 it('matches the exact Feishu chat and rejects a different room',()=>{
  const s=worldState(),p=s.proposals.find(p=>p.actions[0].method==='feishu.messages.send')!,n=s.notifications.find(n=>n.id===p.sourceNotificationId)!;
  expect(requestMatchesSource(p,s)).toBe(true);n.chatId='other-team';expect(requestMatchesSource(p,s)).toBe(false);
 });
 it('rejects missing sources, options and mixed operations',()=>{
  for(const mutation of ['source','options','multi']){
   const s=snapshot(),p=message(s);
   if(mutation==='source')p.sourceNotificationId='missing';
   if(mutation==='options')p.options=[{id:'one',label:'One',actions:p.actions}];
   if(mutation==='multi')p.actions.push({method:'calendar.events.delete',params:{id:'one'}});
   expect(requestMatchesSource(p,s)).toBe(false);
  }
 });
});
