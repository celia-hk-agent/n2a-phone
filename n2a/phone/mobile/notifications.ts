import {create} from 'zustand';
import type {OSNotification,OSNotificationSnapshot,AppId} from '../../os/types';
import type {PhoneState} from '../../shared/types';
import {call,useBridge} from './bridge';
import {strings as s} from '../../shared/res/phoneStrings';
import xiaoyi from '../../shared/assets/xiaoyi.png';
import {groupNotifications} from '../../os/utils/groupNotifications';
const store=create<OSNotificationSnapshot>(()=>({items:[],unreadCount:0}));
const listeners=new Set<(item:OSNotification)=>void>();
let lastRun:string|undefined;
let known=new Set<string>();
export function projectNotifications(state:PhoneState,approvingId?:string):OSNotification[] {
  const pending=state.proposals.filter(p=>p.status==='pending'&&!p.notificationDismissed&&p.id!==approvingId);
  // A pending suggestion retains its real App context even if the Agent dismissed
  // the push, or a previous proposal sharing that source has already completed.
  const attachedSources=new Set(pending.map(p=>p.sourceNotificationId));
  // The Agent may dismiss the push before submitting its suggestion. Retain
  // its source throughout that queued/running notification turn as well.
  const processingSources=new Set((state.turns??[]).filter(t=>!state.readOnly&&['queued','running'].includes(t.status)).map(t=>t.notificationId));
  const hiddenSources=new Set(state.proposals.filter(p=>p.notificationDismissed||p.decision==='approve'||['executing','executed','failed'].includes(p.status)||p.id===approvingId).map(p=>p.sourceNotificationId));
  const items:OSNotification[]=state.notifications.filter(n=>(!n.dismissed||attachedSources.has(n.id)||processingSources.has(n.id))&&!['curated','news_digest'].includes(n.kind)&&(!hiddenSources.has(n.id)||attachedSources.has(n.id))&&(n.appId!=='assistant'||n.kind==='update'||n.kind==='result'&&(n.attention||n.body==='failed'))).map(n=>({
    ...n,appId:n.appId==='assistant'?undefined:n.appId,read:!!n.read,importance:'default',autoCancel:false,
    route:n.route??(n.appId==='wechat'&&n.wxid?'/chat/'+encodeURIComponent(n.wxid):n.appId==='email'&&n.sourceMessageId?'/message/'+encodeURIComponent(n.sourceMessageId):undefined),
    body:n.kind==='result'&&n.body==='failed'?s.executionAttention:n.body,
    ...(n.appId==='assistant'?{title:n.kind==='update'?n.title:s.attention,iconUrl:xiaoyi,...(n.proposalId?{approvalId:n.proposalId}:{})}:{}),
  }));
  for(const p of pending.sort((a,b)=>(a.sequence??0)-(b.sequence??0))){
    const confirmation=[...state.notifications].reverse().find(n=>n.kind==='confirmation'&&n.proposalId===p.id&&!n.dismissed);
    items.push({
      id:confirmation?.id??'n2a-proposal-'+p.id,approvalId:p.id,title:confirmation?s.confirmationNeeded:s.suggestion,body:p.recommendation,
      timestamp:confirmation?.timestamp??p.createdAt??state.time,read:confirmation?.read??false,importance:'high',autoCancel:false,
      ...(confirmation?{iconUrl:xiaoyi}:{}),
    });
  }
  // The service appends in arrival order; Android-style surfaces show newest
  // first. Reverse before the stable sort so equal simulated times also put
  // the later arrival first. Source-linked proposals are grouped by the OS.
  return items.reverse().sort((a,b)=>b.timestamp-a.timestamp);
}
export function syncNotifications(state:PhoneState){
  const items=projectNotifications(state,useBridge.getState().approvingId);
  const changedRun=lastRun!==state.runId;
  const groups=groupNotifications(items,state.proposals);
  store.setState({items,unreadCount:groups.filter(g=>!g.notification.read||g.approvals.some(n=>!n.read)).length});
  // Heads-up delivery still follows chronological order within a polling batch.
  const confirmations=new Set(state.notifications.filter(n=>n.kind==='confirmation'&&!n.dismissed).map(n=>n.id));
  const dismissedSources=new Set(state.notifications.filter(n=>n.dismissed).map(n=>n.id));
  if(!changedRun&&!state.readOnly)for(const item of [...items].reverse())if(!known.has(item.id)&&!dismissedSources.has(item.id)&&(!item.approvalId||confirmations.has(item.id)||state.proposals.some(p=>p.id===item.approvalId&&p.status==='failed')))listeners.forEach(fn=>fn(item));
  if(changedRun)known=new Set(items.map(n=>n.id));else for(const item of items)known.add(item.id);
  lastRun=state.runId;
}
useBridge.subscribe((next,previous)=>{if(next.approvingId!==previous.approvingId&&next.state)syncNotifications(next.state);});
function mutate(method:string,id:string){
  if(!useBridge.getState().writable||id.startsWith('n2a-proposal-'))return;
  void call(method,{id}).catch(()=>{});
}
export const NotificationService={
  getState:store.getState,
  subscribe:(fn:(s:OSNotificationSnapshot)=>void)=>{fn(store.getState());return store.subscribe(fn);},
  onPush:(fn:(n:OSNotification)=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};},
  push:(input:Partial<OSNotification>&Pick<OSNotification,'title'>)=>({...input,id:input.id??'',timestamp:input.timestamp??0,read:!!input.read} as OSNotification),
  update:(_id:string,_patch:Partial<OSNotification>)=>{},
  markRead:(id:string,_read=true)=>mutate('notifications.markRead',id),
  dismiss:(id:string)=>mutate('notifications.dismiss',id),
  async clearAll(){for(const item of store.getState().items)if(!item.approvalId&&useBridge.getState().writable){try{await call('notifications.dismiss',{id:item.id});}catch{break;}}},
  clearForApp:(_appId:AppId)=>{},
  dismissByRoute:(_appId:AppId,_route:string)=>{},
};
export default NotificationService;
