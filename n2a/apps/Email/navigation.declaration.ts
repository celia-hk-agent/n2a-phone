import type { NavigationDeclaration } from './navigation.types';
export const NAVIGATION_DECLARATION = {
  app: 'email',
  routes: [
    { path: '/', component: 'Mailbox', params: {}, entryPoint: 'home', queryParams: {}, description: 'Inbox', scrollContainers: [{ name: 'mail-list', direction: 'vertical', description: 'Messages' }], uiStates: [{ id: 'inbox.base', search: {}, description: 'Inbox' }] },
    { path: '/sent', component: 'Mailbox', params: {}, entryPoint: 'none', queryParams: {}, description: 'Sent', scrollContainers: [{ name: 'mail-list', direction: 'vertical', description: 'Messages' }], uiStates: [{ id: 'sent.base', search: {}, description: 'Sent' }] },
    { path: '/message/:id', component: 'MessageDetail', params: { id: 'string' }, entryPoint: 'deepLink', queryParams: {}, description: 'Message', scrollContainers: [{ name: 'mail-body', direction: 'vertical', description: 'Message body' }], uiStates: [{ id: 'message.base', search: {}, description: 'Read and reply', actions: [
      { id: 'email.reply.input', label: 'Reply content', behavior: 'input', paramsSchema: { value: 'string' } },
      { id: 'email.reply.send', label: 'Send reply', behavior: 'submit', paramsSchema: { id: 'string' } },
    ] }] },
  ],
  transitions: [
    { id: 'email.inbox.open', from: '/sent', to: '/', search: {}, searchParams: {}, params: {}, mode: 'replace', label: 'Inbox', ui: { placement: 'tabbar', icon: 'IcLauncher', gesture: 'tap' } },
    { id: 'email.sent.open', from: '/', to: '/sent', search: {}, searchParams: {}, params: {}, mode: 'replace', label: 'Sent', ui: { placement: 'tabbar', icon: 'IcLauncher', gesture: 'tap' } },
    { id: 'email.message.open', from: ['/', '/sent'], to: '/message/:id', search: {}, searchParams: {}, params: { id: 'string' }, mode: 'push', label: 'Read message', ui: { placement: 'content', icon: 'IcLauncher', gesture: 'tap' }, dataSource: { ref: 'messages', paramMapping: { id: 'id' }, labelField: 'subject' } },
  ],
  capabilities: { historyBack: true },
} as const satisfies NavigationDeclaration;
export type TransitionId = (typeof NAVIGATION_DECLARATION.transitions)[number]['id'];
