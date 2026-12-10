import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PhoneState } from '../shared/types';
import meeting from '../public/ui-replays/meeting-task.json';
import world from '../public/ui-replays/luma-world-task.json';
const data = vi.hoisted(() => ({ state: null as PhoneState | null }));
const nav = vi.hoisted(() => ({stack: [] as string[]}));
const expandedState=vi.hoisted(()=>({value:false}));
const preferences = vi.hoisted(() => ({compact:false,hidden:false,largeText:false,reduceTransparency:false,
  modules:{following:true,work:true,finance:true,life:true,agenda:true,activity:true}}));
vi.mock('../phone/ui/xiaoyi-v3/preferences', () => ({
  moduleKeys:['following','work','finance','life','agenda','activity'],
  useXPreferences:Object.assign((select?: (value: typeof preferences) => unknown) => select ? select(preferences) : preferences,
    {setState:(next:Partial<typeof preferences>) => Object.assign(preferences,next)}),
}));
vi.mock('../phone/ui/xiaoyi-v3/navigation', () => ({
  useXNavigation: Object.assign((select: (v: unknown) => unknown) => select(nav), {setState: (next: {stack: string[]}) => Object.assign(nav, next)}),
  pushX: (route:string) => nav.stack.push(route), backX: vi.fn(),
}));
vi.mock('../phone/mobile/bridge', () => ({useBridge: Object.assign((select?: (v: unknown) => unknown) => select ? select(data) : data, { getState: () => data, subscribe: () => () => {} }), call: vi.fn()}));
vi.mock('../os/useAppStrings', () => ({ useAppStrings: (zh: unknown) => zh, resolveAppStrings: (zh: unknown) => zh }));
vi.mock('../phone/ui/xiaoyi-v3/shared', () => ({
  Surface: ({children}: React.PropsWithChildren) => React.createElement('section', null, children),
  Heading: () => null, Composer: () => null, Close: () => null, AppBadge: () => null,
  useFormat: () => ({locale:'zh-CN', date: (t:number) => String(t), time: (t:number) => String(t)}), useSourceNavigation: () => vi.fn(),
}));
vi.mock('../phone/ui/celia-v2/continuity', () => ({useReadingPosition: () => null, useReadingExpansion: () => [expandedState.value, vi.fn()]}));
vi.mock('../phone/ui/xiaoyi-v3/Approval', () => ({ApprovalRow: () => null, ApprovalLine: () => null, ApprovalDetail: () => null, NowRow: ({id}:{id:string})=>React.createElement('div',{'data-now-id':id})}));
vi.mock('../phone/ui/xiaoyi-v3/InlineComposer', () => ({InlineComposer: () => null}));
vi.mock('../phone/ui/xiaoyi-v3/NotificationContent', () => ({NotificationContent: () => null}));
vi.mock('../phone/mobile/boardState', () => ({useActionBoard: (select: (v: unknown) => unknown) => select({open:true})}));
vi.mock('../phone/mobile/assistantState', () => ({closeAssistant: vi.fn(), useAssistant: {setState: vi.fn()}}));
import { XiaoyiConversationView } from '../phone/ui/xiaoyi-v3/Conversation';
import { XiaoyiOverview, DetailLayer } from '../phone/ui/xiaoyi-v3/Overview';
import { NotificationSource, XiaoyiNotifications } from '../phone/ui/xiaoyi-v3/Notifications';
import { useXNavigation } from '../phone/ui/xiaoyi-v3/navigation';
const render = (component: React.ComponentType) => renderToStaticMarkup(React.createElement(component));
beforeEach(() => {
  expandedState.value=false;
  useXNavigation.setState({stack:[]});
  Object.assign(preferences,{compact:false,hidden:false,largeText:false,reduceTransparency:false,
    modules:{following:true,work:true,finance:true,life:true,agenda:true,activity:true}});
});
describe('current surfaces and explicit historical details', () => {
  it('removes obsolete awaiting-confirmation text from completed meeting chat', () => {
    data.state = structuredClone(meeting.stages[4].state) as unknown as PhoneState;
    const html = renderToStaticMarkup(React.createElement(XiaoyiConversationView, {
      listRef:{current:null}, inputRef:{current:null}, buttonRef:{current:null}, children: React.createElement('p', null, '历史聊天仍保留'),
      draft:'', stage:'idle', hint:'', error:'', readOnly:true, disabled:true,
      onChange:vi.fn(), onSubmit:vi.fn(), onKeyDown:vi.fn(), onScroll:vi.fn(),
    }));
    expect(html).not.toContain('等待你的确认'); expect(html).toContain('2 执行凭据'); expect(html).toContain('历史聊天仍保留');
  });
  it('shows history entries instead of expired gain, progress and delivery promises', () => {
    data.state = structuredClone(world.stages[0].state) as unknown as PhoneState; data.state.time = data.state.briefings![0].validUntil;
    const html = render(XiaoyiOverview); expect(html).toContain('待更新 · 查看历史');
    expect(html).not.toContain('finance-value'); expect(html).not.toContain('xy-test-result'); expect(html).not.toContain('18:20出发'); expect(html).not.toContain('48/52');
    expect(render(XiaoyiNotifications)).not.toContain('brief-peek-row');
  });
  it('retains portfolio details without labeling the historical return as today', () => {
    data.state = structuredClone(world.stages[0].state) as unknown as PhoneState; data.state.time = data.state.briefings![0].validUntil;
    useXNavigation.setState({stack:['finance']}); const html = render(DetailLayer);
    expect(html).toContain('历史记录 · 待更新'); expect(html).toContain('finance-value'); expect(html).toContain('快照涨跌'); expect(html).not.toContain('今日');
    useXNavigation.setState({stack:['observation:' + data.state.observations!.find(o => o.kind === 'portfolio')!.id]});
    expect(render(DetailLayer)).toContain('历史记录 · 待更新');
  });
  it('keeps invalidated meeting conclusions reachable and labeled in activity', () => {
    data.state = structuredClone(meeting.stages[4].state) as unknown as PhoneState; useXNavigation.setState({stack:['activity']});
    const html = render(DetailLayer); expect(html).toContain('等待你的确认'); expect(html).toContain('历史记录 · 待更新'); expect(html).toContain('当时安排');
  });
});

