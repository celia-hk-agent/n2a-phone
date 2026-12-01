import React,{useId} from 'react';
import {Check,ChevronDown} from 'lucide-react';
import {useBridge,call} from '../../mobile/bridge';
import {AgentCommandInput} from '../../mobile/AgentCommandInput';
import {proposalActions,actionFailure} from '../../mobile/actionPresentation';
import {presentCeliaAction} from './actionPreview';
import {useUIDrafts,draftKey,setUIDraft,clearUIDraft,useUISelection,selectUIOption} from '../state';
import {useCeliaStrings} from './res/strings';

export function CeliaApproval({approvalId,attached=false}:{approvalId:string;attached?:boolean}){
 const c=useCeliaStrings(),fieldId=useId();
 const {state,decidable,pending,deciding}=useBridge();
 const drafts=useUIDrafts(s=>s.drafts);
 const selections=useUISelection(s=>s.selections);
 const p=state?.proposals.find(p=>p.id===approvalId);
 if(!p||!state)return null;
 const key=draftKey(p.id,p.version);
 const option=selections[key]||p.selectedOptionId;
 const actions=proposalActions(p,option),edits=drafts[key];
 const stale=Object.keys(drafts).filter(k=>k.startsWith(p.id+':')&&k!==key);
 const canEdit=state.uiCapabilities?.messageBodyEdits===1;
 const busy=pending||deciding?.id===p.id,enabled=decidable&&!busy&&p.status==='pending';
 async function decide(decision:string){
  try{
   await call('agent.proposals.decide',{id:p!.id,expectedVersion:p!.version,decision,...(decision==='approve'&&option?{optionId:option}:{}),...(decision==='approve'&&edits?{messageEdits:edits}:{})});
   clearUIDraft(key);
  }catch{/* Shared bridge retains drafts and displays the actual failure. */}
 }
 return <article className={'agent-approval-card celia-approval'+(attached?' attached':'')} data-approval-id={p.id} aria-busy={busy} onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>
  <header><span className="celia-orb" aria-hidden="true"/><strong>{c.name}</strong><small>{p.needsReview?c.risk:p.status==='pending'?c.pending:(c.statuses as Record<string,string>)[p.status]??p.status}</small></header>
  <p className="celia-recommendation">{p.recommendation}</p>
  {!!p.options?.length&&<label className="celia-option">{c.plan}<select value={option??''} disabled={!enabled||!!edits} onChange={e=>{selectUIOption(key,e.target.value);clearUIDraft(key);}}><option value="" disabled>{c.choose}</option>{p.options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>}
  {(!p.options?.length||option)&&actions.map((action,i)=>{
   const preview=presentCeliaAction(action,state,c),message=['wechat.messages.send','email.messages.reply'].includes(action.method);
   return <div className="celia-draft" key={i}><label htmlFor={fieldId+'-'+i}>{preview.label}</label>{preview.subject&&<small>{preview.subject}</small>}
    {message&&p.status==='pending'?<textarea id={fieldId+'-'+i} data-keep-keyboard="true" aria-label={c.draft+' · '+preview.label} rows={Math.min(5,Math.max(2,Math.ceil(preview.body.length/22)))} readOnly={!enabled||p.needsReview||!canEdit} value={edits?.[i]??preview.body} maxLength={10000} onChange={e=>setUIDraft(key,i,e.target.value)}/>:<p>{preview.body}</p>}
   </div>;
  })}
  {!canEdit&&p.status==='pending'&&<p className="celia-compatibility">{c.legacyEdits}</p>}
  {edits&&<button className="celia-text-action" onClick={()=>clearUIDraft(key)} disabled={busy}>{c.discard}</button>}
  {stale.map(k=><div className="celia-warning" key={k}><p>{c.stale}</p><details><summary>{c.oldDraft}</summary>{Object.values(drafts[k]).map((v,i)=><p key={i}>{v}</p>)}</details><button onClick={()=>clearUIDraft(k)}>{c.discard}</button></div>)}
  {p.status==='failed'&&<p role="alert">{actionFailure(p.actionResults.find(a=>a.status==='failed')?.error)}</p>}
  {p.status==='pending'&&<><div className="celia-decision"><button disabled={!enabled} onClick={()=>void decide('reject')}>{c.cancel}</button><button className="celia-primary" disabled={!enabled||p.needsReview||!!edits&&!canEdit||!!p.options?.length&&!option||!!edits&&Object.values(edits).some(v=>!v.trim())} onClick={()=>void decide('approve')}><Check size={15}/>{busy?c.working:c.allow}</button></div><details className="celia-change"><summary>{c.change}<ChevronDown size={14}/></summary><AgentCommandInput context={{source:'notification',proposalId:p.id,expectedVersion:p.version,...(option?{optionId:option}:{})}} placeholder={c.change}/></details></>}
 </article>;
}
