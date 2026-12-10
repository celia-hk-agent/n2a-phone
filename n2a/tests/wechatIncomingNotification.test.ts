import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWechatStore } from '../apps/Wechat/state';
import NotificationService from '../os/NotificationService';
import BroadcastBus from '../os/BroadcastBus';
import * as TimeService from '../os/TimeService';

const initial = useWechatStore.getState();
const sender = 'wxid_zhangwei_888';
beforeEach(() => {
  // Use the real store/actions; only replace browser persistence in this Node test.
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  useWechatStore.setState(initial, true);
  NotificationService.clearAll();
});

describe('incoming WeChat messages', () => {
  it('saves incoming content and posts a notification pointing to that conversation', () => {
    useWechatStore.getState().receiveMessage(sender, 'Meet downstairs');
    const chat = useWechatStore.getState().chats.find(c => c.id === sender)!;
    expect(chat.messages.at(-1)).toMatchObject({ content: 'Meet downstairs', senderId: sender });
    expect(NotificationService.getState().items[0]).toMatchObject({
      appId: 'wechat', title: '张伟', body: 'Meet downstairs', route: `/chat/${sender}`,
    });
  });

  it('keeps a muted message in chat without creating a notification', () => {
    useWechatStore.getState().updateChatSettings(sender, { isMuted: true });
    useWechatStore.getState().receiveMessage(sender, 'Quiet message');
    expect(useWechatStore.getState().chats.find(c => c.id === sender)!.messages.at(-1)?.content).toBe('Quiet message');
    expect(NotificationService.getState().items).toEqual([]);
  });

  it('ignores blocked senders without changing chat history', () => {
    useWechatStore.getState().updateContactState(sender, { isBlacklisted: true });
    const chats = useWechatStore.getState().chats;
    useWechatStore.getState().receiveMessage(sender, 'Blocked');
    expect(useWechatStore.getState().chats).toBe(chats);
    expect(NotificationService.getState().items).toEqual([]);
  });

  it('respects notification content privacy', () => {
    const state = useWechatStore.getState();
    state.updateSettings({ ...state.settings, notifications: { ...state.settings.notifications, displayMode: 'count' } });
    state.receiveMessage(sender, 'Private text');
    expect(NotificationService.getState().items[0]).toMatchObject({ title: '微信', body: '你收到了一条新消息' });
  });

  it('delivers one message per broadcast and keeps IDs unique at the same simulated time', async () => {
    const frozen = vi.spyOn(TimeService, 'now').mockReturnValue(1800000000000);
    const before = useWechatStore.getState().chats.find(c => c.id === sender)!.messages.length;
    for (let i = 0; i < 2; i++) {
      BroadcastBus.sendBroadcast({ action: 'mobilegym.wechat.INCOMING_MESSAGE', extras: { senderWxid: sender, content: `Message ${i}` } });
    }
    await Promise.resolve();
    const messages = useWechatStore.getState().chats.find(c => c.id === sender)!.messages.slice(before).filter(m => m.type === 'text');
    expect(messages).toHaveLength(2);
    expect(new Set(messages.map(m => m.id)).size).toBe(2);
    expect(NotificationService.getState().items).toHaveLength(2);
    frozen.mockRestore();
  });
});
