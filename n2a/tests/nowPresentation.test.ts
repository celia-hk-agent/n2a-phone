import {describe,it,expect} from 'vitest';
import {nowPresentation} from '../phone/ui/xiaoyi-v3/nowPresentation';
import {decisionPreview} from '../phone/ui/xiaoyi-v3/decisionPresentation';
import {decisionZh as c,decisionEn} from '../phone/ui/xiaoyi-v3/res/decision';
import type {PhoneState} from '../shared/types';
import meeting from '../public/ui-replays/meeting-task.json';
import world from '../public/ui-replays/luma-world-task.json';
const state=(stage=2)=>structuredClone(meeting.stages[stage].state) as unknown as PhoneState;
const f={date:()=>'',time:()=>''};
describe('Now separates matter context from authorization',()=>{
 it('uses a source-linked short matter title instead of concatenating mail text',()=>{const s=state(),p=s.proposals.find(p=>p.actions[0].method==='email.messages.reply')!,v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);expect(v.title).toBe('项目组 · 明天下午3点会议资料确认');expect(v.title).not.toContain('召开项目会议');expect(v.body).toBe('回复资料已收到');expect(v.appId).toBe('email');});
 it('uses the updated matching notification instead of the old meeting time',()=>{const s=state(3),p=s.proposals.find(p=>p.actions[0].method==='wechat.messages.send')!,v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);expect(v.title).toContain('4点');expect(v.title).not.toMatch(/三点|3点/);});
 it('does not borrow another conversation as context',()=>{const s=state(),p=s.proposals.find(p=>p.actions[0].method==='wechat.messages.send')!;s.briefings=[];p.sourceNotificationId=s.notifications.find(n=>n.appId==='email')!.id;p.summary='核对会议安排';const v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);expect(v.title).toBe('张伟 · 核对会议安排');expect(v.body).toBe(p.actionRequest);});
 it('uses only fresh briefings linked to this exact proposal',()=>{const s=structuredClone(world.stages[7].state) as unknown as PhoneState,p=s.proposals.find(p=>p.actions[0]?.method==='feishu.messages.send')!;expect(nowPresentation(p,s,decisionPreview(p,s,c,f),c).title).toContain('Atlas 演示');s.briefings?.forEach(b=>b.stale=true);expect(nowPresentation(p,s,decisionPreview(p,s,c,f),c).title).not.toContain('Atlas 演示');expect(nowPresentation(p,s,decisionPreview(p,s,c,f),c).title.length).toBeLessThan(40);});
 it('labels multi-tool work as a plan instead of a reply and keeps its full review gate',()=>{const s=state(),p=s.proposals[0];s.briefings=[];p.summary='整理出行资料';p.actions.push({method:'calendar.events.delete',params:{id:'trip'}});const v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);expect(v.title).toBe(p.summary);expect(v.appId).toBeUndefined();expect(v.body).toBe(c.requestPlan);expect(v.quick).toBe(false);});
 it('shows an edited-request label while preserving the full edited draft for details',()=>{const s=state(),p=s.proposals[0],preview=decisionPreview(p,s,decisionEn,f,{0:'暂时无法参加。'}),v=nowPresentation(p,s,preview,decisionEn);expect(v.body).toBe(decisionEn.requestEdited);expect(preview.body).toBe('暂时无法参加。');expect(v.quick).toBe(false);});
 it('mail without a briefing uses its subject, never repeats the body',()=>{const s=state();s.briefings=[];const p=s.proposals.find(p=>p.actions[0].method==='email.messages.reply')!,v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);expect(v.title).toBe('项目组 · 明天下午会议资料');expect(v.title).not.toContain('召开');});
 it('stale titles do not reintroduce an old time',()=>{const s=state(3),p=s.proposals.find(p=>p.actions[0].method==='wechat.messages.send')!;s.briefings?.forEach(b=>{b.stale=true;b.title='明天下午3点参会确认';});const v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);expect(v.title).toContain('四点');expect(v.title).not.toContain('3点');});
 it('long legacy topics are excerpts while the request stays short',()=>{const s=state();s.briefings=[];const p=s.proposals.find(p=>p.actions[0].method==='email.messages.reply')!;s.emails.find(m=>m.id===p.actions[0].params.id)!.subject='这是一封关于跨部门产品设计评审资料与预算的非常长的邮件标题';const v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);expect(v.title).toContain('…');expect(v.title.length).toBeLessThan(35);expect(v.body).toBe('回复资料已收到');});
 it('keeps the real recipient visible even when no trusted source or topic exists',()=>{
  const s=state(),p=s.proposals.find(p=>p.actions[0].method==='wechat.messages.send')!;
  s.briefings=[];p.sourceNotificationId='missing';p.summary='';
  const v=nowPresentation(p,s,decisionPreview(p,s,c,f),c);
  expect(v.title).toBe('张伟');expect(v.body).toBe(p.actionRequest);
 });
 it('uses the recipient of a selected option instead of the original message recipient',()=>{
  const s=state(),p=s.proposals.find(p=>p.actions[0].method==='wechat.messages.send')!;
  s.briefings=[];s.contacts.push({wxid:'wxid_other',name:'李明'} as PhoneState['contacts'][number]);
  p.options=[{id:'other',label:'转交李明',actions:[{method:'wechat.messages.send',params:{wxid:'wxid_other',content:'请协助核对。'}}]}];
  const v=nowPresentation(p,s,decisionPreview(p,s,c,f,undefined,'other'),c,'other');
  expect(v.title).toContain('李明');expect(v.body).toBe(c.requestPlan);expect(v.quick).toBe(false);
 });
 it('does not put the full long outgoing message back into the Now summary',()=>{
  const s=state(),p=s.proposals.find(p=>p.actions[0].method==='wechat.messages.send')!;
  const content='收到资料。'+ '我需要逐项核对附件，暂时不确认参会。'.repeat(20);
  p.actions[0].params.content=content;p.actionRequest='回复收到，核对日程后答复';
  const preview=decisionPreview(p,s,c,f),v=nowPresentation(p,s,preview,c);
  expect(v.body).toBe(p.actionRequest);expect(v.body).not.toContain(content);expect(preview.body).toBe(content);
 });

});
