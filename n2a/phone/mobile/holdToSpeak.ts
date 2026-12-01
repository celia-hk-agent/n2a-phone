/** Browser adapter. No fake transcription and no automatic retry. Native ROM STT can implement this interface. */
export type VoicePhase='armed'|'listening'|'transcribing'|'cancelled'|'idle';
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onstart:(()=>void)|null;onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}> & {isFinal:boolean}>})=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;start():void;stop():void;abort():void};
export type RecognitionFactory=new()=>Recognition;
export function browserRecognition():RecognitionFactory|undefined{
  const host=window as unknown as {SpeechRecognition?:RecognitionFactory;webkitSpeechRecognition?:RecognitionFactory};
  return host.SpeechRecognition??host.webkitSpeechRecognition;
}
export function createHoldToSpeak(options:{factory:RecognitionFactory;lang:string;holdDelay?:number;onPhase:(phase:VoicePhase)=>void;onText:(text:string)=>void;onError:(code:string)=>void}){
  let recognition:Recognition|undefined,armed:ReturnType<typeof setTimeout>|undefined,deadline:ReturnType<typeof setTimeout>|undefined;
  let held=false,released=false,session=0,finalText='';
  const clear=()=>{clearTimeout(armed);clearTimeout(deadline);};
  const abort=()=>{session++;held=false;released=false;clear();const old=recognition;recognition=undefined;old?.abort();};
  const fail=(code:string)=>{abort();options.onPhase('idle');options.onError(code);};
  return {
    start(){
      abort();held=true;options.onPhase('armed');const own=session;
      armed=setTimeout(()=>{
        if(!held||own!==session)return;
        try{
          const current=new options.factory();recognition=current;finalText='';
          current.lang=options.lang;current.continuous=true;current.interimResults=true;
          current.onstart=()=>{if(own===session&&!released)options.onPhase('listening');};
          current.onresult=event=>{if(own!==session)return;finalText=Array.from(event.results).filter(r=>r.isFinal).map(r=>r[0].transcript).join('');};
          current.onerror=event=>{if(own===session)fail(event.error);};
          current.onend=()=>{
            if(own!==session)return;
            const text=finalText.trim(),shouldSend=released;
            abort();options.onPhase('idle');
            if(shouldSend&&text)options.onText(text);else options.onError('no-speech');
          };
          current.start();deadline=setTimeout(()=>fail('timeout'),60000);
        }catch{fail('audio-capture');}
      },options.holdDelay??400);
    },
    release(){
      held=false;clearTimeout(armed);
      if(!recognition){options.onPhase('idle');return false;}
      released=true;options.onPhase('transcribing');clearTimeout(deadline);
      deadline=setTimeout(()=>fail('timeout'),8000);
      try{recognition.stop();}catch{fail('audio-capture');}
      return true;
    },
    cancel(){abort();options.onPhase('cancelled');},
    dispose:abort,
  };
}
