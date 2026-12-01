import React, {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {ArrowUp, ChevronDown, ChevronUp, Mic, X} from 'lucide-react';
import {useBridge, call} from '../../mobile/bridge';
import {deliverMessage, outgoingKey, matchesInput, useOutgoingMessages} from '../../mobile/outgoingMessages';
import {commandProgress, inlineSession, mayRecede, patchInline, useInlineCommands, type InteractionContext} from '../../mobile/inlineCommandState';
import {useInputVoice} from './useInputVoice';
import {VoiceFeedback} from './VoiceFeedback';
import {KeyboardService} from '../../../os/keyboard/KeyboardService';
import {BackDispatcher} from '../../../os/BackDispatcher';
import {AppBadge} from './AppBadge';
import {DecisionRow} from './Approval';
import {pushX} from './navigation';
import {useXStrings} from './res/strings';

export function InlineComposer({surface,onOpenProposal}:{surface:InteractionContext['surface'];onOpenProposal?:(id:string)=>void}){
  const instanceId=useId();
  const {state,canMessage,pending}=useBridge(),c=useXStrings();
  const sessions=useInlineCommands(s=>s.sessions),outgoing=useOutgoingMessages(s=>s.messages);
  const runId=state?.runId??'',session=sessions[runId]??inlineSession(runId);
  const message=outgoing.find(m=>m.key===session.activeKey);
  const progress=state?commandProgress(state,message):{kind:'idle' as const,proposals:[]};
  const turn='turn' in progress?progress.turn:undefined;
  const input=useRef<HTMLTextAreaElement>(null),root=useRef<HTMLElement>(null);
  const [pageActive,setPageActive]=useState(()=>document.visibilityState==='visible'&&document.hasFocus());
  useEffect(()=>{const update=()=>setPageActive(document.visibilityState==='visible'&&document.hasFocus());window.addEventListener('focus',update);window.addEventListener('blur',update);document.addEventListener('visibilitychange',update);return()=>{window.removeEventListener('focus',update);window.removeEventListener('blur',update);document.removeEventListener('visibilitychange',update);};},[]);
  const [longReply,setLongReply]=useState(false),[receding,setReceding]=useState(false);
  const sending=useRef(false);
  const contextSupported=state?.uiCapabilities?.interactionContext===1;
  const enabled=canMessage&&contextSupported;
  const uncertain=progress.kind==='unconfirmed',busy=progress.kind==='sending';
  const focus=state?.notifications.find(n=>n.id===session.focusId);
  const parentId=turn?.id??message?.turnId;
  const reply=progress.kind==='result'?undefined:progress.kind==='failed'?c.inlineFailureHint:turn?.interactionResponse?.text??turn?.finalResponse;
  const patch=(value:Parameters<typeof patchInline>[1])=>patchInline(runId,value);
  const feedback=progress.kind!=='idle'&&!session.feedbackHidden;
  const status=({sending:c.inlineSending,unconfirmed:c.inlineUnconfirmed,accepted:c.inlineAccepted,queued:c.inlineQueued,running:c.inlineWorking,failed:c.inlineFailed,approval:c.inlineApproval,result:c.inlineResult,reply:turn?.interactionResponse?.kind==='clarification'?c.inlineClarification:turn?.interactionResponse?.kind==='waiting'?c.inlineWaiting:c.inlineReply,sent:c.inlineAccepted,idle:''})[progress.kind];

  useLayoutEffect(()=>{const el=input.current;if(el){el.style.height='auto';el.style.height=Math.min(96,el.scrollHeight)+'px';}},[session.draft,session.expanded]);
  useEffect(()=>{setLongReply(false);},[turn?.id]);
  useEffect(()=>{
    if(!state||!message||message.status==='sent')return;
    const entry=state.inbox.find(i=>matchesInput(state,message,i));
    const receivedTurn=entry&&state.turns.find(t=>t.inputId===entry.id);
    if(entry&&receivedTurn){
      useOutgoingMessages.setState(s=>({messages:s.messages.map(m=>m.key===message.key?{...m,status:'sent',inputId:entry.id,turnId:receivedTurn.id}:m)}));
      if(inlineSession(runId).draft.trim()===message.content.trim())patchInline(runId,{draft:''});
    }
  },[state?.inbox,state?.turns,message?.key,message?.status]);

  useEffect(()=>{
    setReceding(false);
    if(!state||session.feedbackHidden||!mayRecede(commandProgress(state,message))||session.draft||session.expanded||!pageActive||longReply)return;
    // Presentation expiry only; history and runtime work are never deleted or cancelled.
    let exitTimer:ReturnType<typeof setTimeout>|undefined;
    const timer=setTimeout(()=>{setReceding(true);exitTimer=setTimeout(()=>patchInline(runId,{activeKey:undefined,focusId:undefined}),220);},12000);
    return()=>{clearTimeout(timer);clearTimeout(exitTimer);};
  },[runId,progress.kind,turn?.id,turn?.interactionResponse?.kind,progress.proposals.length,session.draft,session.expanded,session.feedbackHidden,pageActive,longReply]);
  useEffect(()=>BackDispatcher.register('xiaoyi.inline.'+instanceId,()=>{
    if(session.expanded){KeyboardService.hide();patchInline(runId,{expanded:false});return true;}
    return false;
  // Dismiss only this lock-screen input before the OS lock guard (10000).
  // Returning false leaves all underlying navigation blocked while locked.
  },10010),[runId,session.expanded,instanceId]);
  useEffect(()=>{
    const guard=(e:BeforeUnloadEvent)=>{if(inlineSession(runId).draft.trim()||uncertain){e.preventDefault();e.returnValue='';}};
    window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard);
  },[runId,uncertain]);

  function observation(modality:InteractionContext['modality']):InteractionContext{
    const host=root.current?.closest('.xy-surface,[data-inline-host]'),frame=host?.getBoundingClientRect(),dock=root.current?.getBoundingClientRect();
    const overlay=root.current?.querySelector('.xy-inline-feedback-layer')?.getBoundingClientRect();
    const visibleBottom=dock&&(overlay?.height?Math.min(dock.top,overlay.top):dock.top);
    const visible=new Set<string>();
    host?.querySelectorAll<HTMLElement>('[data-command-notification]').forEach(el=>{
      const rect=el.getBoundingClientRect(),id=el.dataset.commandNotification;
      if(id&&frame&&visibleBottom!==undefined&&rect.width>0&&rect.bottom>frame.top+42&&rect.top<visibleBottom&&state?.notifications.some(n=>n.id===id))visible.add(id);
    });
    return {version:1,surface,modality,visibleNotificationIds:[...visible].slice(0,12),focusNotificationId:focus?.id??null,...(parentId?{replyToTurnId:parentId}:{})};
  }
  async function send(content:string,modality:InteractionContext['modality']='text',retry=false){
    if(!state||!enabled||pending||sending.current||!content.trim())return;
    if(uncertain&&!retry)return;
    const params=retry&&message?message.params:{requestId:crypto.randomUUID(),content:content.trim(),context:{source:'assistant',interaction:observation(modality)}};
    const key=outgoingKey(runId,'user.message.submit',params);
    sending.current=true;patch({activeKey:key,expanded:false,notice:'',feedbackCollapsed:false,feedbackHidden:false});KeyboardService.hide();
    try{
      await deliverMessage(runId,'user.message.submit',params,call);
      if(inlineSession(runId).draft.trim()===content.trim())patchInline(runId,{draft:''});
    }catch{ /* Exact uncertain send is retained by outgoingMessages; retry reuses the frozen context. */ }
    finally{sending.current=false;}
  }
  function openText(){
    patch({expanded:true,notice:'',feedbackCollapsed:false});
    requestAnimationFrame(()=>input.current?.focus());
  }
  const voiceInput=useInputVoice({scope:runId+':'+surface,enabled:enabled&&!pending&&!uncertain&&!busy,
    preview:!!state?.readOnly,empty:!session.draft.trim(),onTap:openText,
    onText:text=>{patchInline(runId,{draft:text});void send(text,'voice_transcription');},
    onError:code=>patch({feedbackCollapsed:false,notice:code==='unavailable'?c.voiceUnavailable:['not-allowed','service-not-allowed'].includes(code)?c.voiceDenied:c.voiceRetry})});
  const voice=voiceInput.phase,activeVoice=voiceInput.active;
  const hideFeedback=()=>patch({feedbackHidden:true,notice:''});
  if(!state)return null;
  return <footer data-command-surface={surface} ref={root} className={'home-dock xy-inline '+(session.expanded?'is-editing':'')} data-keep-keyboard="true">
    <div className="xy-inline-feedback-layer">
    {(feedback||session.notice||activeVoice||voice==='cancelled')&&(!session.feedbackCollapsed||activeVoice||voice==='cancelled')&&<section className={"xy-command-feedback refractive"+(receding?" is-receding":"")} aria-label={c.inlineFeedback}>
      {activeVoice||voice==='cancelled'?<VoiceFeedback phase={voice} preview={!!state.readOnly}/>:<>
        <header><AppBadge appId="assistant" compact/><b>{feedback?status:c.name}</b><button type="button" aria-label={c.inlineDismiss} onClick={()=>{KeyboardService.hide();patch({expanded:false,notice:'',feedbackCollapsed:true});}}><ChevronDown size={16}/></button><button type="button" aria-label={c.inlineHide} title={c.inlineHideHint} onClick={hideFeedback}><X size={16}/></button></header>
        {feedback&&message&&<p className="xy-command-echo">{message.content}</p>}
        {session.notice&&<p role="status">{session.notice}</p>}
        {feedback&&<div role="status" aria-live="polite">
          {reply&&<><p className={'xy-command-answer '+(longReply?'':'is-brief')}>{reply}</p>{reply.length>110&&<button className="xy-inline-more" onClick={()=>setLongReply(!longReply)}>{longReply?c.less:c.expand}</button>}</>}
          {uncertain&&<button className="xy-command-retry" disabled={!enabled||pending} onClick={()=>void send(message?.content??'', 'text',true)}>{c.inlineRetry}</button>}
          {'related' in progress&&progress.related?.map(p=><button className="xy-command-result" key={p.id} onClick={()=>{KeyboardService.hide();if(onOpenProposal)onOpenProposal(p.id);else pushX('proposal:'+p.id);}}><span>{p.summary}</span><small>{p.status==='executed'?c.inlineExecuted:p.status==='failed'?c.inlineFailed:c.inlineCancelled}</small></button>)}
          {progress.proposals.map(p=><div className="xy-command-proposal" key={p.id}><DecisionRow id={p.id} onOpen={()=>{KeyboardService.hide();if(onOpenProposal)onOpenProposal(p.id);else pushX('proposal:'+p.id);}}/></div>)}
        </div>}
      </>}
    </section>}
    {feedback&&session.feedbackCollapsed&&!activeVoice&&<div className="xy-command-peek-row"><button type="button" className="xy-command-peek" onClick={()=>patch({feedbackCollapsed:false})}><AppBadge appId="assistant" compact/><span>{status}</span><ChevronUp size={14}/></button><button type="button" className="xy-command-hide" aria-label={c.inlineHide} title={c.inlineHideHint} onClick={hideFeedback}><X size={16}/></button></div>}
    </div>
    {session.expanded&&(parentId||focus)&&<div className="xy-inline-scope"><span>{parentId?c.inlineContinue:c.inlineFocus+' · '+focus?.title}</span><button type="button" aria-label={c.inlineNewTopic} onClick={()=>patch({activeKey:undefined,focusId:undefined})} disabled={uncertain||busy}><X size={14}/></button></div>}
    <form {...voiceInput.gesture} data-voice-phase={voice} data-voice-empty={!session.draft.trim()} className={"command refractive xy-inline-command"+(session.expanded?" is-typing":"")} onSubmit={e=>{e.preventDefault();void send(input.current?.value??session.draft);}}>
      {session.expanded?<><AppBadge appId="assistant"/><textarea ref={input} rows={1} maxLength={10000} aria-label={c.ask} placeholder={c.ask} value={session.draft} readOnly={busy||uncertain} onChange={e=>patch({draft:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.nativeEvent.keyCode!==229){e.preventDefault();void send(input.current?.value??session.draft);}}}/></>:<button type="button" className="xy-hold-target" onClick={openText}><AppBadge appId="assistant"/><span>{session.draft?c.inlineDraft:c.ask}</span></button>}
      {session.expanded&&session.draft.trim()?<button type="submit" data-voice-exclude className="mic xy-send" aria-label={c.send} disabled={!enabled||pending||busy||uncertain} onPointerDown={e=>e.preventDefault()}><ArrowUp size={20}/></button>:<button type="button" className="mic xy-hold-target" aria-label={c.voiceHold} {...voiceInput.keyboard} onClick={()=>patch({feedbackCollapsed:false,notice:!enabled?(state.readOnly?c.voicePreview:c.inlineNotReady):c.voiceHoldHint})}><Mic/></button>}
    </form>
    {session.expanded&&!enabled&&<small className="xy-inline-limitation">{state.readOnly?c.inlineReadOnly:!contextSupported?c.inlineUpgrade:c.inlineNotReady}</small>}
  </footer>;
}
