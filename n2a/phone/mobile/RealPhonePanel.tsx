import React from 'react';
import {useRealPhone,endRealPhone,muteRealPhone,dismissRealPhone,terminal} from './realPhone';
import {realPhoneStrings as s} from '../../shared/res/phoneStrings';
const statuses:Record<string,string>={preparing:s.preparing,connecting:s.connectingCall,ringing:s.ringing,'in-progress':s.connected,ending:s.ending,completed:s.ended,busy:s.busy,'no-answer':s.noAnswer,failed:s.failed,canceled:s.canceled};
export function RealPhone(){
  const phone=useRealPhone();
  const active=!!phone.call&&!terminal.has(phone.call.status);
  return <>
    {(phone.open||phone.call||phone.error)&&<section className="n2a-call-session n2a-real-call" aria-label={s.title} data-status-bar-foreground="dark"><header><div><small>{s.title}</small><h2>{phone.call?.number||s.preparing}</h2><p role="status">{phone.call?statuses[phone.call.status]:phone.error?s.failed:s.microphone}</p></div><button aria-label={s.close} onClick={()=>{if(dismissRealPhone())window.dispatchEvent(new Event('n2a.phone.close-ended'));window.__OS__?.goHome();}}>×</button></header><div className="real-call-body"><div className={'real-call-orb '+(phone.call?.status==='in-progress'?'connected':'')}>☎</div><p>{s.notice}</p>{phone.error&&<p role="alert">{phone.error}</p>}</div><footer>{active&&<><button aria-pressed={phone.muted} onClick={muteRealPhone}>{phone.muted?s.unmute:s.mute}</button><button className="n2a-hangup" disabled={phone.call?.status==='ending'} onClick={()=>void endRealPhone()}>{s.hangup}</button></>}</footer></section>}

  </>;
}
