import { createOsStore } from './createOsStore';
import NotificationService from './NotificationService';
import * as TimeService from './TimeService';
import { flushKey } from './debouncedPersist';
import { resolveAppStrings } from './useAppStrings';
import { getLocale } from './locale';
import { strings } from './res/agentApproval/strings';
import { stringsEn } from './res/agentApproval/strings.en';

export type ApprovalStatus = 'pending' | 'executing' | 'sent' | 'rejected' | 'expired' | 'failed';
export interface ReplyProposal {
  id: string;
  kind: 'wechat.reply' | 'email.reply';
  sourceNotificationId: string;
  sourceMessageId: string;
  recipientWxid?: string;
  recipientAddress?: string;
  sourceSubject?: string;
  recipientName: string;
  originalContent: string;
  draft: string;
  reason: string;
  producer: 'rules' | 'mock' | 'external';
  scenario?: { runId: string; stepId: string };
  status: ApprovalStatus;
  createdAt: number;
  decidedAt?: number;
  sentMessageId?: string;
  error?: string;
}
type ProposalInput = Omit<ReplyProposal, 'id' | 'status' | 'createdAt' | 'decidedAt' | 'sentMessageId' | 'error'>;
type Executor = { validate: (proposal: ReplyProposal) => boolean; send: (proposal: ReplyProposal) => string };
const store = createOsStore<{ enabled: boolean; responseDelayMs: number; proposals: ReplyProposal[] }>('agent_approvals', { enabled: false, responseDelayMs: 2000, proposals: [] });
let executor: Executor | undefined;
const labels = () => resolveAppStrings(strings, stringsEn, getLocale());
const notificationId = (id: string) => `agent-approval-${id}`;

function write(proposal: ReplyProposal) {
  const previous = store.getState().proposals.find(p => p.id === proposal.id);
  store.setState({ proposals: store.getState().proposals.map(p => p.id === proposal.id ? proposal : p) });
  flushKey('agent_approvals');
  if (proposal.producer === 'mock' && proposal.status === 'sent' && previous?.status !== 'sent') {
    // Replace the proposal's notification with its result, retaining source grouping.
    NotificationService.dismiss(notificationId(proposal.id));
    NotificationService.push({
      id: notificationId(proposal.id), approvalId: proposal.id,
      title: `${labels().mockResult} · ${proposal.recipientName}`, body: proposal.draft,
      autoCancel: false, importance: 'default',
    });
    return;
  }
  NotificationService.update(notificationId(proposal.id), {
    title: `${labels()[proposal.status]} · ${proposal.recipientName}`,
    body: proposal.draft, read: proposal.status !== 'pending',
  });
}
function show(proposal: ReplyProposal) {
  if (NotificationService.getState().items.some(n => n.approvalId === proposal.id)) return;
  NotificationService.push({
    id: notificationId(proposal.id), approvalId: proposal.id,
    title: `${labels().title} · ${proposal.recipientName}`, body: proposal.draft,
    autoCancel: false, importance: 'high',
  });
}

/** Durable proposal/decision data; execution callbacks are installed by the opted-in agent. */
export const AgentApprovalService = {
  getState: store.getState,
  subscribe: (listener: () => void) => store.subscribe(listener),
  registerExecutor(next: Executor) { executor = next; },
  setEnabled(enabled: boolean) { store.setState({ enabled }); flushKey('agent_approvals'); },
  setResponseDelay(responseDelayMs: number) { store.setState({ responseDelayMs }); flushKey('agent_approvals'); },
  submit(input: ProposalInput): ReplyProposal {
    const prior = store.getState().proposals.find(p => p.kind === input.kind &&
      p.sourceNotificationId === input.sourceNotificationId && p.sourceMessageId === input.sourceMessageId &&
      p.recipientWxid === input.recipientWxid && p.recipientAddress === input.recipientAddress);
    if (prior) { if (prior.status === 'pending') show(prior); return prior; }
    const proposal: ReplyProposal = { ...input, id: crypto.randomUUID(), status: 'pending', createdAt: TimeService.now() };
    if (!executor?.validate(proposal)) throw new Error('Source message is no longer actionable');
    store.setState({ proposals: [proposal, ...store.getState().proposals] });
    flushKey('agent_approvals'); show(proposal);
    return proposal;
  },
  bindScenario(id: string, scenario: NonNullable<ReplyProposal['scenario']>) {
    const proposal = store.getState().proposals.find(p => p.id === id);
    if (proposal && !proposal.scenario) write({ ...proposal, scenario });
  },
  invalidateChanged() {
    if (!executor) return;
    for (const proposal of store.getState().proposals) {
      if (proposal.status === 'pending' && !executor.validate(proposal)) write({ ...proposal, status: 'expired', decidedAt: TimeService.now() });
    }
  },
  restorePending() {
    // Never replay an interrupted execution automatically after a reload.
    for (const proposal of store.getState().proposals) {
      if (proposal.status === 'executing') write({ ...proposal, status: 'failed', error: 'Interrupted execution; inspect chat history before retrying' });
    }
    this.invalidateChanged();
    store.getState().proposals.filter(p => p.status === 'pending').forEach(show);
  },
  /** Called by the user's notification-card controls. Deliberately not an agent RPC. */
  decide(id: string, decision: 'approve' | 'reject', editedDraft?: string): ReplyProposal {
    const proposal = store.getState().proposals.find(p => p.id === id);
    if (!proposal) throw new Error('Proposal not found');
    if (proposal.status !== 'pending') return proposal; // Double-clicks cannot send twice.
    if (decision === 'reject') {
      const rejected = { ...proposal, status: 'rejected' as const, decidedAt: TimeService.now() };
      write(rejected); return rejected;
    }
    if (!executor) throw new Error(labels().unavailable);
    if (!executor.validate(proposal)) {
      const expired = { ...proposal, status: 'expired' as const, decidedAt: TimeService.now() };
      write(expired); return expired;
    }
    const draft = (editedDraft ?? proposal.draft).trim();
    if (!draft || draft.length > 10000) throw new Error(labels().invalidDraft);
    const executing = { ...proposal, draft, status: 'executing' as const, decidedAt: TimeService.now() };
    write(executing);
    try {
      const sentMessageId = executor.send(executing);
      const sent = { ...executing, status: 'sent' as const, sentMessageId };
      write(sent); return sent;
    } catch (error) {
      const failed = { ...executing, status: 'failed' as const, error: error instanceof Error ? error.message : String(error) };
      write(failed); return failed;
    }
  },
};
