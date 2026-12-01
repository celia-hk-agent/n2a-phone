import {create} from 'zustand';
import type {Call,Device} from '@twilio/voice-sdk';
import {voiceApi,type VoiceState,type RealCall} from '../../shared/voiceApi';
import {realPhoneStrings as s} from '../../shared/res/strings';
export const terminal=new Set(['completed','busy','no-answer','failed','canceled']);
interface PhoneState {call?:RealCall;open:boolean;muted:boolean;error:string;history:RealCall[]}
export const useRealPhone=create<PhoneState>(()=>({open:false,muted:false,error:'',history:[]}));
let device:Device|undefined,media:Call|undefined,timer:number|undefined,starting=false,stopping=false,generation=0;
const message=(error:unknown)=>error instanceof Error?error.message:String(error);
function destroy(){if(timer)window.clearInterval(timer);timer=undefined;media=undefined;device?.destroy();device=undefined;}
function updateCall(call:RealCall){
  useRealPhone.setState(state=>({call,history:[...state.history.filter(row=>row.id!==call.id),call]}));
}
export async function refreshRealPhone(){const state=await voiceApi<VoiceState>('state');useRealPhone.setState({history:state.calls});return state;}
export function muteRealPhone(){const muted=!useRealPhone.getState().muted;media?.mute(muted);useRealPhone.setState({muted});}
export function dismissRealPhone(){
  const phone=useRealPhone.getState();
  if(phone.call&&!terminal.has(phone.call.status))return false;
  if(!phone.call&&phone.open&&!phone.error)return false;
  useRealPhone.setState({call:undefined,open:false,error:'',muted:false});return true;
}
export async function endRealPhone(){
  if(stopping)return;stopping=true;++generation;
  const row=useRealPhone.getState().call;
  // Stop local media immediately. Keep retrying the server if carrier hangup fails.
  media?.disconnect();destroy();
  try{if(row&&!terminal.has(row.status)){useRealPhone.setState({call:{...row,status:'ending'}});const next=await voiceApi<RealCall>('end',{callId:row.id});updateCall(next);}}
  catch(e){useRealPhone.setState({error:message(e)});timer=window.setInterval(()=>void endRealPhone(),5000);}
  finally{stopping=false;}
}
export async function dialRealPhone(number:string){
  if(starting||stopping||useRealPhone.getState().call&&!terminal.has(useRealPhone.getState().call!.status))return;
  starting=true;const attempt=++generation;useRealPhone.setState({error:'',open:true,muted:false,call:undefined});
  let mic:MediaStream|undefined;
  try{
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error(s.secureError);
    const state=await refreshRealPhone();if(!state.configured)throw new Error(s.notConfigured);
    try{mic=await navigator.mediaDevices.getUserMedia({audio:true});}catch{throw new Error(s.micError);}
    mic.getTracks().forEach(track=>track.stop());mic=undefined;
    if(attempt!==generation)return;
    // ready is a cached health observation. prepare rechecks/repairs the callback
    // route before reserving a call; do not block that recovery on ready=false.
    const [{Device},reserved]=await Promise.all([import('@twilio/voice-sdk'),voiceApi<{callId:string;token:string;number:string}>('prepare',{number,requestId:crypto.randomUUID()})]);
    const row:RealCall={id:reserved.callId,number:reserved.number,status:'preparing',createdAt:0};useRealPhone.setState({call:row});
    if(attempt!==generation){await endRealPhone();return;}
    device=new Device(reserved.token,{logLevel:0,closeProtection:true});
    device.on('error',()=>{useRealPhone.setState({error:s.sdkError});void endRealPhone();});
    let polling=false;
    const poll=async()=>{if(polling)return;polling=true;try{const next=await voiceApi<RealCall>('heartbeat',{callId:row.id});if(attempt!==generation||useRealPhone.getState().call?.id!==row.id||terminal.has(useRealPhone.getState().call!.status))return;updateCall(next);if(terminal.has(next.status)){++generation;destroy();void refreshRealPhone().catch(()=>{});}}catch(e){useRealPhone.setState({error:message(e)});}finally{polling=false;}};
    timer=window.setInterval(()=>void poll(),1000);
    const nextMedia=await device.connect({params:{CallId:row.id}});
    if(attempt!==generation){nextMedia.disconnect();return;}media=nextMedia;
    // SDK accept means media setup; carrier callback alone determines "connected".
    media.on('error',()=>{useRealPhone.setState({error:s.sdkError});void endRealPhone();});
    media.on('disconnect',()=>{if(!stopping)void endRealPhone();});
    media.on('cancel',()=>{if(!stopping)void endRealPhone();});
    void poll();
  }catch(e){useRealPhone.setState({error:message(e)});if(useRealPhone.getState().call)await endRealPhone();else destroy();}
  finally{mic?.getTracks().forEach(track=>track.stop());starting=false;}
}
window.addEventListener('pagehide',()=>{const row=useRealPhone.getState().call;if(row&&!terminal.has(row.status)){media?.disconnect();void voiceApi('end',{callId:row.id},true).catch(()=>{});}});