describe('resident overview modules without invented data', () => {
  const order = (html:string) => [...html.matchAll(/data-domain="([^"]+)"/g)].map(match=>match[1]);
  const moduleOrder=['following','work','finance','life','agenda','activity'];
  const emptyMeeting=() => structuredClone(meeting.stages[0].state) as unknown as PhoneState;
  it('keeps the six enabled domains present in an empty meeting', () => {
    data.state=emptyMeeting(); const before=JSON.stringify(data.state),html=render(XiaoyiOverview);
    expect(order(html)).toEqual(moduleOrder);
    for(const text of ['暂无关注更新','暂无待跟进事项','暂无资产数据','暂无出行与订单','暂无接下来的安排','暂无进行中的任务'])expect(html).toContain(text);
    expect(html).not.toContain('finance-chart'); expect(html).not.toContain('128,640'); expect(html).not.toContain('MicaVoice');
    expect(JSON.stringify(data.state)).toBe(before);
  });
  it('respects explicit hiding and keeps the remaining order in both densities', () => {
    data.state=emptyMeeting(); preferences.modules.finance=false;
    for(const compact of [false,true]) {
      preferences.compact=compact;
      expect(order(render(XiaoyiOverview))).toEqual(moduleOrder.filter(id=>id!=='finance'));
    }
  });
  it('has one compact summary per enabled domain without decorative empty charts', () => {
    data.state=emptyMeeting(); preferences.compact=true; const html=render(XiaoyiOverview);
    expect(order(html)).toEqual(moduleOrder); expect(html.match(/class="xy-compact-summary"/g)).toHaveLength(6);
    expect(html).not.toContain('hub-context'); expect(html).not.toContain('finance-chart');
  });
  it.each(['following','work','finance','life','agenda','activity'])('opens an informative empty %s detail', route => {
    data.state=emptyMeeting(); useXNavigation.setState({stack:[route]});const html=render(DetailLayer);
    expect(html).toMatch(/当前没有|暂无接下来|有任务开始/);
    if(['following','work','finance','life'].includes(route))expect(html).toContain('定制此屏');
    if(route==='agenda')expect(html).toContain('打开日历');
  });
  it('does not label an unclassified family proposal as work', () => {
    data.state=structuredClone(meeting.stages[2].state) as unknown as PhoneState;
    data.state.briefings=[]; data.state.proposals=data.state.proposals.slice(0,1);
    data.state.notifications=data.state.notifications.filter(n=>n.id===data.state!.proposals[0].sourceNotificationId);
    data.state.notifications.forEach(n=>{n.appId='wechat';n.title='妈妈';n.body='今晚回家吃饭吗？';});
    const html=render(XiaoyiOverview),work=html.match(/<article data-domain="work"[\s\S]*?<\/article>/)?.[0];
    expect(work).toContain('data-content-state="empty"');expect(work).toContain('暂无待跟进事项');
    expect(html).toContain('1 待确认');
  });
  it('retains linked work proposals and Luma data without changing module positions', () => {
    data.state=structuredClone(meeting.stages[2].state) as unknown as PhoneState;
    expect(render(XiaoyiOverview).match(/<article data-domain="work"[\s\S]*?<\/article>/)?.[0]).toContain('data-content-state="current"');
    data.state=structuredClone(world.stages[7].state) as unknown as PhoneState;
    const before=JSON.stringify(data.state),html=render(XiaoyiOverview);
    expect(order(html)).toEqual(moduleOrder);expect(html).toContain('finance-chart');expect(html).toContain('MicaVoice');
    expect(JSON.stringify(data.state)).toBe(before);
  });
  it('treats a current empty news list as empty, not expired history', () => {
    data.state=structuredClone(world.stages[0].state) as unknown as PhoneState;
    const news=data.state.observations!.find(o=>o.kind==='news')!;
    if(news.kind==='news')news.data.lists=[];
    for(const compact of [false,true]) {
      preferences.compact=compact;
      const section=render(XiaoyiOverview).match(/<article data-domain="following"[\s\S]*?<\/article>/)?.[0];
      expect(section).toContain('data-content-state="empty"');expect(section).toContain('暂无关注更新');expect(section).not.toContain('查看历史');
    }
    useXNavigation.setState({stack:['following']});expect(render(DetailLayer)).toContain('当前没有可用的关注资讯');
  });
});


