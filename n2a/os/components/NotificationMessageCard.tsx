import React from 'react';
import { Bell, X } from 'lucide-react';
import type { OSNotification } from '../types';
import { NotificationService } from '../NotificationService';
import { useOsT } from '../i18n';
import { useLocale } from '../locale';
import * as TimeService from '../TimeService';
import './NotificationMessageCard.css';

/** Full, selectable text on both notification surfaces, without action approval. */
export function NotificationMessageCard({ item }: { item: OSNotification }) {
  const t = useOsT();
  const locale = useLocale();
  return <article className="notification-message-card" data-notification-id={item.id}>
    <header>
      {item.iconUrl ? <img src={item.iconUrl} alt="" /> : <Bell size={25} />}
      <strong>{item.title}</strong>
      {!item.read && <span className="notification-message-unread" />}
      <time>{TimeService.fromTimestamp(item.timestamp).toLocaleTimeString(locale === 'en' ? 'en-GB' : 'zh-CN', { hour: '2-digit', minute: '2-digit' })}</time>
      <button aria-label={`${t('清除通知')}：${item.title}`} onClick={() => NotificationService.dismiss(item.id)}><X size={14} /></button>
    </header>
    <p>{item.body}</p>
  </article>;
}
