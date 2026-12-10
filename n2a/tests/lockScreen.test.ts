import { beforeEach, describe, expect, it } from 'vitest';
import { LockScreenService } from '../os/LockScreenService';
import { KeyboardService } from '../os/keyboard/KeyboardService';
import { SystemShadeService } from '../os/SystemShadeService';
import NotificationService from '../os/NotificationService';
import { resetAllOsStores, snapshotOsStores } from '../os/createOsStore';

beforeEach(() => resetAllOsStores());

describe('lock screen lifecycle', () => {
  it('closes input and shade overlays without losing notifications', () => {
    SystemShadeService.open('notifications');
    KeyboardService.show();
    const message = NotificationService.push({ appId: 'wechat', title: 'A message', body: 'Hello' });
    LockScreenService.lock();
    expect(KeyboardService.isVisible()).toBe(false);
    expect(SystemShadeService.isOpen()).toBe(false);
    expect(snapshotOsStores().lockScreen).toEqual({ locked: true });
    expect(NotificationService.getState().items).toEqual([message]);
    LockScreenService.unlock();
    expect(NotificationService.getState().items).toEqual([message]);
  });

  it('keeps incoming notifications while locked and resets with the simulator', () => {
    LockScreenService.lock();
    NotificationService.push({ appId: 'sms', title: 'SMS', body: 'Arrived while locked' });
    expect(LockScreenService.getState().locked).toBe(true);
    expect(NotificationService.getState().unreadCount).toBe(1);
    resetAllOsStores();
    expect(LockScreenService.getState().locked).toBe(false);
    expect(NotificationService.getState().items).toEqual([]);
  });
});
