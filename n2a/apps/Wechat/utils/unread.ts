import type { Message } from '../types';

// Older task fixtures omit `read`; their historical messages start as read.
export function isUnreadMessage(message: Message, ownerWxid: string): boolean {
  return message.read === false && message.senderId !== ownerWxid
    && message.type !== 'time' && message.type !== 'system';
}

export function unreadCount(messages: Message[], ownerWxid: string): number {
  return messages.filter(message => isUnreadMessage(message, ownerWxid)).length;
}

export function readThrough(messages: Message[], ownerWxid: string, throughMessageId: string): Message[] {
  const end = messages.findIndex(message => message.id === throughMessageId);
  if (end < 0) return messages;
  return messages.map((message, index) => index <= end && isUnreadMessage(message, ownerWxid)
    ? { ...message, read: true } : message);
}
