import './storage';
import '../../os/providers/bootstrap';
import '../../apps/Weather/state';
import '../../system/Clock/state';
import '../../apps/Spotify/state';
import '../../apps/Ctrip/state';
import {configureCtripTransport} from '../../apps/Ctrip/services/transport';
import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import {OSProvider,useOS} from '../../os/OSContext';
import {SystemShell} from '../../os/SystemShell';
import {ThemeProvider,useTheme} from '../../os/ThemeContext';
import {BootGate} from '../../os/BootGate';
import {LockScreenService} from '../../os/LockScreenService';
import {SystemShadeService} from '../../os/SystemShadeService';
import {getActiveAppId} from '../../os/taskUtils';
import {useWechatStore} from '../../apps/Wechat/state';
import {useEmailStore} from '../../apps/Email/state';
import {useCalendarStore} from '../../system/Calendar/state';
import * as TimeService from '../../os/TimeService';
import {syncPhoneClock} from './phoneClock';
import * as LocationService from '../../os/LocationService';
import * as SkinService from '../../os/SkinService';
import {SIMULATOR_CONFIG} from '../../os/data';
import {initializeBridge,useBridge,reportUnsupported} from './bridge';
import {syncNotifications} from './notifications';
import {project} from './projection';
import {strings as s} from '../../shared/res/phoneStrings';
import {AssistantConversation} from './AssistantConversation';
import {openAssistant,closeAssistant,useAssistant} from './assistantState';
import {nextNotificationFocus} from './notificationFollow';
import {syncPhoneApps} from './phoneApps';
import {useRealPhone} from './realPhone';
import {CallController,PhoneCallSurface} from './CallController';
import {configureCallSurface} from '../../os/services/CallSurface';
import {configureSmsTransport} from '../../os/services/SmsTransport';
import {call as phoneCall} from './bridge';

