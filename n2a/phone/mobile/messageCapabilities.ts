import type {PhoneState} from '../../shared/types';
import {strings as s} from '../../shared/res/phoneStrings';

export function canSubmitMessage(state:PhoneState|null){
  return !!state&&state.manualChatSupported!==false&&!state.readOnly&&state.agentReady&&['ready','running','playground'].includes(state.phase)&&!state.userMessageInteractions?.some(i=>i.status==='pending');
}
export function messagePlaceholder(state:PhoneState|null,placeholder:string):string{
  if(state?.readOnly||state&&!['ready','running','playground'].includes(state.phase))return s.assistantReadonly;
  if(!state?.agentReady)return s.assistantPreparing;
  if(state.userMessageInteractions?.some(i=>i.status==='pending'))return s.assistantWaiting;
  return placeholder;
}