describe('notification processing details and accumulated Now',()=>{
 const prepare=()=>{
  const s=structuredClone(meeting.stages[0].state) as unknown as PhoneState;
  s.notifications=[{id:'rain',appId:'weather',title:'雨天',body:'带伞',timestamp:s.time},{id:'parcel',appId:'sms',title:'快递',body:'取件',timestamp:s.time},{id:'ads',appId:'bilibili',title:'抽奖',body:'直播',timestamp:s.time}];
  s.proposals=[];s.briefings=['rain','parcel'].map((key,index)=>({key,version:1,domain:'life',title:key+'事项',conclusion:key+'结论',basis:key+'依据详情',next:key+'下一步',updatedAt:s.time+index,validUntil:s.time+600000,stale:false,sources:[{kind:'notification',id:key}]}));
  data.state=s;return s;
 };
 it('shows both informational subjects in folded and expanded Now without any Allow',()=>{
  prepare();
  for(const expanded of [false,true]){
   expandedState.value=expanded;const html=render(XiaoyiNotifications);
   expect([...html.matchAll(/data-now-briefing="([^"]+)"/g)].map(m=>m[1])).toEqual(['parcel','rain']);
   expect(html).toContain('查看处理详情');expect(html).not.toContain('xy-now-allow');
   expect(html.match(/xy-source-insight/g)?.length).toBe(2);
  }
 });
 it('routes later informational notifications and pending action sources into their details',()=>{
  const s=prepare();
  const card=NotificationSource({note:{...s.notifications[1],read:false,importance:'default',autoCancel:false}});
  card.props.onClick();expect(nav.stack.at(-1)).toBe('notification:parcel');
  useXNavigation.setState({stack:[]});
  s.proposals=[{id:'p1',sourceNotificationId:'ads',status:'pending'}] as PhoneState['proposals'];
  const pending=NotificationSource({note:{...s.notifications[2],read:false,importance:'default',autoCancel:false}});
  pending.props.onClick();expect(nav.stack.at(-1)).toBe('notification:ads');
 });
 it('opens complete Agent conclusions, basis, next steps and exact source on a notification detail',()=>{
  prepare();useXNavigation.setState({stack:['notification:parcel']});
  const html=render(DetailLayer);
  for(const text of ['parcel结论','parcel依据详情','parcel下一步','取件'])expect(html).toContain(text);
  expect(html).not.toContain('rain结论');
  useXNavigation.setState({stack:['briefing:rain']});expect(render(DetailLayer)).toContain('rain依据详情');
 });
});
