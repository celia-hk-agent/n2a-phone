import type { NavigationDeclaration } from './navigation.types';
export const NAVIGATION_DECLARATION = {
  app: 'feishu',
  routes: [
    { path: '/', component: 'ChatList', params: {}, entryPoint: 'home', queryParams: {}, description: 'Chats, latest first', scrollContainers: [{ name: 'chat-list', direction: 'vertical', description: 'Chats' }], uiStates: [{ id: 'chats.base', search: {}, description: 'Chat list' }] },
    { path: '/chat/:id', component: 'ChatPage', params: { id: 'string' }, entryPoint: 'deepLink', queryParams: {}, description: 'One chat', scrollContainers: [{ name: 'chat-messages', direction: 'vertical', description: 'Messages' }], uiStates: [{ id: 'chat.base', search: {}, description: 'Read and send', actions: [
      { id: 'feishu.message.input', label: 'Message', behavior: 'input', paramsSchema: { value: 'string' } },
      { id: 'feishu.message.send', label: 'Send message', behavior: 'submit', paramsSchema: { id: 'string' } },
    ] }] },
  ],
  transitions: [
    { id: 'feishu.chat.open', from: '/', to: '/chat/:id', search: {}, searchParams: {}, params: { id: 'string' }, mode: 'push', label: 'Open chat', ui: { placement: 'content', icon: 'IcLauncher', gesture: 'tap' }, dataSource: { ref: 'chats', paramMapping: { id: 'id' }, labelField: 'title' } },
  ],
  capabilities: { historyBack: true },
} as const satisfies NavigationDeclaration;
export type TransitionId = (typeof NAVIGATION_DECLARATION.transitions)[number]['id'];
