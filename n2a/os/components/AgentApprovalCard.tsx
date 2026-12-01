import React, { useState, useSyncExternalStore } from 'react';
import { Bot, Check, X } from 'lucide-react';
import { AgentApprovalService } from '../AgentApprovalService';
import { useAppStrings } from '../useAppStrings';
import { strings } from '../res/agentApproval/strings';
import { stringsEn } from '../res/agentApproval/strings.en';
import './AgentApprovalCard.css';

export function AgentApprovalCard({ approvalId, attached = false }: { approvalId: string; attached?: boolean }) {
  const state = useSyncExternalStore(AgentApprovalService.subscribe, AgentApprovalService.getState);
  const proposal = state.proposals.find(p => p.id === approvalId);
  const s = useAppStrings(strings, stringsEn);
  const [draft, setDraft] = useState(proposal?.draft ?? '');
  const [error, setError] = useState('');
  if (!proposal) return null;
  const pending = proposal.status === 'pending';
  const decide = (decision: 'approve' | 'reject') => {
    try { setError(''); AgentApprovalService.decide(approvalId, decision, draft); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
  };
  const hint = pending ? s.waiting : proposal.status === 'sent' ? (proposal.kind === 'email.reply' ? s.sentEmailHint : s.sentHint) : proposal.status === 'rejected' ? s.rejectedHint : proposal.status === 'expired' ? s.expiredHint : s.failedHint;
  return <article className={`agent-approval-card${attached ? ' attached' : ''}`} data-approval-id={approvalId} data-approval-status={proposal.status}
    onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
    {!attached && <div className="agent-approval-source"><span>{s.source} · {proposal.recipientName}</span><p>{proposal.originalContent}</p></div>}
    <header><span className="agent-approval-icon"><Bot size={15} /></span><div><strong>{s.title}</strong><small>{s[proposal.producer]}</small></div><span className={`agent-approval-status ${proposal.status}`}>{s[proposal.status]}</span></header>
    <label className="agent-approval-draft"><span className="sr-only">{pending ? s.draft : s.replyTo + ' ' + proposal.recipientName}</span>
      {pending ? <textarea aria-label={s.draft} rows={2} maxLength={10000} value={draft} data-keep-keyboard="true"
        onChange={e => setDraft(e.target.value)} /> : <p>{proposal.draft}</p>}
    </label>
    {pending && <div className="agent-approval-actions" data-keep-keyboard="true">
      <button type="button" data-action="agent.proposal.reject" onPointerDown={e => e.preventDefault()} onClick={() => decide('reject')}><X size={13} />{s.reject}</button>
      <button type="button" className="agent-approval-accept" data-action="agent.proposal.approve" disabled={!draft.trim()} onPointerDown={e => e.preventDefault()} onClick={() => decide('approve')}><Check size={13} />{s.accept}</button>
    </div>}
    <p className="agent-approval-hint" role="status">{hint}</p>
    {error && <p className="agent-approval-error" role="alert">{error}</p>}
  </article>;
}
