import {describe,expect,it} from 'vitest';
import {boardItems,quietBriefs} from '../phone/mobile/boardModel';
import {presentAction,proposalActions} from '../phone/mobile/actionPresentation';
import type {PhoneState,Proposal} from '../shared/types';

const state=()=>({proposals:[],notifications:[],turns:[],contacts:[{wxid:'peer',name:'张伟'}],emails:[{id:'mail',fromName:'项目组',subject:'会议资料'}],moments:[]} as unknown as PhoneState);
describe('action board',()=>{
  it('preserves independent pending, running, completed and exception states',()=>{
    const s=state();s.proposals=['pending','executing','executed','failed','rejected'].map((status,i)=>({id:String(i),status,actions:[],actionResults:[]} as unknown as Proposal));
    const board=boardItems(s,'0');
    expect(board.pending).toHaveLength(0);expect(board.running.map(p=>p.id)).toEqual(['0','1']);
    expect(board.completed[0].id).toBe('2');expect(board.attention[0].id).toBe('3');expect(board.history[0].id).toBe('4');
  });
  it('previews the exact selected draft, not the default action or JSON',()=>{
    const s=state(),p={actions:[{method:'wechat.messages.send',params:{wxid:'peer',content:'默认'}}],options:[{id:'later',label:'稍后',actions:[{method:'email.messages.reply',params:{id:'mail',body:'收到，谢谢。\n稍后查看。'}}]}],selectedOptionId:'later'} as Proposal;
    const preview=presentAction(proposalActions(p)[0],s);
    expect(preview.body).toBe('收到，谢谢。\n稍后查看。');expect(preview.subject).toBe('会议资料');expect(preview.label).toContain('项目组');
  });
  it('keeps new phone-tool approval fields readable and complete without JSON syntax',()=>{
    const s=state();
    const clock=presentAction({method:'clock.alarms.create',params:{hour:18,minute:20,label:'回访',enabled:true}},s);
    expect(clock.label).toBe('时钟 · 创建');expect(clock.body).toContain('小时：18');expect(clock.body).toContain('分钟：20');expect(clock.body).toContain('标签：回访');expect(clock.body).not.toContain('{');
    const event=presentAction({method:'calendar.events.update',params:{id:'meeting',changes:{title:'改期',reminderMinutes:15}}},s);
    expect(event.body).toContain('修改内容 · 标题：改期');expect(event.body).toContain('提前提醒（分钟）：15');
  });
  it('never presents unselected news as curated or combines different currencies',()=>{
    const s=state();s.notifications=[
      {id:'a',appId:'bilibili',kind:'incoming',title:'未筛选推荐',body:'...',timestamp:1},
      {id:'b',appId:'bilibili',kind:'curated',title:'精选',body:'...',timestamp:1},
      {id:'c',appId:'alipay',kind:'incoming',title:'扣款',body:'人民币 38.00',timestamp:1},
      {id:'d',appId:'hangseng',kind:'incoming',title:'信用卡消费',body:'HK$ 128.50',timestamp:1},
      {id:'e',appId:'alipay',kind:'incoming',title:'支付成功',body:'金额待同步',timestamp:1},
    ];
    const briefs=quietBriefs(s);
    expect(briefs.news.map(n=>n.id)).toEqual(['b']);expect(briefs.totals).toEqual([{currency:'CNY',amount:38},{currency:'HKD',amount:128.5}]);expect(briefs.unknown).toBe(1);
  });
});
