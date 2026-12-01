import {create} from 'zustand';
import type {PhoneState,UserMessageReceipt} from '../../shared/types';

export type MessageMethod='user.message.send'|'user.message.submit';
export type OutgoingMessage={key:string;runId:string;method:MessageMethod;params:Record<string,unknown>;content:string;status:'sending'|'sent'|'unconfirmed';inputId?:string;turnId?:string};
export type ConversationMessage={id:string;role:'user'|'assistant';content:string;outgoing?:OutgoingMessage};
export const useOutgoingMessages=create<{messages:OutgoingMessage[]}>(()=>({messages:[]}));
export const outgoingKey=(runId:string,method:MessageMethod,params:Record<string,unknown>)=>`${runId}:${method}:${params.id??params.requestId}`;

/** Local delivery feedback only: never inserts an input or turn into phone state. */
export async function deliverMessage(runId:string,method:MessageMethod,params:Record<string,unknown>,transmit:(method:string,params:Record<string,unknown>)=>Promise<UserMessageReceipt|undefined>){
  const key=outgoingKey(runId,method,params);
  const previous=useOutgoingMessages.getState().messages.find(m=>m.key===key);
  if(previous?.status==='sending'||previous?.status==='sent')return;
  const update=(patch:Partial<OutgoingMessage>)=>useOutgoingMessages.setState(current=>({messages:current.messages.map(m=>m.key===key?{...m,...patch}:m)}));
  const message:OutgoingMessage={key,runId,method,params:{...params},content:String(params.content),status:'sending'};
  useOutgoingMessages.setState(current=>({messages:previous?current.messages.map(m=>m.key===key?message:m):[...current.messages,message]}));
  try{
    const receipt=await transmit(method,params);
    if(!receipt?.inputId)throw new Error('Missing message receipt');
    update({status:'sent',inputId:receipt.inputId,turnId:receipt.turnId});
  }catch(error){update({status:'unconfirmed'});throw error;}
}

export function matchesInput(state:PhoneState,message:OutgoingMessage,entry:PhoneState['inbox'][number]){
  if(message.runId!==state.runId||entry.kind!=='user_message')return false;
  if(message.inputId===entry.id)return true;
  if(message.method==='user.message.submit')return (entry.data as {requestId?:string}|undefined)?.requestId===message.params.requestId;
  return state.userMessageInteractions?.some(i=>i.id===message.params.id&&i.eventId===entry.eventId)??false;
}

export function conversationMessages(state:PhoneState,outgoing:OutgoingMessage[]):ConversationMessage[]{
  const local=outgoing.filter(m=>m.runId===state.runId);
  const messages:ConversationMessage[]=state.inbox.flatMap(entry=>{
    const turn=state.turns.find(t=>t.inputId===entry.id);
    const sent=local.find(m=>matchesInput(state,m,entry));
    return [...(entry.kind==='user_message'?[{id:sent?.key??entry.id,role:'user' as const,content:entry.content}]:[]),
      ...(turn?.finalResponse?[{id:turn.id,role:'assistant' as const,content:turn.finalResponse}]:[])];
  });
  // Keep acknowledged local entries until the snapshot contains that exact input.
  // Retaining the receipt also prevents an older in-flight poll from hiding it again.
  return [...messages,...local.filter(m=>!state.inbox.some(i=>matchesInput(state,m,i)))
    .map(m=>({id:m.key,role:'user' as const,content:m.content,outgoing:m}))];
}

/** An exact server input receipt resolves an uncertain delivery; text similarity never does. */
export function hasUnconfirmedDelivery(state:PhoneState){
  return useOutgoingMessages.getState().messages.some(message=>message.runId===state.runId&&message.status!=='sent'&&!state.inbox.some(entry=>matchesInput(state,message,entry)));
}
