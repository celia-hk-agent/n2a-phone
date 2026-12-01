import { createAppStoreWithActions } from '../../os/createAppStore';
import * as TimeService from '../../os/TimeService';
import { FEISHU_CONFIG } from './data';
import type { FeishuChat, FeishuMessage } from './types';

interface FeishuState { user: { name: string }; chats: FeishuChat[] }
interface FeishuActions {
  markRead: (chatId: string) => void;
  sendMessage: (chatId: string, content: string) => FeishuMessage;
}
const nextId = () => `feishu-${TimeService.now()}-${crypto.randomUUID()}`;
export const useFeishuStore = createAppStoreWithActions<FeishuState, FeishuActions>('feishu', FEISHU_CONFIG, (set, get) => ({
  markRead(chatId) {
    set({ chats: get().chats.map(c => c.id === chatId && c.unread ? { ...c, unread: 0 } : c) });
  },
  sendMessage(chatId, content) {
    if (!content.trim()) throw new Error('Message is required');
    const message: FeishuMessage = { id: nextId(), senderName: get().user.name, content: content.trim(), timestamp: TimeService.now(), isSelf: true };
    set({ chats: get().chats.map(c => c.id === chatId ? { ...c, unread: 0, messages: [...c.messages, message] } : c) });
    return message;
  },
}));
