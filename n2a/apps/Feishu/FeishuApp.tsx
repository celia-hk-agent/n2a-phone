import React, { useEffect, useRef, useState } from 'react';
import { MemoryRouter, Routes, Route, useLocation, useParams } from 'react-router-dom';
import { useAppNavigationHandler } from '../../os/hooks/useAppNavigationHandler';
import { useAppStrings } from '../../os/useAppStrings';
import * as TimeService from '../../os/TimeService';
import { useFeishuStore } from './state';
import { useFeishuGestures } from './hooks/useFeishuGestures';
import { useAppNavigate } from './navigation';
import { strings } from './res/strings';
import { stringsEn } from './res/strings.en';
import { IcBack, IcGroup, IcSend } from './res/icons';
import type { FeishuChat } from './types';

const AVATAR_COLORS = ['#3370ff', '#00b2b2', '#7f3bf5', '#f5803e', '#34c724', '#e5468c'];
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));
const two = (n: number) => String(n).padStart(2, '0');
const lastAt = (chat: FeishuChat) => chat.messages.length ? chat.messages[chat.messages.length - 1].timestamp : 0;

function dayKey(ts: number) {
  const d = TimeService.fromTimestamp(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function clock(ts: number) {
  const d = TimeService.fromTimestamp(ts);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}

function shortTime(ts: number, yesterday: string) {
  const now = TimeService.now();
  if (dayKey(ts) === dayKey(now)) return clock(ts);
  if (dayKey(ts) === dayKey(now - 86400000)) return yesterday;
  const d = TimeService.fromTimestamp(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function Avatar({ name, group, size = 44 }: { name: string; group?: boolean; size?: number }) {
  const color = AVATAR_COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return <div className="flex-shrink-0 rounded-full flex items-center justify-center text-white font-semibold" style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}>
    {group ? <IcGroup size={size * 0.46} /> : [...name][0]}
  </div>;
}

function ChatList() {
  const t = useAppStrings(strings, stringsEn);
  const chats = useFeishuStore(s => s.chats);
  const { bindTap } = useFeishuGestures();
  const sorted = [...chats].sort((a, b) => lastAt(b) - lastAt(a));
  return <div className="h-full pt-10 flex flex-col" style={{ background: 'var(--lg-canvas)' }} data-status-bar-foreground="dark">
    <header className="px-5 pt-3 pb-4">
      <div className="text-xs mb-1" style={{ color: 'var(--lg-muted)' }}>{t.title}</div>
      <h1 className="text-3xl font-bold" style={{ color: 'var(--lg-ink)' }}>{t.messages}</h1>
    </header>
    <div className="flex-1 overflow-y-auto px-3 pb-6" data-scroll-container="chat-list" data-scroll-direction="vertical">
      {!sorted.length && <p className="p-8 text-center" style={{ color: 'var(--lg-muted)' }}>{t.empty}</p>}
      {!!sorted.length && <div className="lg-surface overflow-hidden" style={{ borderRadius: 'var(--lg-radius)' }}>
        {sorted.map((chat, i) => {
          const last = chat.messages[chat.messages.length - 1];
          return <button key={chat.id} className="flex w-full items-center gap-3 px-4 py-3 text-left min-h-[68px]" style={i ? { borderTop: '1px solid var(--lg-divider)' } : undefined}
            aria-label={chat.title} {...bindTap('feishu.chat.open', { params: { id: chat.id } })}>
            <Avatar name={chat.title} group={chat.kind === 'group'} />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <b className="truncate text-[15px]" style={{ color: 'var(--lg-ink)' }}>{chat.title}</b>
                {last && <span className="flex-shrink-0 text-xs" style={{ color: 'var(--lg-muted)' }}>{shortTime(last.timestamp, t.yesterday)}</span>}
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <p className="truncate text-[13px]" style={{ color: 'var(--lg-secondary)' }}>
                  {last ? `${chat.kind === 'group' ? `${last.isSelf ? t.you : last.senderName}: ` : ''}${last.content}` : t.noMessages}
                </p>
                {!!chat.unread && <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-white text-[11px] font-semibold flex items-center justify-center"
                  style={{ background: '#f54a45' }} aria-label={fill(t.unread, { n: chat.unread })}>{chat.unread > 99 ? '99+' : chat.unread}</span>}
              </div>
            </div>
          </button>;
        })}
      </div>}
    </div>
  </div>;
}

function ChatPage() {
  const { id } = useParams();
  const t = useAppStrings(strings, stringsEn);
  const chat = useFeishuStore(s => s.chats.find(c => c.id === id));
  const me = useFeishuStore(s => s.user.name);
  const { bindBack, bindTap } = useFeishuGestures();
  const [body, setBody] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const count = chat?.messages.length ?? 0;
  useEffect(() => { if (id) useFeishuStore.getState().markRead(id); setBody(''); setStatus(''); }, [id]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [id, count]);
  const send = async () => {
    if (!chat || !body.trim() || sending) return;
    setSending(true); setStatus('');
    try { await useFeishuStore.getState().sendMessage(chat.id, body); setBody(''); }
    catch (error) { setStatus(String(error)); }
    finally { setSending(false); }
  };
  return <div className="h-full pt-10 flex flex-col" style={{ background: 'var(--lg-canvas)' }} data-status-bar-foreground="dark">
    <header className="flex items-center gap-3 px-3 py-2">
      <button aria-label={t.back} className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: 'var(--lg-control)', boxShadow: 'var(--lg-control-shadow)', color: 'var(--lg-ink)' }} {...bindBack()}><IcBack size={20} /></button>
      {chat && <div className="min-w-0">
        <h1 className="font-semibold text-[16px] truncate" style={{ color: 'var(--lg-ink)' }}>{chat.title}</h1>
        {chat.kind === 'group' && <p className="text-xs truncate" style={{ color: 'var(--lg-muted)' }}>{fill(t.members, { n: chat.members.length })}</p>}
      </div>}
    </header>
    <div ref={list} className="flex-1 overflow-y-auto px-3 pb-3" data-scroll-container="chat-messages" data-scroll-direction="vertical">
      {!chat ? <p className="p-8 text-center" style={{ color: 'var(--lg-muted)' }}>{t.missing}</p> : chat.messages.map((m, i) => {
        const self = m.isSelf || m.senderName === me;
        const newDay = !i || dayKey(chat.messages[i - 1].timestamp) !== dayKey(m.timestamp);
        return <React.Fragment key={m.id}>
          {newDay && <div className="text-center text-[11px] my-3" style={{ color: 'var(--lg-muted)' }}>{shortTime(m.timestamp, t.yesterday)}{dayKey(m.timestamp) === dayKey(TimeService.now()) ? '' : ` ${clock(m.timestamp)}`}</div>}
          <div className={`flex gap-2 my-2 ${self ? 'flex-row-reverse' : ''}`}>
            <Avatar name={self ? me : m.senderName} size={34} />
            <div className={`max-w-[75%] flex flex-col ${self ? 'items-end' : 'items-start'}`}>
              {!self && chat.kind === 'group' && <span className="text-[11px] mb-0.5 px-1" style={{ color: 'var(--lg-muted)' }}>{m.senderName}</span>}
              <div className={`px-3 py-2 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${self ? 'text-white' : ''}`}
                style={self ? { background: 'var(--lg-primary)', borderRadius: '16px 4px 16px 16px' } : { background: 'var(--lg-surface)', border: '1px solid var(--lg-line)', boxShadow: 'var(--lg-control-shadow)', color: 'var(--lg-ink)', borderRadius: '4px 16px 16px 16px' }}>
                {m.content}
              </div>
            </div>
          </div>
        </React.Fragment>;
      })}
    </div>
    {chat && <footer className="flex-shrink-0 px-3 pt-2 pb-3" data-keep-keyboard="true">
      {status && <p role="status" className="text-xs mb-1 px-2" style={{ color: '#d83931' }}>{status}</p>}
      <div className="flex items-end gap-2 p-1.5 rounded-[24px]" style={{ background: 'var(--lg-control)', boxShadow: 'var(--lg-control-shadow)', border: '1px solid var(--lg-line)' }}>
        <textarea id="feishu-message" rows={1} className="flex-1 resize-none bg-transparent px-3 py-2 text-[15px] outline-none max-h-28" style={{ color: 'var(--lg-ink)' }}
          placeholder={fill(t.placeholder, { title: chat.title })} value={body} onChange={e => setBody(e.target.value)}
          {...bindTap({ kind: 'action', id: 'feishu.message.input' }, { onTrigger: () => {} })} />
        <button aria-label={sending ? t.sending : t.send} onPointerDown={e => e.preventDefault()} disabled={!body.trim() || sending}
          className="w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center text-white disabled:opacity-40" style={{ background: 'var(--lg-primary)' }}
          {...bindTap({ kind: 'action', id: 'feishu.message.send' }, { params: { id: chat.id }, onTrigger: () => { void send(); } })}><IcSend size={18} /></button>
      </div>
    </footer>}
  </div>;
}

function FeishuInner() {
  const location = useLocation();
  const { back } = useAppNavigate();
  useAppNavigationHandler('feishu', { onBack: () => { if (location.pathname === '/') return false; back(); return true; } });
  return <Routes><Route path="/" element={<ChatList />} /><Route path="/chat/:id" element={<ChatPage />} /></Routes>;
}
export default function FeishuApp() { return <MemoryRouter><FeishuInner /></MemoryRouter>; }
