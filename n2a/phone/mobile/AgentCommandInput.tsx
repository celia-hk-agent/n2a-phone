import React,{useLayoutEffect,useRef,useState} from 'react';
import {ArrowUp} from 'lucide-react';
import {useBridge} from './bridge';
import {openAssistant} from './assistantState';
import {useCommandSubmission,type CommandContext} from './useCommandSubmission';
import {messagePlaceholder} from './messageCapabilities';
import {KeyboardService} from '../../os/keyboard/KeyboardService';
import {strings as s} from '../../shared/res/phoneStrings';

export function AgentCommandInput({context,placeholder,keepKeyboard=false}:{context:CommandContext;placeholder:string;keepKeyboard?:boolean}){
  const {state,canMessage,pending}=useBridge();
  const [draft,setDraft]=useState(''),[error,setError]=useState(false),[sending,setSending]=useState(false);
  const input=useRef<HTMLTextAreaElement>(null),inFlight=useRef(false);
  const submitCommand=useCommandSubmission();
  useLayoutEffect(()=>{const field=input.current;if(field){field.style.height='auto';field.style.height=`${Math.min(88,field.scrollHeight)}px`;}},[draft]);
  async function send(){
    const content=input.current?.value??draft;
    if(!canMessage||pending||inFlight.current||!content.trim())return;
    inFlight.current=true;setSending(true);setError(false);
    try{
      await submitCommand(content,context);
      setDraft('');input.current?.blur();KeyboardService.hide();
      if(context.source!=='notification')openAssistant();
    }catch{setError(true);}finally{inFlight.current=false;setSending(false);}
  }
  return <form className="n2a-command-input" data-command-source={context.source} data-board-no-swipe="true" data-keep-keyboard={keepKeyboard?'true':undefined} onSubmit={e=>{e.preventDefault();e.stopPropagation();void send();}}>
    <div><textarea ref={input} rows={1} maxLength={10000} aria-label={placeholder} placeholder={messagePlaceholder(state,placeholder)} readOnly={!canMessage||sending} value={draft} onChange={e=>{setDraft(e.target.value);setError(false);}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send();}}}/><button type="submit" data-keep-keyboard="true" onPointerDown={e=>e.preventDefault()} aria-label={sending?s.commandSending:s.send} disabled={!canMessage||pending||!draft.trim()}><ArrowUp size={17}/></button></div>
    {error&&<p role="alert">{s.assistantSendFailed}</p>}
  </form>;
}
