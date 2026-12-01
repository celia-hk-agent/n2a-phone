import type { strings } from './strings';
export const stringsEn: Record<keyof typeof strings, string> = {
  title: 'Feishu', messages: 'Messages', empty: 'No chats', back: 'Back', missing: 'Chat not found',
  members: '{n} members', placeholder: 'Message {title}', send: 'Send', yesterday: 'Yesterday', you: 'Me',
  noMessages: 'No messages yet', sending: 'Sending…', unread: '{n} unread',
};
