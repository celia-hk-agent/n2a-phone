import type { strings } from './strings';
export const stringsEn: Record<keyof typeof strings, string> = {
  title: 'Mail', inbox: 'Inbox', sent: 'Sent', empty: 'No messages',
  from: 'From', to: 'To', reply: 'Reply', send: 'Send reply',
  placeholder: 'Write a reply…', missing: 'Message not found', back: 'Back', sentSuccess: 'Reply sent',
};
