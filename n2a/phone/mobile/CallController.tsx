import React,{useEffect,useRef} from 'react';
import {useOS} from '../../os/OSContext';
import {getActiveAppId} from '../../os/taskUtils';
import {useCallSurface} from '../../os/services/CallSurface';
import {LockScreenService} from '../../os/LockScreenService';
import {SystemShadeService} from '../../os/SystemShadeService';
import {call,useBridge,reportDirectCall} from './bridge';
import {useRealPhone,dialRealPhone,refreshRealPhone,terminal} from './realPhone';
import {syncPhoneCallHistory} from './phoneApps';
import {hasLocalVoice} from '../../shared/voiceApi';
import {dialRoute} from './dialRouting';
import {CallSession} from './CallSession';
import {RealPhone} from './RealPhonePanel';
import {closeAssistant} from './assistantState';
import {closeActionBoard} from './boardState';
import {callStrings as s,strings as ui} from '../../shared/res/strings';

export function showCallPage(){
  if(!window.__OS__)return false;
  closeAssistant();closeActionBoard();LockScreenService.unlock();SystemShadeService.close();
  window.__OS__.openApp('contacts','/in-call');return true;
}

/** Audio/transport controllers survive navigation; only the screen lives in Phone. */
export function CallController(){
  const {state}=useBridge(),real=useRealPhone(),surface=useCallSurface();
  const {state:os}=useOS();
  const session=state?.telephony?.calls.at(-1);
  const live=!!state&&!state.readOnly&&['running','playground'].includes(state.phase);
  const serviceActive=live&&!!session&&session.status!=='ended';
  const directActive=!!real.call&&!terminal.has(real.call.status)||real.open&&!real.call&&!real.error;
  const seen=useRef(new Set<string>()),wasDirect=useRef(false);
  useEffect(()=>{if(hasLocalVoice())void refreshRealPhone().catch(()=>{});},[]);
  useEffect(()=>{if(state)syncPhoneCallHistory(state,real.history);},[state?.phoneApps?.contacts,state?.runId,state?.readOnly,real.history]);
  useEffect(()=>{
    useCallSurface.setState({hasSession:!!session||!!real.call,active:serviceActive||directActive});
    if(session&&!seen.current.has(session.id)){
      if(!serviceActive||showCallPage())seen.current.add(session.id);
    }
  },[session,serviceActive,directActive,real.call]);
  useEffect(()=>{if(directActive&&!wasDirect.current)showCallPage();wasDirect.current=directActive;},[directActive]);
  useEffect(()=>{reportDirectCall(real.call?{id:real.call.id,status:real.call.status}:undefined);},[real.call?.id,real.call?.status,state?.runId]);
  useEffect(()=>{
    const dial=(event:Event)=>{
      const bridge=useBridge.getState(),detail=(event as CustomEvent).detail;
      const route=dialRoute(bridge.state,bridge.decidable,hasLocalVoice(),String(detail.number));
      const activeService=bridge.state?.telephony?.calls.some(c=>c.status==='ringing'||c.status==='connected');
      const direct=useRealPhone.getState();
      const activeDirect=!!direct.call&&!terminal.has(direct.call.status)||direct.open&&!direct.call&&!direct.error;
      if(activeService||activeDirect){window.dispatchEvent(new CustomEvent('phone:toast',{detail:{message:ui.phoneCallBusy}}));return;}
      if(route==='service'){
        void call('user.phone.dial',{number:detail.number,...(detail.simSlot?{simSlot:detail.simSlot}:{}),...(detail.contactId?{contactId:detail.contactId}:{})}).catch(error=>{const message=error instanceof Error?error.message:String(error);useBridge.setState({error:message});window.dispatchEvent(new CustomEvent('phone:toast',{detail:{message}}));});
      }else if(route==='direct'){
        void dialRealPhone(detail.number);
      }else{
        window.dispatchEvent(new CustomEvent('phone:toast',{detail:{message:!bridge.state?.runId?ui.phoneStartScenario:bridge.state?.phase==='ready'&&!bridge.state?.agentReady?ui.phonePreparing:ui.phoneReadOnly}}));
      }
    };
    window.addEventListener('n2a.phone.dial',dial);return()=>window.removeEventListener('n2a.phone.dial',dial);
  },[]);
  const foreground=getActiveAppId(os)==='contacts'&&!os.isLauncherVisible&&!os.isRecentsVisible&&surface.pageMounted;
  if(!(serviceActive||directActive)||foreground)return null;
  const ringing=serviceActive?session?.status==='ringing':real.call?.status==='ringing';
  return <button className="n2a-call-return" onClick={showCallPage} aria-label={s.returnCall}>{ringing?s.ringing:s.connected} · {s.returnCall}</button>;
}

export function PhoneCallSurface(){
  const session=useBridge(b=>b.state?.telephony?.calls.at(-1)),real=useRealPhone();
  if((real.open||real.call)&&session?.status!=='connected'&&session?.status!=='ringing')return <RealPhone/>;
  if(session)return <CallSession/>;
  return <section className="n2a-call-session"><p>{s.noCall}</p><button onClick={()=>window.__OS__?.goHome()}>{s.close}</button></section>;
}
