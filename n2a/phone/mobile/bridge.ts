import {create} from 'zustand';
import type {PhoneState,UserMessageReceipt,StepIntent} from '../../shared/types';
import {strings as s} from '../../shared/res/phoneStrings';
import {useUI,useUIDrafts} from '../ui/state';
import {canSwitchUI,resolveUI} from '../ui/registry';
import {configureOptionalUITransition} from '../ui/optionalHost';
import {hasInlineDraft} from './inlineCommandState';
import {hasUnconfirmedDelivery} from './outgoingMessages';
import {useAssistant} from './assistantState';
import {c} from '../ui/celia-v1/res/strings';

export const useBridge = create<{state: PhoneState | null;canHangup:boolean;endingCallId?:string; writable: boolean; decidable:boolean; canMessage:boolean; chatEnabled:boolean; pending: boolean; approvingId?:string; deciding?:{id:string;decision:string}; intent?:StepIntent; error: string}>(() => ({state: null,canHangup:false, writable: false, decidable:false, canMessage:false,chatEnabled:false, pending: false, error: ''}));
let channel = '';
function scriptedInput(state:PhoneState|null|undefined){return !!state&&!state.readOnly&&state.phase==='running'&&!!state.userMessageInteractions?.some(i=>i.status==='pending');}
export function canChangePresentation(nextState=useBridge.getState().state){
  const current=useBridge.getState();
  const composing=document.hasFocus()&&document.activeElement?.matches('.n2a-command-input textarea,.n2a-composer textarea');
  const dirty=!!composing||hasInlineDraft()||Object.keys(useUIDrafts.getState().drafts).length>0||!!useAssistant.getState().draft.trim()||Array.from(document.querySelectorAll<HTMLTextAreaElement>('.n2a-command-input textarea')).some(field=>!!field.value.trim());
  const uncertain=!!nextState&&hasUnconfirmedDelivery(nextState);
  return canSwitchUI(current.pending,dirty,uncertain,scriptedInput(current.state)||scriptedInput(nextState));
}
configureOptionalUITransition({
  canCommit:()=>canChangePresentation(),
  onFallback:()=>{
    useUI.setState({version:'original'});
    parent.postMessage({kind:'n2a.mobile.ui',channel,version:'original'},location.origin);
  },
});
export function reportDirectCall(call:{id:string;status:string}|undefined){parent.postMessage({kind:'n2a.mobile.direct-call',channel,call},location.origin);}
let applyState: (state: PhoneState) => void = () => {};
const pending = new Map<string, {resolve: (receipt?:UserMessageReceipt) => void; reject: (e: Error) => void; timer: number}>();
export function initializeBridge(apply: (state: PhoneState) => void, command: (name:string)=>void = ()=>{}) {
  applyState = apply;
  window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== location.origin) return;
    const data = event.data;
    if (data?.kind === 'n2a.mobile.state') {
      channel = data.channel;
      const requested=resolveUI(data.uiVersion);
      if(requested!==useUI.getState().version){
        if(canChangePresentation(data.state))useUI.setState({version:requested});
        else {useBridge.setState({error:c.changeBlocked});parent.postMessage({kind:'n2a.mobile.ui',channel,version:useUI.getState().version},location.origin);}
      }
      applyState(data.state);
      useBridge.setState({state: data.state, intent:data.intent?.runId===data.state?.runId&&!data.state?.readOnly&&['ready','running'].includes(data.state?.phase)?data.intent:undefined, canHangup:!!data.canHangup,endingCallId:data.state?.telephony?.calls.some((c:{id:string;status:string})=>c.id===useBridge.getState().endingCallId&&c.status==='ended')?undefined:useBridge.getState().endingCallId,writable: !!data.writable, decidable:!!data.decidable,canMessage:!!data.canMessage,chatEnabled:!!data.chatEnabled});

    } else if(data?.kind==='n2a.mobile.command'&&data.channel===channel){
      command(data.command);
    } else if (data?.kind === 'n2a.mobile.result' && data.channel === channel) {
      const request = pending.get(data.id);
      if (!request) return;
      clearTimeout(request.timer); pending.delete(data.id);
      if (data.state) {applyState(data.state); useBridge.setState({state: data.state});}
      if (data.error) request.reject(new Error(data.error)); else request.resolve(data.result ?? data.receipt);
    }
  });
  parent.postMessage({kind: 'n2a.mobile.ready'}, location.origin);
}
export function reportUnsupported() { useBridge.setState({error: s.phoneUnsupported}); }
export async function call<T = UserMessageReceipt>(method: string, params: Record<string, unknown>) {
  const current = useBridge.getState();
  const travel=method==='user.ctrip.request';
  const reading=method==='user.wechat.read';
  if(travel&&(!current.decidable||current.state?.readOnly||!['ready','running','playground'].includes(current.state?.phase??'')))throw new Error(s.phoneReadOnly);
  const hangup=method==='user.phone.hangup';
  const canRead=reading&&current.decidable&&!current.state?.readOnly&&['ready','running','playground'].includes(current.state?.phase??'');
  const phase=current.state?.phase??'';
  const phonePhase=['running','playground'].includes(phase)||(method==='user.phone.dial'&&phase==='ready'&&!!current.state?.agentReady);
  const phoneControl=['user.phone.dial','user.phone.hangup','user.phone.answer','user.sms.send'].includes(method)&&(hangup?current.canHangup:current.decidable)&&!current.state?.readOnly&&phonePhase;
  if(['user.phone.dial','user.phone.hangup','user.phone.answer','user.sms.send'].includes(method)&&!phoneControl){useBridge.setState({error:s.phoneReadOnly});throw new Error(s.phoneReadOnly);}
  const canSend=travel||phoneControl||(method==='user.message.submit'?current.canMessage:method==='user.message.send'&&current.decidable&&current.state?.phase==='running'&&!current.state.readOnly);
  if (reading?!canRead:!(canSend||(method==='agent.proposals.decide'?current.decidable:current.writable))) {if(!reading)useBridge.setState({error:s.phoneReadOnly});throw new Error(s.phoneReadOnly);}
  if (!reading&&!hangup&&current.pending) throw new Error(s.phoneWriting);
  if(hangup)useBridge.setState({endingCallId:String(params.callId),error:''});
  if(!reading&&!hangup)useBridge.setState({pending: true, error: '', deciding:method==='agent.proposals.decide'?{id:String(params.id),decision:String(params.decision)}:undefined, approvingId:method==='agent.proposals.decide'&&params.decision==='approve'?String(params.id):undefined});
  try {
    return await new Promise<T|undefined>((resolve, reject) => {
      const id = crypto.randomUUID();
      const timer = window.setTimeout(() => {pending.delete(id); reject(new Error(s.phoneError));}, 22000);
      pending.set(id, {resolve: value=>resolve(value as T|undefined), reject, timer});
      parent.postMessage({kind: 'n2a.mobile.call', channel, id, method, params}, location.origin);
    });
  } catch (error) {
    if(!reading)useBridge.setState({error:String(error),...(hangup?{endingCallId:undefined}:{})}); throw error;
  } finally { if(!reading&&!hangup)useBridge.setState({pending: false, approvingId:undefined, deciding:undefined}); }
}
