import { createAppStoreWithActions } from '../../os/createAppStore';
import * as TimeService from '../../os/TimeService';
import NotificationService from '../../os/NotificationService';
import { EMAIL_CONFIG } from './data';
import type { EmailMessage } from './types';

interface EmailState { account: { name: string; address: string }; messages: EmailMessage[] }
interface EmailActions {
  receive: (input: Pick<EmailMessage, 'fromName' | 'from' | 'subject' | 'body'>, options?: { notify?: boolean }) => EmailMessage;
  markRead: (id: string) => void;
  reply: (id: string, body: string) => EmailMessage;
}
// Simulated time can repeat across page reloads and scenario runs.
const nextId = () => `mail-${TimeService.now()}-${crypto.randomUUID()}`;
export const useEmailStore = createAppStoreWithActions<EmailState, EmailActions>('email', EMAIL_CONFIG, (set, get) => ({
  receive(input, options = {}) {
    const message: EmailMessage = { ...input, id: nextId(), to: get().account.address, timestamp: TimeService.now(), read: false, folder: 'inbox' };
    set({ messages: [message, ...get().messages] });
    if (options.notify !== false) NotificationService.push({ appId: 'email', title: `${message.fromName} · ${message.subject}`, body: message.body, route: `/message/${message.id}` });
    return message;
  },
  markRead(id) {
    set({ messages: get().messages.map(m => m.id === id ? { ...m, read: true } : m) });
    NotificationService.getState().items.filter(n => n.appId === 'email' && n.route === `/message/${id}`).forEach(n => NotificationService.markRead(n.id));
  },
  reply(id, body) {
    const original = get().messages.find(m => m.id === id);
    if (!original || original.folder !== 'inbox') throw new Error('Inbox message not found');
    if (!body.trim()) throw new Error('Reply body is required');
    const message: EmailMessage = {
      id: nextId(), fromName: get().account.name, from: get().account.address, to: original.from,
      subject: original.subject.startsWith('Re: ') ? original.subject : `Re: ${original.subject}`,
      body: body.trim(), timestamp: TimeService.now(), read: true, folder: 'sent', replyTo: id,
    };
    set({ messages: [message, ...get().messages] });
    return message;
  },
}));
