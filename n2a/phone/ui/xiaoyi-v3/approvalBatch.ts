import type {PhoneState,Proposal} from '../../../shared/types';
import {proposalActions} from '../../mobile/actionPresentation';
import {draftKey} from '../state';
export type Edits=Record<string,Record<number,string>>;
export type Selections=Record<string,string>;
export type ApprovalIntent={id:string;version:number;optionId?:string;messageEdits?:Record<number,string>;fingerprint:string};
export const pendingNow=(state:PhoneState)=>state.proposals.filter(p=>p.status==='pending'&&!p.notificationDismissed&&(p.actions.length>0||p.options?.some(o=>o.actions.length)));
export function approvalIntent(p:Proposal,state:PhoneState,drafts:Edits,selections:Selections):ApprovalIntent|undefined{
  const key=draftKey(p.id,p.version),option=selections[key]??p.selectedOptionId,edits=drafts[key],actions=proposalActions(p,option);
  if(p.status!=='pending'||p.needsReview||!actions.length||(p.options?.length&&!p.options.some(o=>o.id===option)))return;
  if(edits&&(state.uiCapabilities?.messageBodyEdits!==1||Object.entries(edits).some(([i,value])=>!value.trim()||!['wechat.messages.send','email.messages.reply','feishu.messages.send'].includes(actions[Number(i)]?.method))))return;
  const messageEdits=edits?Object.fromEntries(Object.entries(edits).sort(([a],[b])=>Number(a)-Number(b))):undefined;
  const optionId=p.options?.length?option:undefined;
  return {id:p.id,version:p.version,...(optionId?{optionId}:{}),...(messageEdits?{messageEdits}:{}),fingerprint:JSON.stringify({actions,optionId,messageEdits,actionRequest:p.actionRequest})};
}
export async function executeApprovalBatch(runId:string,intents:ApprovalIntent[],io:{
  current:()=>{state:PhoneState|null;decidable:boolean;pending:boolean;drafts:Edits;selections:Selections};
  submit:(params:Record<string,unknown>)=>Promise<unknown>;completed:(intent:ApprovalIntent)=>void;
}){
  let completed=0;
  const stopped=(reason:string)=>({completed,total:intents.length,reason});
  for(const intent of intents){
    const live=io.current(),state=live.state;
    if(!state||state.runId!==runId||state.readOnly||!live.decidable||live.pending)return stopped('unavailable');
    if(pendingNow(state).some(p=>!intents.some(i=>i.id===p.id)))return stopped('changed');
    const proposal=state.proposals.find(p=>p.id===intent.id);
    const current=proposal&&approvalIntent(proposal,state,live.drafts,live.selections);
    if(!current||current.version!==intent.version||current.fingerprint!==intent.fingerprint)return stopped('changed');
    try{
      await io.submit({id:intent.id,expectedVersion:intent.version,decision:'approve',...(intent.optionId?{optionId:intent.optionId}:{}),...(intent.messageEdits?{messageEdits:intent.messageEdits}:{})});
    }catch{return stopped('unknown');}
    const after=io.current().state;
    if(!after||after.runId!==runId)return stopped('unknown');
    const result=after.proposals.find(p=>p.id===intent.id);
    if(result?.status!=='executed')return stopped(result?.status==='failed'?'failed':'unknown');
    completed++;io.completed(intent);
  }
  return stopped('complete');
}
