import {useUI} from '../ui/state';
import {useOptionalUI} from '../ui/optionalHost';
import React,{useEffect,useRef,useState} from 'react';
import {useKeyboard} from '../../os/keyboard/useKeyboard';
import {KeyboardService} from '../../os/keyboard/KeyboardService';
import {useAssistant,openAssistant,closeAssistant} from './assistantState';
import {useBridge,call} from './bridge';
import {typeUserMessage} from './typeUserMessage';
import {conversationMessages,hasUnconfirmedDelivery,deliverMessage,outgoingKey,useOutgoingMessages,type OutgoingMessage} from './outgoingMessages';
import {strings as s} from '../../shared/res/phoneStrings';
import xiaoyi from '../../shared/assets/xiaoyi.png';

export function AssistantConversation(){
  const version=useUI(s=>s.version), optional=useOptionalUI(version);
  const View=optional.module?.ConversationView;
  const follow=useRef(true), position=useRef(0), wasOpen=useRef(false);
  const {state,chatEnabled,decidable,pending:writing,intent}=useBridge();
  const open=useAssistant(v=>v.open);
  const manualDraft=useAssistant(v=>v.draft);
  const outgoing=useOutgoingMessages(v=>v.messages);
  const {height}=useKeyboard();
  const [scriptDraft,setScriptDraft]=useState(''),[stage,setStage]=useState('idle'),[sendError,setSendError]=useState('');
  const input=useRef<HTMLTextAreaElement>(null),button=useRef<HTMLButtonElement>(null),list=useRef<HTMLDivElement>(null);
  const sent=useRef(new Set<string>());
  const submission=useRef<{requestId:string;content:string}|undefined>(undefined),sending=useRef(false);
  const interaction=state?.phase==='running'&&!state.readOnly?state.userMessageInteractions?.find(i=>i.status==='pending'):undefined;
  const interactionId=interaction?.id;
  const preparing=intent?.kind==='message'&&intent.runId===state?.runId&&!interaction;
  const draft=interaction?scriptDraft:manualDraft;
  const messages=state?conversationMessages(state,outgoing):[];
  useEffect(()=>{if(intent?.kind==='message'&&intent.runId===state?.runId)openAssistant();},[intent?.id,state?.runId]);
  useEffect(()=>{if(interactionId&&!sent.current.has(interactionId))openAssistant();},[interactionId]);
  useEffect(()=>{
    if(!open||!decidable||!interaction||sent.current.has(interaction.id)||!input.current||!button.current)return;
    // A reconnect must not automatically replay a send whose outcome is unknown.
    if(useOutgoingMessages.getState().messages.some(m=>m.key===outgoingKey(state!.runId,'user.message.send',{id:interaction.id})))return;
    const controller=new AbortController();setSendError('');
    KeyboardService.setMode(/\p{Script=Han}/u.test(interaction.content)?'zh':'en');
    void typeUserMessage(input.current,button.current,interaction.content,controller.signal,setStage).catch(error=>{
      if(error.name!=='AbortError'){setStage('retry');setSendError(s.assistantSendFailed);}
    });
    return()=>{controller.abort();KeyboardService.hide();setStage('idle');};
  },[open,interactionId,decidable]);
  useEffect(()=>{const el=list.current;if(el){if(!View)el.scrollTop=el.scrollHeight;else if(!wasOpen.current)el.scrollTop=position.current;else if(follow.current)el.scrollTop=el.scrollHeight;}wasOpen.current=open;},[messages.length,outgoing,state?.turns.map(t=>t.finalResponse).join(''),height,open,View]);
  async function send(retry?:OutgoingMessage,voiceContent?:string){
    const scripted=retry?retry.method==='user.message.send':!!interaction;
    const content=retry?.content??voiceContent??input.current?.value??draft;
    if(voiceContent!==undefined&&interaction)return;
    if(!state||sending.current||writing||(scripted?!decidable:!chatEnabled)||!content.trim()||
      (retry&&retry.runId!==state.runId)||(scripted&&(!interaction||content!==interaction.content||(retry&&retry.params.id!==interaction.id))))return;
    if(!scripted&&!retry&&submission.current?.content!==content)submission.current={requestId:crypto.randomUUID(),content};
    const method=scripted?'user.message.send':'user.message.submit';
    const params:Record<string,unknown>=retry?.params??(scripted?{id:interaction!.id,content}:submission.current!);
    sending.current=true;setSendError('');
    // Show the pending bubble and clear this draft before any network round trip.
    if(scripted)setScriptDraft('');
    else if(useAssistant.getState().draft===content)useAssistant.setState({draft:''});
    setStage('idle');input.current?.blur();KeyboardService.hide();
    try{
      await deliverMessage(state.runId,method,params,call);
      if(scripted)sent.current.add(String(params.id));
      else if(submission.current?.requestId===params.requestId)submission.current=undefined;
    }catch{
      setStage('retry');
      if(scripted)setScriptDraft(content);
      else if(!useAssistant.getState().draft)useAssistant.setState({draft:content});
    }
    finally{sending.current=false;}
  }
  if(!open||!state)return null;
  const thinking=state.turns.some(t=>['running','queued'].includes(t.status));
  const inputHint=preparing?s.assistantOpeningInput:interaction?s.assistantScriptInput:chatEnabled?undefined:state.readOnly||['completed','timeout','failed'].includes(state.phase)?s.assistantClosed:state.agentReady&&!state.manualChatSupported?s.assistantUpgrade:s.assistantStartFirst;
  if(View)return <View listRef={list} inputRef={input} buttonRef={button} draft={draft} stage={stage} hint={inputHint??''} error={sendError} readOnly={interaction?!decidable:!chatEnabled} disabled={writing||!draft.trim()||(interaction?!decidable:!chatEnabled)||(!!interaction&&draft!==interaction.content)} onChange={value=>{if(interaction)setScriptDraft(value);else useAssistant.setState({draft:value});}} voiceEnabled={!interaction&&chatEnabled&&!writing&&!hasUnconfirmedDelivery(state)} onVoiceSubmit={content=>void send(undefined,content)} onSubmit={()=>void send()} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&!interaction){e.preventDefault();void send();}}} onScroll={e=>{const el=e.currentTarget;position.current=el.scrollTop;follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<48;}}>
    {messages.map(m=><article key={m.id} className={'n2a-chat-message '+m.role} data-delivery={m.outgoing?.status??'sent'}><p>{m.content}</p>{m.outgoing&&<div className="n2a-message-delivery" role="status">{m.outgoing.status==='sending'?s.commandSending:m.outgoing.status==='sent'?s.assistantMessageSent:s.assistantDeliveryUnknown}{m.outgoing.status==='unconfirmed'&&<button type="button" disabled={writing||!decidable||state.readOnly||!['ready','running','playground'].includes(state.phase)} onClick={()=>void send(m.outgoing)}>{s.assistantRetrySend}</button>}</div>}</article>)}
    {thinking&&<p className="n2a-thinking" role="status">{s.assistantThinking}</p>}
  </View>;
  return <section className="n2a-assistant" data-input-stage={stage} data-status-bar-foreground="dark" data-navigation-bar-foreground="dark" style={{bottom:height}}>
    <header><button aria-label={s.phoneBack} onClick={closeAssistant}>‹</button><img src={xiaoyi} alt=""/><strong>{s.assistant}</strong></header>
    <div ref={list} className="n2a-conversation" data-scroll-container="assistant.messages" data-scroll-direction="vertical">
      {!messages.length&&<div className="n2a-conversation-welcome"><img src={xiaoyi} alt=""/><h2>{s.assistantHello}</h2><p>{s.assistantDescription}</p></div>}
      {messages.map(m=><article key={m.id} className={'n2a-chat-message '+m.role} data-delivery={m.outgoing?.status??'sent'}>{m.role==='assistant'&&<img src={xiaoyi} alt=""/>}<p>{m.content}</p>{m.outgoing&&<div className="n2a-message-delivery" role="status">{m.outgoing.status==='sending'?s.commandSending:m.outgoing.status==='sent'?s.assistantMessageSent:s.assistantDeliveryUnknown}{m.outgoing.status==='unconfirmed'&&<button type="button" disabled={writing||!decidable||state.readOnly||!['ready','running','playground'].includes(state.phase)} onClick={()=>void send(m.outgoing)}>{s.assistantRetrySend}</button>}</div>}</article>)}
      {thinking&&<p className="n2a-thinking" role="status">{s.assistantThinking}</p>}
    </div>
    <form className="n2a-composer" data-keep-keyboard="true" onSubmit={e=>{e.preventDefault();void send();}}>
      {inputHint&&<p className="n2a-composer-hint" role="status">{inputHint}</p>}
      {sendError&&<p role="alert">{s.assistantSendFailed} {sendError!==s.assistantSendFailed?sendError:''}</p>}
      <div><textarea ref={input} aria-label={s.assistantPlaceholder} placeholder={chatEnabled||interaction?s.assistantPlaceholder:s.assistantWaiting} readOnly={interaction?!decidable:!chatEnabled} value={draft} maxLength={10000} rows={2}
        onFocus={()=>useAssistant.setState({editing:true})} onBlur={()=>useAssistant.setState({editing:false})}
        onChange={e=>{if(interaction)setScriptDraft(e.target.value);else useAssistant.setState({draft:e.target.value});}}
        onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&!interaction){e.preventDefault();void send();}}}/>
        <button ref={button} type="submit" aria-label={s.send} className={stage==='sending'?'pressing':''} disabled={writing||!draft.trim()||(interaction?!decidable:!chatEnabled)||(!!interaction&&draft!==interaction.content)}>{s.send}</button></div>
    </form>
  </section>;
}
