import React, { useEffect, useState } from 'react';
import { MemoryRouter, Routes, Route, useLocation, useParams } from 'react-router-dom';
import { useAppNavigationHandler } from '../../os/hooks/useAppNavigationHandler';
import { useAppStrings } from '../../os/useAppStrings';
import * as TimeService from '../../os/TimeService';
import { useEmailStore } from './state';
import { useEmailGestures } from './hooks/useEmailGestures';
import { useAppNavigate } from './navigation';
import { strings } from './res/strings';
import { stringsEn } from './res/strings.en';
import { IcBack, IcSend } from './res/icons';

function Mailbox() {
  const t = useAppStrings(strings, stringsEn);
  const sent = useLocation().pathname === '/sent';
  const messages = useEmailStore(s => s.messages);
  const { bindTap } = useEmailGestures();
  const visible = messages.filter(m => m.folder === (sent ? 'sent' : 'inbox'));
  return <div className="h-full pt-10 flex flex-col bg-app-bg" data-status-bar-foreground="dark">
    <header className="p-5"><div className="text-xs text-app-text-muted mb-1">{t.title}</div><h1 className="text-3xl font-bold text-app-text">{sent ? t.sent : t.inbox}</h1></header>
    <nav className="flex gap-2 px-5 pb-4">
      <button className={`px-4 py-2 rounded-full ${!sent ? 'bg-blue-600 text-white' : 'bg-white'}`} {...(sent ? bindTap('email.inbox.open') : {})}>{t.inbox}</button>
      <button className={`px-4 py-2 rounded-full ${sent ? 'bg-blue-600 text-white' : 'bg-white'}`} {...(!sent ? bindTap('email.sent.open') : {})}>{t.sent}</button>
    </nav>
    <div className="flex-1 overflow-y-auto" data-scroll-container="mail-list" data-scroll-direction="vertical">
      {!visible.length && <p className="p-8 text-center text-app-text-muted">{t.empty}</p>}
      {visible.map(m => <button key={m.id} className="block w-full text-left p-5 border-b border-app-border bg-white" {...bindTap('email.message.open', { params: { id: m.id } })}>
        <div className="flex justify-between gap-3 mb-1"><b className="truncate">{sent ? m.to : m.fromName}</b><span className="text-xs text-app-text-muted">{TimeService.fromTimestamp(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>
        <div className={`${m.read ? '' : 'font-bold'} truncate text-app-text`}>{!m.read && <span className="text-blue-600">● </span>}{m.subject}</div>
        <p className="text-sm text-app-text-muted truncate mt-1">{m.body}</p>
      </button>)}
    </div>
  </div>;
}

function MessageDetail() {
  const { id } = useParams();
  const t = useAppStrings(strings, stringsEn);
  const message = useEmailStore(s => s.messages.find(m => m.id === id));
  const { bindBack, bindTap } = useEmailGestures();
  const [body, setBody] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const sendReply = async () => {
    if (!message || !body.trim() || sending) return;
    setSending(true); setStatus('');
    try { await useEmailStore.getState().reply(message.id, body); setBody(''); setStatus(t.sentSuccess); }
    catch (error) { setStatus(String(error)); }
    finally { setSending(false); }
  };
  useEffect(() => { if (id) useEmailStore.getState().markRead(id); setBody(''); setStatus(''); }, [id]);
  return <div className="h-full pt-10 flex flex-col bg-white" data-status-bar-foreground="dark">
    <header className="p-4 border-b border-app-border"><button aria-label={t.back} {...bindBack()}><IcBack size={22} /></button></header>
    <div className="flex-1 overflow-y-auto p-5" data-scroll-container="mail-body" data-scroll-direction="vertical">
      {!message ? <p>{t.missing}</p> : <>
        <h1 className="text-2xl font-bold mb-5 break-words">{message.subject}</h1>
        <p className="text-sm break-words">{t.from}: {message.fromName} &lt;{message.from}&gt;</p>
        <p className="text-sm text-app-text-muted break-words">{t.to}: {message.to}</p>
        <p className="text-xs text-app-text-muted mt-2">{TimeService.fromTimestamp(message.timestamp).toLocaleString()}</p>
        <div className="whitespace-pre-wrap break-words leading-7 mt-6 mb-8">{message.body}</div>
        {message.folder === 'inbox' && <section className="border-t border-app-border pt-5" data-keep-keyboard="true">
          <label htmlFor="mail-reply" className="font-bold">{t.reply}</label>
          <textarea id="mail-reply" className="block w-full p-3 mt-3 border border-app-border rounded-xl" rows={4} placeholder={t.placeholder} value={body} onChange={e => setBody(e.target.value)} {...bindTap({ kind: 'action', id: 'email.reply.input' }, { onTrigger: () => {} })} />
          <button onPointerDown={e => e.preventDefault()} disabled={!body.trim() || sending} className="mt-3 flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-40" {...bindTap({ kind: 'action', id: 'email.reply.send' }, { params: { id: message.id }, onTrigger: () => { void sendReply(); } })}><IcSend size={16} />{t.send}</button>
          <p role="status" className="mt-2 text-sm text-blue-600">{status}</p>
        </section>}
      </>}
    </div>
  </div>;
}
function EmailInner() {
  const location = useLocation();
  const { back } = useAppNavigate();
  useAppNavigationHandler('email', { onBack: () => { if (location.pathname === '/' || location.pathname === '/sent') return false; back(); return true; } });
  return <Routes><Route path="/" element={<Mailbox />} /><Route path="/sent" element={<Mailbox />} /><Route path="/message/:id" element={<MessageDetail />} /></Routes>;
}
export default function EmailApp() { return <MemoryRouter><EmailInner /></MemoryRouter>; }
