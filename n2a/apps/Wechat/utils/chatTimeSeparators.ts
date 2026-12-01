import * as TimeService from '../../../os/TimeService';
import type { Message } from '../types';

/** WeChat shows a time row before the first message and after a gap of more than five minutes. */
export const CHAT_TIME_GAP_MS = 5 * 60 * 1000;

export type ChatTimeStrings = {
  chat_time_today: string;
  chat_time_yesterday: string;
  chat_time_month_day: string;
  chat_time_year_month_day: string;
};

export type ChatRow =
  | { kind: 'message'; msg: Message }
  | { kind: 'time'; id: string; timestamp: number };

const pad = (n: number) => String(n).padStart(2, '0');

/** "今天 09:06" / "昨天 18:30" / "10月17日 18:20" / "2025年10月17日 18:20", relative to simulated `now`. */
export function formatChatTime(timestamp: number, now: number, t: ChatTimeStrings): string {
  const date = TimeService.fromTimestamp(timestamp);
  const today = TimeService.fromTimestamp(now);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const dayStart = (d: Date) => TimeService.fromLocalParts(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((dayStart(today) - dayStart(date)) / 86400000);
  const fill = (template: string) => template
    .replace('{{time}}', time).replace('{{y}}', String(date.getFullYear()))
    .replace('{{m}}', String(date.getMonth() + 1)).replace('{{d}}', String(date.getDate()));
  if (days === 0) return fill(t.chat_time_today);
  if (days === 1) return fill(t.chat_time_yesterday);
  return fill(date.getFullYear() === today.getFullYear() ? t.chat_time_month_day : t.chat_time_year_month_day);
}

/**
 * Display rows with computed time separators. Stored messages are not changed: a stored `time` row
 * (written by local sends) already marks its message, so no computed row is added next to it.
 */
export function withTimeSeparators(messages: Message[]): ChatRow[] {
  const rows: ChatRow[] = [];
  let previous: number | null = null;
  let marked = false;
  for (const msg of messages) {
    if (msg.type === 'time') {
      rows.push({ kind: 'message', msg });
      marked = true;
      continue;
    }
    if (!marked && (previous === null || msg.timestamp - previous > CHAT_TIME_GAP_MS)) {
      rows.push({ kind: 'time', id: `time-row-${msg.id}`, timestamp: msg.timestamp });
    }
    rows.push({ kind: 'message', msg });
    previous = msg.timestamp;
    marked = false;
  }
  return rows;
}
