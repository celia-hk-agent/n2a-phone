import {useEffect, useId, useRef, useState} from 'react';
import type React from 'react';
import {browserRecognition, createHoldToSpeak, type VoicePhase} from '../../mobile/holdToSpeak';
import {KeyboardService} from '../../../os/keyboard/KeyboardService';
import {BackDispatcher} from '../../../os/BackDispatcher';

/** One gesture on the whole empty capsule. Preview never constructs a recognizer. */
export function useInputVoice(options:{
  scope:string; enabled:boolean; preview:boolean; empty:boolean;
  onText:(text:string)=>void; onError:(code:string)=>void; onTap:()=>void;
}) {
  const instanceId=useId();
  const latest=useRef(options);latest.current=options;
  const [phase,setPhase]=useState<VoicePhase>('idle');
  const controller=useRef<ReturnType<typeof createHoldToSpeak>|undefined>(undefined);
  const pointer=useRef<{id:number;x:number;y:number;target:HTMLElement;held:boolean;cancelled:boolean}|undefined>(undefined);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const suppressClick=useRef(false),keyHeld=useRef(false),owner=useRef<HTMLElement|undefined>(undefined);
  const active=['armed','listening','transcribing'].includes(phase);
  const reset=()=>{
    const p=pointer.current;if(p||controller.current||keyHeld.current)suppressClick.current=true;
    clearTimeout(timer.current);controller.current?.dispose();controller.current=undefined;pointer.current=undefined;keyHeld.current=false;
    if(p?.target.hasPointerCapture(p.id))p.target.releasePointerCapture(p.id);
    setPhase('idle');
  };
  const cancel=()=>{clearTimeout(timer.current);controller.current?.cancel();controller.current=undefined;setPhase('cancelled');};
  const eligible=()=>latest.current.empty&&(latest.current.enabled||latest.current.preview);
  function begin() {
    if(!eligible())return;
    if(document.activeElement?.matches('textarea,input'))(document.activeElement as HTMLElement).blur();
    KeyboardService.hide();
    // The threshold is owned by this gesture, rather than by both UI and STT.
    if(latest.current.preview){setPhase('listening');return;}
    const factory=browserRecognition();
    if(!factory||!window.isSecureContext){setPhase('idle');latest.current.onError('unavailable');return;}
    controller.current=createHoldToSpeak({factory,lang:document.documentElement.lang||navigator.language,holdDelay:0,
      onPhase:setPhase,onText:text=>{controller.current=undefined;if(latest.current.enabled&&latest.current.empty&&!latest.current.preview&&owner.current?.isConnected&&!owner.current.closest('[inert],[aria-hidden=true]')&&owner.current.getClientRects().length)latest.current.onText(text);},
      onError:code=>{controller.current=undefined;latest.current.onError(code);}});
    controller.current.start();
  }
  function release(){
    if(latest.current.preview){setPhase('idle');return;}
    if(!controller.current?.release())controller.current=undefined;
  }
  useEffect(()=>{
    reset();
    const abort=()=>{suppressClick.current=true;reset();};
    document.addEventListener('visibilitychange',abort);window.addEventListener('pagehide',abort);window.addEventListener('blur',abort);
    const back=BackDispatcher.register('xiaoyi.voice.'+instanceId,()=>{
      if(!pointer.current&&!controller.current&&!keyHeld.current)return false;
      suppressClick.current=true;reset();return true;
    },10020);
    return()=>{clearTimeout(timer.current);controller.current?.dispose();document.removeEventListener('visibilitychange',abort);window.removeEventListener('pagehide',abort);window.removeEventListener('blur',abort);back();};
  },[options.scope,instanceId]);
  useEffect(()=>reset(),[options.enabled,options.preview]);
  useEffect(()=>{if(!options.empty)reset();},[options.empty]);
  useEffect(()=>{if(phase!=='cancelled')return;const id=setTimeout(()=>setPhase('idle'),1400);return()=>clearTimeout(id);},[phase]);

  useEffect(()=>{
    if(!active||!owner.current)return;
    const surface=owner.current.closest('.xy-surface')??owner.current;
    const observer=new MutationObserver(()=>{if(owner.current?.closest('[inert],[aria-hidden=true]'))reset();});
    observer.observe(surface,{attributes:true,subtree:true,attributeFilter:['inert','aria-hidden','data-page-active']});
    return()=>observer.disconnect();
  },[active]);

  const gesture={
    onPointerDownCapture(event:React.PointerEvent<HTMLElement>){
      suppressClick.current=false;
      if(!event.isPrimary||event.button!==0||pointer.current||!eligible())return;
      if(active){event.preventDefault();event.stopPropagation();reset();latest.current.onTap();return;}
      const target=event.target as HTMLElement;
      if(target.closest('[data-voice-exclude]'))return;
      // Delay native textarea focus/selection until release. A hold never opens the keyboard.
      event.preventDefault();event.stopPropagation();
      owner.current=event.currentTarget;
      pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY,target:event.currentTarget,held:false,cancelled:false};
      event.currentTarget.setPointerCapture(event.pointerId);
      timer.current=setTimeout(()=>{const p=pointer.current;if(!p||p.cancelled)return;if(p.target.closest('[inert]')){reset();return;}p.held=true;suppressClick.current=true;begin();},400);
    },
    onPointerMoveCapture(event:React.PointerEvent<HTMLElement>){
      const p=pointer.current;if(!p||p.id!==event.pointerId||p.cancelled)return;
      if(p.y-event.clientY>=52||(!p.held&&Math.hypot(p.x-event.clientX,p.y-event.clientY)>14)){
        p.cancelled=true;suppressClick.current=true;clearTimeout(timer.current);if(p.held)cancel();
      }
    },
    onPointerUpCapture(event:React.PointerEvent<HTMLElement>){
      const p=pointer.current;if(!p||p.id!==event.pointerId)return;
      event.preventDefault();event.stopPropagation();clearTimeout(timer.current);pointer.current=undefined;
      // Pointer capture retargets click to the form. Handle a tap here exactly once.
      suppressClick.current=true;
      if(p.target.hasPointerCapture(event.pointerId))p.target.releasePointerCapture(event.pointerId);
      if(p.cancelled)return;
      if(p.target.closest('[inert],[aria-hidden=true]')){reset();return;}
      if(p.held)release();else latest.current.onTap();
    },
    onPointerCancelCapture(){if(pointer.current){suppressClick.current=true;pointer.current=undefined;cancel();}},
    onLostPointerCaptureCapture(){if(pointer.current){suppressClick.current=true;pointer.current=undefined;cancel();}},
    onClickCapture(event:React.MouseEvent<HTMLElement>){if(suppressClick.current){suppressClick.current=false;event.preventDefault();event.stopPropagation();}},
    onContextMenu(event:React.MouseEvent<HTMLElement>){if(eligible()||pointer.current)event.preventDefault();},
  };
  const keyboard={
    onKeyDown(event:React.KeyboardEvent<HTMLButtonElement>){
      if(event.key!==' '&&event.key!=='Enter')return;
      if(!eligible())return;event.preventDefault();
      if(event.repeat||active||keyHeld.current)return;
      owner.current=event.currentTarget;keyHeld.current=true;suppressClick.current=true;timer.current=setTimeout(begin,400);
    },
    onKeyUp(event:React.KeyboardEvent<HTMLButtonElement>){
      if((event.key===' '||event.key==='Enter')&&keyHeld.current){event.preventDefault();keyHeld.current=false;clearTimeout(timer.current);release();}
    },
    onBlur(){if(keyHeld.current){keyHeld.current=false;cancel();}},
  };
  return {phase,active,gesture,keyboard,reset};
}
