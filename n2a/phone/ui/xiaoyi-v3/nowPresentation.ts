import { presentationFacts } from "../freshness";
import {feishuChats} from './model';
import type {PhoneState, Proposal} from '../../../shared/types';
import {proposalActions} from '../../mobile/actionPresentation';
import type {DecisionPreview} from './decisionPresentation';
import type {decisionZh} from './res/decision';

/** Source-backed matter context, distinct from the short action request below it. */
export function nowPresentation(p:Proposal,state:PhoneState,preview:DecisionPreview,c:typeof decisionZh,option?:string){
  const actions=proposalActions(p,option), action=actions.length===1?actions[0]:undefined;
  const params=action?.params??{};
  const sourceMatches=(n:PhoneState['notifications'][number])=>
    action?.method==='wechat.messages.send'?n.appId==='wechat'&&n.wxid===params.wxid:
    action?.method==='feishu.messages.send'?n.appId==='feishu'&&n.chatId===params.chatId:
    action?.method==='email.messages.reply'?n.appId==='email'&&n.sourceMessageId===params.id:false;
  const original=state.notifications.find(n=>n.id===p.sourceNotificationId&&sourceMatches(n));
  const current=p.updatedByEventId
    ?state.notifications.filter(n=>n.eventId===p.updatedByEventId&&sourceMatches(n)).sort((a,b)=>b.timestamp-a.timestamp)[0]
    :original;
  const brief=presentationFacts(state).briefings.current.filter(b=>b.sources.some(s=>s.kind==='proposal'&&s.id===p.id)&&(!current||b.updatedAt>=current.timestamp)).sort((a,b)=>b.updatedAt-a.updatedAt)[0];
  const mail=action?.method==='email.messages.reply'?state.emails.find(e=>e.id===params.id):undefined;
  const calendar=action?.method.startsWith('calendar.events.')?state.calendarEvents?.find(e=>e.id===params.id):undefined;
  const recipient=action?.method==='wechat.messages.send'?state.contacts.find(t=>t.wxid===params.wxid)?.name:
    action?.method==='feishu.messages.send'?feishuChats(state).find(t=>t.id===params.chatId)?.title:mail?.fromName||mail?.from;
  // Semantic titles come from source-linked Agent briefings. Legacy fallbacks are
  // short excerpts, never subject + body concatenations or fabricated summaries.
  const clean=(value:string)=>value.replace(/\s+/g,' ').trim();
  const excerpt=(value:string)=>clean(value.split(/[\n。！？!?]/u)[0]??'');
  const compact=(value:string)=>{
    const text=clean(value),chars=Array.from(text),limit=/[\u3400-\u9fff]/u.test(text)?24:56;
    return chars.length>limit?chars.slice(0,limit-1).join('')+'…':text;
  };
  const topic=brief?.title||calendar?.title||(p.updatedByEventId?current&&excerpt(current.body):mail?.subject||current&&excerpt(current.body));
  const title=topic?[recipient,compact(topic)].filter(Boolean).join(' · '):[recipient,compact(p.summary||(!recipient&&(preview.displayTitle||preview.title))||'')].filter(Boolean).join(' · ');
  // Keep the full draft in shared details; never shorten it into a fabricated intent.
  const body=preview.request;
  return {title,body,appId:preview.appId??(calendar?'calendar':undefined),quick:preview.quick};
}
