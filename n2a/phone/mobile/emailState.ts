import {create} from 'zustand';
import type {EmailMessage} from '../../apps/Email/types';
import {call, useBridge} from './bridge';
export const useEmailStore = create<{account:{name:string;address:string};messages:EmailMessage[];markRead:(id:string)=>void;reply:(id:string,body:string)=>Promise<void>}>(()=>({
  account:{name:'',address:''},messages:[],
  markRead: id=>{if(useBridge.getState().writable&&!useEmailStore.getState().messages.find(m=>m.id===id)?.read)void call('email.messages.get',{id}).catch(()=>{});},
  reply: async (id,body)=>{await call('email.messages.reply',{id,body});},
}));
