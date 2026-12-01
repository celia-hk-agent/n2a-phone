import React,{useEffect} from 'react';
import {useCallSurface} from '../../../os/services/CallSurface';
import {useAppStrings} from '../../../os/useAppStrings';
import {strings} from '../res/strings';
import {stringsEn} from '../res/strings.en';
import {useContactsGestures} from '../hooks/useContactsGestures';

export function InCallPage(){
  const Surface=useCallSurface(s=>s.renderer);
  const {bindTap,go}=useContactsGestures();
  const s=useAppStrings(strings,stringsEn);
  useEffect(()=>{useCallSurface.setState({pageMounted:true});return()=>{useCallSurface.setState({pageMounted:false});};},[]);
  useEffect(()=>{
    const closeEnded=()=>go('inCall.calls.open');
    window.addEventListener('n2a.phone.close-ended',closeEnded);
    return()=>window.removeEventListener('n2a.phone.close-ended',closeEnded);
  },[go]);
  return <div className="h-full w-full relative bg-app-surface" data-navigation-bar-foreground="dark">
    {Surface?<Surface/>:<div className="h-full flex flex-col items-center justify-center gap-4"><p>{s.noCurrentCall}</p><button {...bindTap('inCall.calls.open')}>{s.dialerIconLabel}</button></div>}
  </div>;
}
