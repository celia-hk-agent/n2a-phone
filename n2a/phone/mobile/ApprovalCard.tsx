import {useUI} from '../ui/state';
import {useOptionalUI} from '../ui/optionalHost';
import React,{useState} from 'react';
import {Check,X} from 'lucide-react';
import {useBridge,call} from './bridge';
import {strings as s,realPhoneStrings} from '../../shared/res/phoneStrings';
import xiaoyi from '../../shared/assets/xiaoyi.png';
import {actionFailure,presentAction,proposalActions} from './actionPresentation';
import {openActionBoard} from './boardState';
import {AgentCommandInput} from './AgentCommandInput';
import '../../os/components/AgentApprovalCard.css';
function OriginalApprovalCard({approvalId,attached=false}:{approvalId:string;attached?:boolean}){
  const {state,decidable,pending,deciding,intent}=useBridge();
  const p=state?.proposals.find(p=>p.id===approvalId);
  const [selection,setSelection]=useState<{version:number;id:string}>();
  if(!p)return null;
  const decision=p.status==='pending'?(deciding?.id===p.id?deciding.decision:intent?.kind==='decision'&&intent.proposalId===p.id?intent.decision:undefined):undefined;
  const processing=decision!==undefined;
  const status=processing?(decision==='reject'?s.proposalRejecting:s.proposalDeciding):p.status==='pending'?s.awaitApproval:(s as Record<string,string>)[p.status]??p.status;
  const option=selection?.version===p.version&&p.options?.some(o=>o.id===selection.id)?selection.id:p.selectedOptionId;
  const decide=(decision:string)=>void call('agent.proposals.decide',{id:p.id,expectedVersion:p.version,decision,...(decision==='approve'&&option?{optionId:option}:{})}).catch(()=>{});
  return <article className={'agent-approval-card n2a-approval'+(attached?' attached':'')} data-approval-id={p.id} data-approval-status={p.status} aria-busy={processing} onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>
    <header><img className="n2a-assistant-icon" src={xiaoyi} alt=""/><div><strong>{s.suggestion}</strong></div><span className="agent-approval-status" role="status">{status}</span></header>
    <p className="n2a-recommendation">{p.recommendation}</p>
    {p.status==='pending'&&state?.callTransport==='twilio-human'&&proposalActions(p,option).some(action=>{const digits=String(action.params.number??'').replace(/\D/g,'').replace(/^852(?=\d{8}$)/,'');return action.method==='contacts.calls.dial'&&!/^(\d)\1{7}$/.test(digits);})&&<p className="n2a-live-approval">{realPhoneStrings.liveApproval}</p>}
    {p.needsReview&&<p className="agent-approval-error">{s.needsReview}</p>}
    {!!p.options?.length&&<label>{s.options}<select value={option??''} disabled={!decidable||pending||processing||p.status!=='pending'} onChange={e=>setSelection({version:p.version,id:e.target.value})}><option value="" disabled>{s.chooseOption}</option>{p.options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>}
    <details className="n2a-action-preview"><summary>{proposalActions(p,option).every(a=>['wechat.messages.send','email.messages.reply'].includes(a.method))?s.actions:s.actionPreview}</summary>
      {!!p.options?.length&&!option?<p>{s.selectOptionPreview}</p>:proposalActions(p,option).map((action,index)=>{const preview=presentAction(action,state!);return <div className="n2a-original-message" key={index}><span>{preview.label}</span>{preview.subject&&<small>{preview.subject}</small>}<p>{preview.body}</p></div>;})}
    </details>
    {p.status==='failed'&&<><p className="agent-approval-error">{actionFailure(p.actionResults.find(a=>a.status==='failed')?.error)}</p><button className="n2a-view-board" onClick={openActionBoard}>{s.boardRevisit}</button></>}
    {p.status==='pending'&&<AgentCommandInput context={{source:'notification',proposalId:p.id,expectedVersion:p.version,...(option?{optionId:option}:{})}} placeholder={s.commandSuggestion}/>}
    {p.status==='pending'&&<div className="agent-approval-actions"><button disabled={!decidable||pending||processing} onClick={()=>decide('reject')}><X size={13}/>{s.decline}</button><button className="agent-approval-accept" disabled={!decidable||pending||processing||p.needsReview||!!p.options?.length&&!option} onClick={()=>decide('approve')}><Check size={13}/>{s.agree}</button></div>}
  </article>;
}

export function AgentApprovalCard(props:{approvalId:string;attached?:boolean}) {
  const version=useUI(s=>s.version), optional=useOptionalUI(version);
  const Approval=optional.module?.Approval;
  return Approval ? <div className="luma-phone xy-approval-host" data-ui="xiaoyi-v3"><Approval id={props.approvalId}/></div> : <OriginalApprovalCard {...props}/>;
}
