import {feishuChats} from './model';
import type {Action, PhoneState, Proposal} from '../../../shared/types';
import {presentAction} from '../../mobile/actionPresentation';
import * as TimeService from '../../../os/TimeService';
import type {decisionZh} from './res/decision';
import {shortActionRequest} from './actionRequest';

type Copy = typeof decisionZh;
type Format = {date:(ts:number)=>string; time:(ts:number)=>string};
export type DecisionPreview = {title:string; displayTitle?:string; appId?:string; body:string; request:string; quick:boolean; message:boolean; count:number};
const text = (v:unknown) => typeof v==='string'?v:'';

/** The request describes intent; exact parameters and draft remain available in details. */
export function decisionPreview(p:Proposal,state:PhoneState,c:Copy,f:Format,edits?:Record<number,string>,optionId?:string):DecisionPreview {
  const selected=p.options?.find(o=>o.id===(optionId??p.selectedOptionId));
  if(p.options?.length&&!selected)return {title:c.decisionChoose,body:c.decisionOptions.replace('{count}',String(p.options.length)),request:c.requestChoose,quick:false,message:false,count:0};
  const actions=selected?.actions??p.actions;
  if(!actions.length)return {title:c.decisionEmpty,body:'',request:c.decisionEmpty,quick:false,message:false,count:0};
  const request=shortActionRequest(p.actionRequest);
  const parts=actions.map((a,i)=>decisionActionPreview(a,state,c,f,edits?.[i]));
  const edited=edits!==undefined&&Object.keys(edits).length>0;
  if(parts.length>1)return {title:parts.map(a=>a.title).join(' · '),body:c.decisionPlan.replace('{count}',String(parts.length))+' · '+c.decisionReview,request:edited?c.requestEdited:c.requestPlan,quick:false,message:false,count:parts.length};
  const one=parts[0];
  // An option or local edit has a different scope from the model's proposal-level request.
  // Missing/oversized legacy metadata is disclosed, never synthesized from message keywords.
  return {...one,count:1,request:edited?c.requestEdited:p.options?.length?c.requestPlan:request??one.request,
    quick:one.quick&&!!request&&!edited&&!p.options?.length&&!p.needsReview};
}

export function decisionActionPreview(a:Action,state:PhoneState,c:Copy,f:Format,edit?:string):Omit<DecisionPreview,'count'> {
  const p=a.params;
  let name='',target='',channel='',appId='',body='',message=false;
  if(a.method==='wechat.messages.send'){
    target=text(p.wxid);name=state.contacts.find(t=>t.wxid===p.wxid)?.name??'';channel=c.decisionWechat;appId='wechat';body=edit??text(p.content);message=true;
  } else if(a.method==='email.messages.reply'){
    const mail=state.emails.find(t=>t.id===p.id);target=mail?.from||text(p.id);name=mail?.fromName||mail?.from||'';channel=c.decisionEmail;appId='email';body=edit??text(p.body);message=true;
  } else if(a.method==='feishu.messages.send'){
    target=text(p.chatId);name=feishuChats(state).find(t=>t.id===p.chatId)?.title??'';channel=c.decisionFeishu;appId='feishu';body=edit??text(p.content);message=true;
  }
  if(message){
    const displayTitle=(a.method==='feishu.messages.send'?c.decisionSendTo:c.decisionReplyTo).replace('{name}',name||target||c.decisionMissing);
    const title=displayTitle+' · '+channel;
    // Eligibility here is structural. Proposal-level intent, edits and review gates are checked above.
    return {title,displayTitle,appId,body,request:c.requestReply,quick:!!name&&!!body.trim(),message:true};
  }
  if(a.method==='calendar.events.update'){
    const event=state.calendarEvents?.find(e=>e.id===p.id),patch=p.patch as Record<string,unknown>|undefined;
    if(event&&patch&&Object.keys(patch).length&&Object.keys(patch).every(k=>['startAt','endAt'].includes(k))){
      const start=patch.startAt?TimeService.parseToTimestamp(text(patch.startAt)):event.startTs;
      const end=patch.endAt?TimeService.parseToTimestamp(text(patch.endAt)):event.endTs;
      if(Number.isFinite(start)&&Number.isFinite(end)&&end>start){
        const range=(s:number,e:number)=>f.date(s)+' '+f.time(s)+'–'+(f.date(e)===f.date(s)?'':f.date(e)+' ')+f.time(e);
        return {title:c.decisionMove.replace('{name}',event.title),body:range(event.startTs,event.endTs)+' → '+range(start,end),request:c.requestCalendar,quick:false,message:false};
      }
    }
    return {title:c.decisionCalendar,body:c.decisionReview,request:c.requestCalendar,quick:false,message:false};
  }
  // Other operations retain the full existing action preview in details; no one-line authorization by guessed summary.
  const preview=presentAction(a,state);
  return {title:preview.label,body:c.decisionReview,request:c.requestPlan,quick:false,message:false};
}

/** A source-row allow must refer to the same visible recipient as that notification. */
export function requestMatchesSource(p:Proposal,state:PhoneState):boolean {
  if(p.actions.length!==1||p.options?.length)return false;
  const a=p.actions[0],n=state.notifications.find(n=>n.id===p.sourceNotificationId);
  if(!n)return false;
  return a.method==='wechat.messages.send'?n.appId==='wechat'&&!!n.wxid&&n.wxid===a.params.wxid:
    a.method==='feishu.messages.send'?n.appId==='feishu'&&!!n.chatId&&n.chatId===a.params.chatId:
    a.method==='email.messages.reply'?n.appId==='email'&&!!n.sourceMessageId&&n.sourceMessageId===a.params.id:false;
}
