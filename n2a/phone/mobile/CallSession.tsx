import React,{useState} from 'react';
import {call,useBridge} from './bridge';
import {callStrings as s,realPhoneStrings as real} from '../../shared/res/phoneStrings';
export function CallSession(){
  const {state,decidable,canHangup,endingCallId}=useBridge();
  const live=decidable&&!state?.readOnly&&['running','playground'].includes(state?.phase??'');
  const session=state?.telephony?.calls.at(-1);
  const ending=!!session&&session.status!=='ended'&&endingCallId===session.id;
  const [error,setError]=useState('');
  if(!session)return error?<p className="mobile-error" role="alert">{error}</p>:null;
  return <section className="n2a-call-session" aria-label={s.title} data-status-bar-foreground="dark">
    <header><div>{session.transport==='twilio-human'&&<small>{real.humanDisclosure}</small>}<h2>{session.number}</h2><p>{ending?s.ending:!!session.endReason?s.failed:session.status==='ended'?s.ended:session.status==='ringing'?s.ringing:s.connected}</p></div><button aria-label={s.close} onClick={()=>{if(session.status==='ended')window.dispatchEvent(new Event('n2a.phone.close-ended'));window.__OS__?.goHome();}}>×</button></header>
    <div className="n2a-call-transcript" data-scroll-container="call.transcript" data-scroll-direction="vertical">
      {session.messages.map(message=><article key={message.id} className={message.speaker}><strong>{message.speaker==='human'?real.humanOwner:message.speaker==='npc'?(session.displayName||s.owner):s.agent}</strong><p>{message.text}</p>
      </article>)}
      {session.partial&&session.status!=='ended'&&<article className="human partial"><strong>{real.partial}</strong><p>{session.partial}</p></article>}
      {session.error&&<p role="alert">{session.error}</p>}
    </div>
    <footer>{session.type==='incoming'&&session.status==='ringing'&&<button disabled={!live} onClick={()=>void call('user.phone.answer',{callId:session.id}).catch(error=>setError(String(error)))}>{s.answer}</button>}{session.status!=='ended'&&<button className="n2a-hangup" disabled={!canHangup||ending} onClick={()=>void call('user.phone.hangup',{callId:session.id}).catch(error=>setError(String(error)))}>{s.hangup}</button>}<p>{session.transport==='twilio-human'?real.humanDisclosure:session.audioMode==='audio-roundtrip-v1'?s.transcriptNotice:s.legacyTranscriptNotice}</p>
{error&&<p role="alert">{error}</p>}
    </footer>
  </section>;
}
