import type { strings } from './strings';
export const stringsEn: Record<keyof typeof strings, string> = {
  externalResult: 'Agent task result',
  title: 'Agent reply proposal', pending: 'Awaiting your approval', executing: 'Sending', sent: 'Sent',
  rejected: 'Rejected', expired: 'Proposal expired', failed: 'Send failed',
  source: 'Incoming message', replyTo: 'Reply to', draft: 'Suggested reply (editable)',
  accept: 'Approve & send', reject: 'Reject', waiting: 'Nothing is sent before you approve',
  rules: 'Rule demo', external: 'External agent', sentHint: 'Your approved reply was sent in WeChat',
  mock: 'Mock agent · Fixed rules', mockResult: 'Mock agent reply completed',
  sentEmailHint: 'Your approved email reply is available in Sent',
  replyEmailMaterials: 'Email received. I will review the meeting materials in advance. Thank you.',
  rejectedHint: 'Rejected. No message was sent.', expiredHint: 'The conversation or contact changed. Generate a proposal from the latest message.',
  failedHint: 'Unable to send. Check the contact and login state, then create a new proposal.',
  unavailable: 'Waiting for the agent connection', invalidDraft: 'Reply must contain 1–10000 characters',
  reasonConfirm: 'Detected a meeting confirmation request and prepared a reply.',
  reasonReply: 'Detected a question or reply request and prepared a draft.',
  replyConfirmTopic: 'Got it: {topic}. I will attend on time.',
  replyConfirm: 'Got it. I will attend on time.', replyGeneric: 'Got it. I will check and get back to you.',
};