import {useUI,useUIDrafts} from '../ui/state';
import {inlineSession} from './inlineCommandState';
import {KeyboardService} from '../../os/keyboard/KeyboardService';
import {useOptionalUI,type OptionalUIModule} from '../ui/optionalHost';
import {ActionBoard} from './ActionBoard';
import {closeActionBoard,openActionBoard,useActionBoard} from './boardState';
import {useBoardGesture} from './useBoardGesture';
import {useKeyboard} from '../../os/keyboard/useKeyboard';
import '../../index.css';
import './style.css';
// Keep activation synchronous when an existing phone control is pressed.
const activateCallAudio=()=>{try{if(parent!==window)parent.dispatchEvent(new Event('n2a.call.audio-activate'));}catch{/* Standalone/cross-origin frames cannot grant parent audio access. */}};
window.addEventListener('pointerdown',activateCallAudio,true);
window.addEventListener('keydown',activateCallAudio,true);
LocationService.initLocationService({
  mode:SIMULATOR_CONFIG.location.mode,
  simulatedLocation:typeof SIMULATOR_CONFIG.location.simulatedLocation==='string'
    ?LocationService.PRESET_LOCATIONS[SIMULATOR_CONFIG.location.simulatedLocation.toLowerCase()]
    :SIMULATOR_CONFIG.location.simulatedLocation,
});
SkinService.initFromUrl();
// Presentation availability is separate from the requested selector value.
let activePresentation: OptionalUIModule | null = null;
const noSubscribe = () => () => {};
const noDetail = () => false;
function showNotifications(){
  closeActionBoard();
  activePresentation?.navigation.clearDetails();
  closeAssistant();LockScreenService.unlock();SystemShadeService.open('notifications');
  window.requestAnimationFrame(()=>{
    const shade=SystemShadeService.getState();
    if(shade.open&&shade.kind==='notifications'&&!useAssistant.getState().open){
      document.querySelector<HTMLElement>('[data-shade-scroll="true"]')?.scrollTo({top:0,behavior:'instant'});
    }
  });
}
initializeBridge(state=>{
  const old=useBridge.getState().state;
  if(!old||JSON.stringify([old.user,old.contacts,old.chats,old.moments])!==JSON.stringify([state.user,state.contacts,state.chats,state.moments]))useWechatStore.setState(project(state));
  if(!old||JSON.stringify([old.account,old.emails])!==JSON.stringify([state.account,state.emails]))useEmailStore.setState({account:state.account,messages:[...state.emails].sort((a,b)=>b.timestamp-a.timestamp)});
  syncPhoneClock(state,old);
  syncPhoneApps(state,old,useRealPhone.getState().history);
  if(!old||JSON.stringify(old.calendarEvents)!==JSON.stringify(state.calendarEvents))useCalendarStore.setState({events:state.calendarEvents??[]});
  if(!old||TimeService.fromTimestamp(old.time).toDateString()!==TimeService.fromTimestamp(state.time).toDateString())useCalendarStore.getState().setSelectedDate(TimeService.fromTimestamp(state.time));
  if(!old||old.os?.locked!==state.os?.locked){if(state.os?.locked)LockScreenService.lock();else LockScreenService.unlock();}
  syncNotifications(state);
  const assistant=useAssistant.getState();
  const draftKeys=Object.keys(useUIDrafts.getState().drafts);
  const editing=assistant.open&&!!(assistant.draft||assistant.editing)
    ||!!inlineSession(state.runId).draft.trim()||KeyboardService.isVisible()
    ||state.proposals.some(p=>draftKeys.some(key=>key.startsWith(p.id+':')));
  if(nextNotificationFocus(old,state,{boardOpen:useActionBoard.getState().open,
    followFromOverview:!!activePresentation,assistantEditing:editing,
    voiceActive:!!document.querySelector('[data-voice-phase="armed"],[data-voice-phase="listening"],[data-voice-phase="transcribing"]')}))showNotifications();
},command=>{
  if(command==='board'){closeAssistant();openActionBoard();if(activePresentation)SystemShadeService.close();return;}
  if(command==='assistant'){openAssistant();return;}
  if(['home','lock','notifications'].includes(command)){closeAssistant();closeActionBoard();}
  if(command==='lock'){LockScreenService.lock();return;}
  if(command==='unlock'){LockScreenService.unlock();return;}
  if(command==='notifications'){showNotifications();return;}
  if(command==='home'){LockScreenService.unlock();SystemShadeService.close();window.__OS__?.goHome();return;}
  if(command==='back')window.__OS__?.handleBack();
});
configureSmsTransport(async(number,content)=>{
  await phoneCall('user.sms.send',{phoneNumber:number,content});
  const digits=(value:string)=>value.replace(/\D/g,'');
  const conversation=useBridge.getState().state?.phoneApps?.sms?.conversations.find((c:{phoneNumber?:string;sender:string})=>digits(c.phoneNumber||c.sender)===digits(number));
  if(!conversation)throw new Error(s.phoneError);
  return conversation.id as string;
});
configureCtripTransport(async<T,>(method:string,params:Record<string,unknown>)=>{
  const result=await phoneCall<T>('user.ctrip.request',{method,params});
  if(result===undefined)throw new Error(s.phoneError);
  return result;
});
configureCallSurface(PhoneCallSurface);
const supportedActions=new Set(['chat.message.send','moments.like.toggle','moments.comment.send','moments.postText.submit','email.reply.send']);
function Phone(){
  const requestedUI=useUI(s=>s.version);
  const optional=useOptionalUI(requestedUI), ui=optional.module;
  const effectiveUI=ui?'xiaoyi-v3':'original';
  const detailOpen=useSyncExternalStore(ui?.navigation.subscribe??noSubscribe,ui?.navigation.getSnapshot??noDetail,noDetail);
  const {state:os}=useOS();
  const {writable,chatEnabled,state,error}=useBridge();
  const assistantOpen=useAssistant(v=>v.open);
  const boardOpen=useActionBoard(v=>v.open);
  const {height:keyboardHeight}=useKeyboard();
  const [shade,setShade]=useState(SystemShadeService.getState());
  const [locked,setLocked]=useState(LockScreenService.getState().locked);
  useEffect(()=>{activePresentation=ui;return()=>{if(activePresentation===ui)activePresentation=null;};},[ui]);
  useEffect(()=>{if(state?.runId)ui?.navigation.resetRun(state.runId);},[ui,state?.runId]);
  useEffect(()=>{if(ui&&useActionBoard.getState().open)SystemShadeService.close();},[ui]);
  // Tell the parent only once: UI switches preserve the current surface and runtime.
  useEffect(()=>{parent.postMessage({kind:'n2a.mobile.surface.ready'},location.origin);},[]);
  useEffect(()=>SystemShadeService.subscribe(setShade),[]);
  useEffect(()=>LockScreenService.subscribe(()=>setLocked(LockScreenService.getState().locked)),[]);
  const defaultGestureEnabled=!locked&&!assistantOpen&&(boardOpen||shade.open&&shade.kind==='notifications'||os.isLauncherVisible&&!os.isRecentsVisible);
  const optionalGestureEnabled=keyboardHeight===0&&!detailOpen&&!assistantOpen&&(locked||boardOpen||shade.open&&shade.kind==='notifications'||os.isLauncherVisible&&!os.isRecentsVisible);
  const gestures=useBoardGesture(ui?optionalGestureEnabled:defaultGestureEnabled,boardOpen,()=>{
    closeAssistant();openActionBoard();if(ui)SystemShadeService.close();
  },()=>{
    closeActionBoard();if(ui){SystemShadeService.close();window.__OS__?.goHome();}
  },()=>{
    if(ui&&locked)return true;
    if(shade.open)return shade.kind==='notifications';
    const launcher=document.querySelector<HTMLElement>('[data-launcher="true"]');
    const workspace=launcher?.querySelector<HTMLElement>('[data-launcher-workspace]');
    return launcher?.dataset.launcherPage==='0'&&!!workspace&&workspace.scrollLeft<1;
  });
  const activeApp=getActiveAppId(os);
  const {themeService,ready:themeReady}=useTheme();
  const requestedTheme=useBridge(b=>b.state?.phoneApps?.theme_store?.current?.id);
  useEffect(()=>{
    if(themeReady&&requestedTheme&&themeService.getCurrentThemeId()!==requestedTheme){
      void themeService.applyTheme(requestedTheme).catch(error=>useBridge.setState({error:String(error)}));
    }
  },[themeService,themeReady,requestedTheme]);
  const backendApp=!activeApp||['wechat','email'].includes(activeApp);
  const frame=useRef<HTMLDivElement>(null);
  const [scale,setScale]=useState(1);
  useEffect(()=>{
    const resize=new ResizeObserver(()=>{if(frame.current)setScale(Math.min(frame.current.clientWidth/360,frame.current.clientHeight/800));});
    if(frame.current)resize.observe(frame.current);return()=>resize.disconnect();
  },[]);
  function gate(event:React.SyntheticEvent){
    const target=(event.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if(!target||target.closest('.agent-approval-card')||target.closest('.n2a-assistant'))return;
    const action=target.dataset.action??'';
    if(activeApp==='ctrip'&&action.startsWith('ctrip.'))return;
    if(action.startsWith('system.')||action.startsWith('keyboard.')||target.closest('[data-trigger]'))return;
    if(!backendApp||(!supportedActions.has(action)&&!action.startsWith('keyboard.'))){event.preventDefault();event.stopPropagation();reportUnsupported();}
    else if(!writable){event.preventDefault();event.stopPropagation();useBridge.setState({error:s.phoneReadOnly});}
  }
  const indicator=!!ui&&(keyboardHeight>0||assistantOpen||boardOpen||locked||(shade.open&&shade.kind==='notifications'));
  const Overview=ui?.Overview, Notifications=ui?.Notifications, LauncherComposer=ui?.LauncherComposer;
  const visibleError=error||optional.error;
  return <div className="mobile-root" data-ui={effectiveUI} data-requested-ui={requestedUI} aria-busy={optional.loading||undefined}>
    {visibleError&&<div className="mobile-error" role="alert">{visibleError}{error&&<button aria-label={s.dismissError} onClick={()=>useBridge.setState({error:''})}>×</button>}</div>}
    <div ref={frame} className="original-system-viewport" onClickCapture={gate}>
      <div className="original-system" {...gestures} style={{transform:`translateX(-50%) scale(${scale})`,touchAction:boardOpen||shade.open?'pan-y':undefined,'--launcher-first-page-pan':'pan-right','--n2a-keyboard-height':`${keyboardHeight}px`} as React.CSSProperties}>
        <SystemShell
          presentation={ui?.systemPresentation}
          launcherShifted={ui?boardOpen:undefined}
          launcherFooter={LauncherComposer&&os.isLauncherVisible&&!os.isRecentsVisible&&!locked&&!shade.open&&!assistantOpen&&!boardOpen?<LauncherComposer/>:undefined}
          hideStatusBar={!!ui&&(assistantOpen||boardOpen)}
          hideGestureIndicator={indicator}
          notificationCenter={Notifications?<Notifications/>:undefined}
          lockScreen={Notifications?<Notifications locked/>:undefined}
          overlayForeground={assistantOpen||boardOpen?ui?'light':'dark':undefined}>
          <AssistantConversation/>
          {Overview?<Overview/>:<ActionBoard/>}
          <CallController/>
        </SystemShell>
        {indicator&&<div className="xy-navigation-indicator" data-gesture-indicator="xiaoyi" data-keyboard-open={keyboardHeight>0||undefined} aria-hidden="true"/>}
      </div>
    </div>
  </div>;
}
function App(){
  const state=useBridge(b=>b.state);
  if(!state)return <p>{s.loading}</p>;
  return <OSProvider><ThemeProvider><BootGate><Phone/></BootGate></ThemeProvider></OSProvider>;
}
createRoot(document.getElementById('root')!).render(<App/>);
