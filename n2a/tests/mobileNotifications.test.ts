import {describe,expect,it} from 'vitest';
import {NotificationService,projectNotifications,syncNotifications} from '../phone/mobile/notifications';
import {groupNotifications} from '../os/utils/groupNotifications';
import type {PhoneState} from '../shared/types';
import {useBridge} from '../phone/mobile/bridge';

function snapshot(runId='test'):PhoneState {
  return {runId,time:100,notifications:[
    {id:'wx',appId:'wechat',title:'张伟',body:'会议邀请',kind:'incoming',timestamp:90,wxid:'wxid_peer'},
    {id:'mail',appId:'email',title:'项目组',body:'资料',kind:'incoming',timestamp:91,sourceMessageId:'mail-1'},
    {id:'hidden',appId:'wechat',title:'旧消息',body:'',kind:'incoming',timestamp:80,dismissed:true},
  ],proposals:[
    {id:'p1',sourceNotificationId:'wx',sequence:1,createdAt:92,status:'pending',recommendation:'确认时间'},
    {id:'p2',sourceNotificationId:'',sequence:2,createdAt:93,status:'pending',recommendation:'直接对话建议'},
  ]} as PhoneState;
}
describe('original OS notification adapter',()=>{
  it('retains the same source from queuing through Agent dismissal and suggestion delivery',()=>{
    const state=snapshot('processing-source'),p=state.proposals[0];state.proposals=[];
    state.turns=[{id:'turn-1',inputId:'input-1',eventId:'event-1',notificationId:'wx',status:'queued'}];
    const visible=()=>groupNotifications(projectNotifications(state),state.proposals).find(g=>g.notification.id==='wx');
    expect(visible()?.notification.body).toBe('会议邀请');
    state.turns[0].status='running';state.notifications[0].dismissed=true;
    expect(visible()?.notification.body).toBe('会议邀请');
    expect(projectNotifications(JSON.parse(JSON.stringify(state))).some(n=>n.id==='wx')).toBe(true);
    state.proposals.push(p);
    expect(visible()?.approvals.map(n=>n.approvalId)).toEqual(['p1']);
    state.turns[0].status='finished';
    expect(visible()?.approvals.map(n=>n.approvalId)).toEqual(['p1']);
    state.proposals[0].status='executed';
    expect(visible()).toBeUndefined();
  });
  it('preserves explicit card-command and approval removal even while an original turn is running',()=>{
    const state=snapshot();state.turns=[{id:'turn-1',inputId:'input-1',eventId:'event-1',notificationId:'wx',status:'running'}];
    state.proposals[0].notificationDismissed=true;state.notifications[0].dismissed=true;
    expect(projectNotifications(state).some(n=>n.id==='wx'||n.approvalId==='p1')).toBe(false);
    state.proposals[0].notificationDismissed=false;
    expect(projectNotifications(state,'p1').some(n=>n.id==='wx'||n.approvalId==='p1')).toBe(false);
  });
  it('does not resurrect dismissed sources after processing ends or from a stale archived turn',()=>{
    const state=snapshot();state.proposals=[];state.notifications[0].dismissed=true;
    state.turns=[{id:'turn-1',inputId:'input-1',eventId:'event-1',notificationId:'wx',status:'finished'}];
    expect(projectNotifications(state).some(n=>n.id==='wx')).toBe(false);
    state.turns[0].status='running';state.readOnly=true;
    expect(projectNotifications(state).some(n=>n.id==='wx')).toBe(false);
  });
  it('puts new notifications first, including equal times, while keeping approvals with their source',()=>{
    const state=snapshot(),before=JSON.stringify(state);
    const groups=groupNotifications(projectNotifications(state),state.proposals);
    expect(groups.map(g=>g.notification.id)).toEqual(['n2a-proposal-p2','mail','wx']);
    expect(groups[2].approvals.map(a=>a.approvalId)).toEqual(['p1']);
    expect(JSON.stringify(state)).toBe(before);
    state.notifications.push({id:'same-time-newer',appId:'email',kind:'incoming',title:'新邮件',body:'',timestamp:91});
    expect(groupNotifications(projectNotifications(state),state.proposals).map(g=>g.notification.id))
      .toEqual(['n2a-proposal-p2','same-time-newer','mail','wx']);
  });
  it('hides a submitted command card until the service publishes a completed draft for confirmation',()=>{
    const state=snapshot();state.proposals[0].notificationDismissed=true;
    expect(projectNotifications(state).map(n=>n.id)).toEqual(['n2a-proposal-p2','mail']);
    expect(state.proposals[0].status).toBe('pending');
    state.proposals[0].version=2;state.proposals[0].recommendation='已修改草稿';
    state.notifications.push({id:'failure',appId:'assistant',kind:'result',title:'需留意',body:'异常',attention:true,timestamp:102});
    state.notifications.push({id:'new-incoming',appId:'wechat',kind:'incoming',title:'张伟',body:'新的消息',timestamp:103});
    const refreshed=JSON.parse(JSON.stringify(state));
    expect(projectNotifications(refreshed).map(n=>n.id)).toEqual(['new-incoming','failure','n2a-proposal-p2','mail']);
    refreshed.proposals[0].notificationDismissed=false;
    refreshed.notifications[0].dismissed=true;
    refreshed.notifications.push({id:'confirm-1',appId:'assistant',kind:'confirmation',title:'需要你确认',body:'已修改草稿',proposalId:'p1',timestamp:104,attention:true});
    const items=projectNotifications(refreshed);
    expect(items[0]).toMatchObject({id:'confirm-1',approvalId:'p1',timestamp:104});
    expect(items.filter(n=>n.approvalId==='p1')).toHaveLength(1);
    expect(items.some(n=>n.id==='wx')).toBe(true);
    const context=groupNotifications(items,refreshed.proposals).find(g=>g.notification.id==='wx');
    expect(context?.approvals.map(n=>n.id)).toEqual(['confirm-1']);
    expect(groupNotifications(items,refreshed.proposals).some(g=>g.notification.id==='confirm-1')).toBe(false);
    refreshed.proposals[0].status='executed';
    expect(projectNotifications(refreshed).some(n=>n.id==='confirm-1')).toBe(false);
  });
  it('keeps the original message above a pending suggestion when the Agent dismissed its push',()=>{
    const state=snapshot(),source=state.notifications[0];source.dismissed=true;source.read=true;
    const before=JSON.stringify(state),items=projectNotifications(state);
    const group=groupNotifications(items,state.proposals).find(g=>g.notification.id==='wx');
    expect(group?.notification).toMatchObject({body:'会议邀请',route:'/chat/wxid_peer',read:true});
    expect(group?.approvals.map(n=>n.approvalId)).toEqual(['p1']);
    expect(JSON.stringify(state)).toBe(before);
    state.proposals[0].status='executed';
    expect(projectNotifications(state).some(n=>n.id==='wx'||n.approvalId==='p1')).toBe(false);
  });
  it('does not let a historical proposal hide the source of a new pending suggestion',()=>{
    const state=snapshot();state.notifications[0].dismissed=true;
    state.proposals.push({...state.proposals[0],id:'old-p1',status:'executed',decision:'approve',notificationDismissed:true});
    const groups=groupNotifications(projectNotifications(state),state.proposals);
    expect(groups.find(g=>g.notification.id==='wx')?.approvals.map(n=>n.approvalId)).toEqual(['p1']);
    state.proposals[0].notificationDismissed=true;
    expect(projectNotifications(state).some(n=>n.id==='wx'||n.approvalId==='p1')).toBe(false);
  });
  it('does not push a dismissed source again when restoring it as suggestion context',()=>{
    const state=snapshot('restored-context');state.notifications[0].dismissed=true;state.proposals=[];
    syncNotifications(state);
    const received:string[]=[],unsubscribe=NotificationService.onPush(n=>received.push(n.id));
    try{
      state.proposals=snapshot().proposals;syncNotifications(state);syncNotifications(state);
      expect(NotificationService.getState().items.some(n=>n.id==='wx')).toBe(true);
      expect(received).toEqual([]);
    }finally{unsubscribe();}
  });
  it('alerts once for each fresh confirmation, without reopening the original push or replaying on polling',()=>{
    const state=snapshot('command-confirmation'),received:string[]=[],unsubscribe=NotificationService.onPush(n=>received.push(n.id));
    try{
      syncNotifications(state);
      state.proposals[0].notificationDismissed=true;state.notifications[0].dismissed=true;syncNotifications(state);
      state.proposals[0].version=2;state.proposals[0].notificationDismissed=false;
      state.notifications.push({id:'confirm-1',appId:'assistant',kind:'confirmation',title:'需要你确认',body:'新草稿',proposalId:'p1',timestamp:110,attention:true});
      syncNotifications(state);syncNotifications(state);
      expect(received).toEqual(['confirm-1']);
      expect(NotificationService.getState().items.filter(n=>n.approvalId==='p1')).toHaveLength(1);
      state.proposals[0].notificationDismissed=true;state.notifications.at(-1)!.dismissed=true;syncNotifications(state);
      state.proposals[0].notificationDismissed=false;state.proposals[0].version=3;
      state.notifications.push({id:'confirm-2',appId:'assistant',kind:'confirmation',title:'需要你确认',body:'最终草稿',proposalId:'p1',timestamp:120,attention:true});
      syncNotifications(state);syncNotifications(state);
      expect(received).toEqual(['confirm-1','confirm-2']);
      expect(NotificationService.getState().items.filter(n=>n.approvalId==='p1').map(n=>n.id)).toEqual(['confirm-2']);
      state.readOnly=true;syncNotifications(state);
      expect(received).toEqual(['confirm-1','confirm-2']);
    }finally{unsubscribe();}
  });
  it('keeps replies and normal completion notices out of the notification center, including archived runs',()=>{
    const state=snapshot();
    state.notifications.push({id:'reply',appId:'assistant',title:'小艺回复',body:'项目背景\n\n正式议程稍后发送。',kind:'reply',timestamp:100});
    state.notifications.push({id:'literal',appId:'assistant',title:'小艺回复',body:'executed',kind:'reply',timestamp:101});
    state.notifications.push({id:'result',appId:'assistant',title:'小艺助手',body:'executed',kind:'result',timestamp:102});
    state.notifications.push({id:'digest',appId:'bilibili',title:'精选',body:'新闻',kind:'curated',timestamp:102});
    state.readOnly=true;
    const items=projectNotifications(state);
    expect(items.some(n=>['reply','literal','result','digest'].includes(n.id))).toBe(false);
  });
  it('removes approved source and proposal together, rolls back optimistic hiding, and keeps failure alerts',()=>{
    const state=snapshot();
    expect(projectNotifications(state,'p1').some(n=>n.id==='wx'||n.approvalId==='p1')).toBe(false);
    expect(projectNotifications(state).some(n=>n.id==='wx')).toBe(true);
    state.proposals[0].status='executed';
    expect(projectNotifications(state).some(n=>n.id==='wx'||n.approvalId==='p1')).toBe(false);
    state.proposals[0].status='failed';
    state.notifications.push({id:'failure',appId:'assistant',title:'异常',body:'failed',kind:'result',timestamp:101,proposalId:'p1'});
    expect(projectNotifications(state).find(n=>n.id==='failure')?.approvalId).toBe('p1');
  });
  it('routes to the original App pages and keeps proposals beside their source',()=>{
    const state=snapshot(),before=JSON.stringify(state),items=projectNotifications(state);
    expect(items.find(n=>n.id==='wx')?.route).toBe('/chat/wxid_peer');
    expect(items.find(n=>n.id==='mail')?.route).toBe('/message/mail-1');
    expect(items.some(n=>n.id==='hidden')).toBe(false);
    const groups=groupNotifications(items,state.proposals);
    expect(groups.find(g=>g.notification.id==='wx')?.approvals.map(n=>n.approvalId)).toEqual(['p1']);
    expect(groups.find(g=>g.notification.approvalId==='p2')?.approvals).toEqual([]);
    expect(JSON.stringify(state)).toBe(before);
  });
  it('counts a source notification and its attached suggestion as one unread item',()=>{
    syncNotifications(snapshot('grouped-unread'));
    expect(NotificationService.getState().unreadCount).toBe(3);
  });
  it('restores a failed approval submission without replaying the original heads-up',()=>{
    const state=snapshot('approval-rollback');syncNotifications(state);
    const received:string[]=[],unsubscribe=NotificationService.onPush(n=>received.push(n.id));
    const previous=useBridge.getState();
    try{
      useBridge.setState({state,approvingId:'p1'});
      expect(NotificationService.getState().items.some(n=>n.id==='wx')).toBe(false);
      useBridge.setState({approvingId:undefined});
      expect(NotificationService.getState().items.some(n=>n.id==='wx')).toBe(true);
      expect(received).toEqual([]);
    }finally{unsubscribe();useBridge.setState(previous);}
  });
  it('only shows heads-up for new live notifications, never polling or archived runs',()=>{
    const received:string[]=[],unsubscribe=NotificationService.onPush(n=>received.push(n.id));
    try{
      const state=snapshot('heads-up');syncNotifications(state);syncNotifications(state);
      expect(received).toEqual([]);
      state.notifications.push({id:'new',appId:'wechat',title:'李娜',body:'消息',kind:'incoming',timestamp:100});
      syncNotifications(state);syncNotifications(state);
      expect(received).toEqual(['new']);
      state.proposals[0].recommendation='修改建议';syncNotifications(state);
      expect(received).toEqual(['new']);
      syncNotifications(snapshot('another-run'));
      const archived=snapshot('archive');archived.readOnly=true;syncNotifications(archived);
      archived.notifications.push({id:'archived',appId:'email',title:'旧邮件',body:'',kind:'incoming',timestamp:100});syncNotifications(archived);
      expect(received).toEqual(['new']);
    }finally{unsubscribe();}
  });
});

it('shows an explicit owner update with its own title while ordinary completion stays quiet',()=>{
  const state=snapshot('owner-update');state.proposals=[];
  state.notifications.push({id:'owner',appId:'assistant',kind:'update',title:'退款已核验',body:'3600元已到账',timestamp:100});
  state.notifications.push({id:'ordinary',appId:'assistant',kind:'result',title:'完成',body:'普通结束',timestamp:100});
  const rows=projectNotifications(state);
  expect(rows.find(n=>n.id==='owner')?.title).toBe('退款已核验');
  expect(rows.some(n=>n.id==='ordinary')).toBe(false);
  const pushed:string[]=[];const unsubscribe=NotificationService.onPush(n=>pushed.push(n.id));
  syncNotifications({...state,notifications:state.notifications.filter(n=>n.id!=='owner')});
  syncNotifications(state);syncNotifications(state);unsubscribe();
  expect(pushed.filter(id=>id==='owner')).toHaveLength(1);
});
