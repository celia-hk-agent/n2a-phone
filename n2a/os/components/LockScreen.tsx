import { useSystemTime } from '../hooks/useSystemTime';
import { useNotificationGroups } from './useNotificationGroups';
import { AgentApprovalCard } from './AgentApprovalCard';
import { NotificationMessageCard } from './NotificationMessageCard';
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BatteryMedium, Bell, ChevronUp, LockKeyhole, Signal, Wifi, X } from 'lucide-react';
import { LockScreenService } from '../LockScreenService';
import { NotificationService } from '../NotificationService';
import { PendingIntent } from '../PendingIntent';
import { useOsStateStore } from '../OsStateStore';
import { getAppManifest, getLocalizedAppName } from '../data/appRegistry';
import { loadLauncherLayout } from '../launcher/storage';
import { useOsT } from '../i18n';
import { useLocale } from '../locale';
import * as TimeService from '../TimeService';
import type { OSNotification } from '../types';
import { AppIcon } from './AppIcon';
import './LockScreen.css';

export const LockScreen: React.FC = () => {
  const t = useOsT();
  const locale = useLocale();
  const notifications = useSyncExternalStore(NotificationService.subscribe, NotificationService.getState);
  const groups = useNotificationGroups(notifications.items);
  const battery = useOsStateStore(s => s.hardware.battery);
  const wifi = useOsStateStore(s => s.settings.global.wifiEnabled);
  const [wallpaper] = useState(() => loadLauncherLayout().wallpaper.imageUrl);
  const now = useSystemTime();
  const [drag, setDrag] = useState(0);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const unlockButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    unlockButton.current?.focus({ preventScroll: true });
  }, []);

  const date = TimeService.fromTimestamp(now);
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const dateLabel = date.toLocaleDateString(locale === 'en' ? 'en-US' : 'zh-CN', {
    month: 'long', day: 'numeric', weekday: 'long',
  });

  const openNotification = (item: OSNotification) => {
    LockScreenService.unlock();
    if (item.autoCancel !== false) NotificationService.dismiss(item.id);
    else NotificationService.markRead(item.id);
    if (item.pendingIntent) PendingIntent.send(item.pendingIntent);
    else if (item.appId) window.__OS__?.openApp(item.appId, item.route);
  };

  return (
    <section className="lock-screen" aria-label={t('锁屏')} role="dialog" aria-modal="true"
      style={{ backgroundImage: `linear-gradient(180deg, rgba(5,12,28,.18), rgba(5,12,28,.55)), url(${JSON.stringify(wallpaper)})` }}>
      <div className="lock-screen-status" aria-hidden="true">
        <span>{t('移动网络')}</span>
        <span><Signal size={13} />{wifi && <Wifi size={13} />}{battery.percent}%<BatteryMedium size={20} /></span>
      </div>
      <div className="lock-screen-content" style={{ transform: `translateY(-${drag * .35}px)`, opacity: 1 - drag / 600 }}>
        <div className="lock-screen-clock">
          <LockKeyhole size={20} strokeWidth={1.6} aria-hidden="true" />
          <time className="lock-screen-time">{time}</time>
          <div className="lock-screen-date">{dateLabel}</div>
        </div>
        <div className="lock-screen-notifications" aria-label={t('消息通知')} aria-live="polite">
          {notifications.items.length > 0 ? (
            <>
              <div className="lock-screen-notification-heading">
                <span>{t('通知')} · {notifications.items.length}</span>
                <button onClick={() => NotificationService.clearAll()}>{t('清除全部')}</button>
              </div>
              {groups.map(({ notification: item, approvals }) => {
                if (item.approvalId) return <AgentApprovalCard key={item.id} approvalId={item.approvalId} />;
                if (item.displayStyle === 'message') return <NotificationMessageCard key={item.id} item={item} />;
                const manifest = item.appId ? getAppManifest(item.appId) : null;
                const minutes = Math.max(0, Math.floor((now - item.timestamp) / 60000));
                return (
                  <div key={item.id} className={`notification-group${approvals.length ? ' has-approval' : ''}`} data-notification-group={item.id}>
                    <article className="lock-screen-notification" data-notification-id={item.id}>
                      <button className="lock-screen-notification-open" onClick={() => openNotification(item)}>
                        <span className="lock-screen-app-icon">
                          {manifest ? <AppIcon manifest={manifest} size={32} radius={9} showShadow={false} /> : <Bell size={23} />}
                        </span>
                        <span className="lock-screen-message">
                          <span className="lock-screen-app-name">{manifest ? getLocalizedAppName(manifest.id) : t('系统通知')}</span>
                          <strong>{item.title}</strong>
                          {item.body && <span className="lock-screen-message-body">{item.body}</span>}
                        </span>
                        <span className="lock-screen-message-time">{minutes < 1 ? t('刚刚') : minutes < 60 ? `${minutes}${t('分钟前')}` : TimeService.fromTimestamp(item.timestamp).toLocaleTimeString(locale === 'en' ? 'en-GB' : 'zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
                      </button>
                      <button className="lock-screen-dismiss" aria-label={`${t('清除通知')}：${item.title}`} onClick={() => NotificationService.dismiss(item.id)}><X size={13} /></button>
                    </article>
                    {approvals.map(approval => <AgentApprovalCard key={approval.id} approvalId={approval.approvalId!} attached />)}
                  </div>
                );
              })}
            </>
          ) : <div className="lock-screen-empty"><Bell size={19} strokeWidth={1.5} /><span>{t('暂无新通知')}</span></div>}
        </div>
      </div>
      <div className="lock-screen-unlock-area"
        onPointerDown={event => {
          if (event.button !== 0) return;
          gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          // Capture on the button when dragging starts there, so a normal tap
          // still dispatches its click to the unlock button rather than the parent.
          const target = (event.target as Element).closest('button') ?? event.currentTarget;
          target.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = gesture.current;
          if (start?.id === event.pointerId) setDrag(Math.min(200, Math.max(0, start.y - event.clientY)));
        }}
        onPointerUp={event => {
          const start = gesture.current;
          gesture.current = null;
          setDrag(0);
          if (start?.id === event.pointerId && start.y - event.clientY > 55 && Math.abs(event.clientX - start.x) < 100) LockScreenService.unlock();
        }}
        onPointerCancel={() => { gesture.current = null; setDrag(0); }}>
        <button ref={unlockButton} className="lock-screen-unlock" onClick={() => LockScreenService.unlock()}>
          <ChevronUp size={20} aria-hidden="true" /><span>{t('上滑或点击解锁')}</span>
        </button>
        <span className="lock-screen-home-indicator" />
      </div>
    </section>
  );
};
