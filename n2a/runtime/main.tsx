import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { resolveAppStrings } from '../os/useAppStrings';
import { strings } from './res/strings';
import {presentAction,proposalActions} from '../phone/mobile/actionPresentation';
import type {Proposal as PhoneProposal} from '../shared/types';
import './style.css';
import '../ui/workspaceGlass.css';

const s = resolveAppStrings(strings);
const label = (value: string) => s[value as keyof typeof s] ?? value;
const time = (stamp: number) => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' }).format(stamp);
type Run = { runId: string; title: string; phase: string; createdAt: number };
type Message = { id: string; content: string; senderId: string; timestamp: number };
type Proposal = PhoneProposal & {history:unknown[]};
type State = Run & {
  storageFormat?: 'json' | 'sqlite';
  readOnly?: boolean;
  agentMetadata?: { agent?: string; model?: string };
  time: number; index: number; auto: boolean; mock: boolean; userPolicy: string;
  user: { wxid: string; name: string }; contacts: { wxid: string; name: string }[];
  chats: { id: string; messages: Message[] }[];
  emails: { id: string; folder: string; fromName: string; to: string; subject: string; body: string; timestamp: number }[];
  moments: { id: string; wxid: string; content: string; timestamp: number; likedBy: string[]; comments: { content: string }[] }[];
  notifications: { id: string; kind: string; appId: string; title: string; body: string; timestamp: number; proposalId?: string;dismissed?:boolean;attention?:boolean }[];
  proposals: Proposal[]; turns: { id: string; eventId: string; status: string; summary?: string }[];
  receipts: { eventId: string; outcome: string; timestamp: number }[];
  evaluations: { key: string; eventId: string; result: { status: string; error?: string; details?: unknown } }[];
};
async function request<T>(path: string, payload?: unknown): Promise<T> {
  const token = sessionStorage.getItem('n2a-operator-token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch('/api/n2a/' + path, {
    headers, ...(payload === undefined ? {} : { method: 'POST', body: JSON.stringify(payload) }),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error(s.offline);
  const body = await response.json();
  if (!body.ok) throw new Error(body.error?.message ?? s.error);
  return body.data as T;
}
function App() {
  const [operatorToken, setOperatorToken] = useState(sessionStorage.getItem('n2a-operator-token') ?? '');
  const [tasks, setTasks] = useState<{ id: string; title: string }[]>([]);
  const [task, setTask] = useState('meeting-task');
  const [runs, setRuns] = useState<Run[]>([]);
  const [runId, setRunId] = useState(new URLSearchParams(location.search).get('run') ?? '');
  const [state, setState] = useState<State>();
  const [tab, setTab] = useState('wechat');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [choices,setChoices]=useState<Record<string,{version:number;id:string}>>({});
  const [credential, setCredential] = useState<{ runId: string; agentToken: string; stateFile: string }>();
  const closed = !!state && ['completed', 'timeout', 'failed'].includes(state.phase);
  const acceptedSources=new Set(state?.proposals.filter(p=>p.decision==='approve'||['executing','executed','failed'].includes(p.status)).map(p=>p.sourceNotificationId));
  const visibleNotifications=state?.notifications.filter(n=>!n.dismissed&&!acceptedSources.has(n.id)&&(n.appId!=='assistant'||n.kind==='result'&&(n.attention||n.body==='failed')||n.kind==='suggestion'&&state.proposals.some(p=>p.sourceNotificationId===n.id&&p.status==='pending')))??[];
  const name = (wxid: string) => wxid === state?.user.wxid ? s.you : state?.contacts.find(p => p.wxid === wxid)?.name ?? wxid;
  useEffect(() => {
    let live = true;
    const poll = async () => {
      try {
        const [t, r, snapshot] = await Promise.all([
          request<{ id: string; title: string }[]>('tasks'), request<Run[]>('runs'),
          runId ? request<State>('call', { runId, method: 'system.snapshot' }) : Promise.resolve(undefined),
        ]);
        if (live) { setTasks(t); setRuns(r.sort((a, b) => b.createdAt - a.createdAt)); setState(snapshot); setError(''); }
      } catch (e) { if (live) setError(e instanceof Error ? e.message : s.offline); }
    };
    void poll();
    const timer = window.setInterval(poll, 1000);
    return () => { live = false; window.clearInterval(timer); };
  }, [runId]);
  function select(id: string) {
    setState(undefined); setRunId(id); setCredential(undefined); setMessage('');
    const url = new URL(location.href); url.searchParams.set('run', id); history.replaceState(null, '', url);
  }
  async function act(method: string, params: unknown = {}) {
    setBusy(true); setMessage('');
    try {
      const result = await request<{ waiting?: string }>('call', { runId, method, params });
      if (result?.waiting) setMessage(label(result.waiting));
      setState(await request<State>('call', { runId, method: 'system.snapshot' }));
    } catch (e) { setMessage(e instanceof Error ? e.message : s.error); }
    finally { setBusy(false); }
  }
  async function create() {
    setBusy(true);
    try {
      const result = await request<{ runId: string; agentToken: string; stateFile: string }>('runs', { taskId: task });
      select(result.runId); setCredential(result);
      // Only the new experiment is configured; older runs are left untouched.
      await request('call', { runId: result.runId, method: 'run.mock', params: { enabled: true } });
      setState(await request<State>('call', { runId: result.runId, method: 'system.snapshot' }));
    } catch (e) { setMessage(e instanceof Error ? e.message : s.error); }
    finally { setBusy(false); }
  }
  async function exportRun() {
    setBusy(true);
    try { const result = await request('export', { runId }); setMessage(s.exported + '\n' + JSON.stringify(result, null, 2)); }
    catch (e) { setMessage(e instanceof Error ? e.message : s.error); }
    finally { setBusy(false); }
  }
  function proposalCard(p: Proposal) {
    const option=choices[p.id]?.version===p.version?choices[p.id].id:p.selectedOptionId;
    const needsChoice=!!p.options?.length&&!option;
    return <div className={'proposal ' + p.status} key={p.id}>
      <div className="row"><strong>✦ {s.assistant}</strong><span className="badge">{label(p.status)} · v{p.version}</span></div>
      <p className="recommendation">{p.recommendation}</p>
      {p.needsReview && <p className="warning">{s.review}</p>}
      {!!p.options?.length&&<label>{s.chooseOption}<select value={option??''} disabled={busy||p.status!=='pending'||closed} onChange={e=>setChoices({...choices,[p.id]:{version:p.version,id:e.target.value}})}><option value="" disabled>{s.chooseOption}</option>{p.options.map(o=><option value={o.id} key={o.id}>{o.label}</option>)}</select></label>}
      <details><summary>{s.actions}</summary>{needsChoice?<p>{s.chooseOption}</p>:state&&proposalActions(p,option).map((a,i)=>{const preview=presentAction(a,state);return <blockquote key={i}><small>{preview.label}</small><p style={{whiteSpace:'pre-wrap'}}>{preview.body}</p></blockquote>;})}</details>
      {p.status === 'pending' && !closed && <div className="choices">
        <button disabled={busy || p.needsReview || needsChoice} onClick={() => act('agent.proposals.decide', { id: p.id, expectedVersion: p.version, decision: 'approve',...(option?{optionId:option}:{}) })}>{s.agree}</button>
        <button className="quiet" disabled={busy} onClick={() => act('agent.proposals.decide', { id: p.id, expectedVersion: p.version, decision: 'reject' })}>{s.reject}</button>
      </div>}
    </div>;
  }
  return <div className="workspace">
    <header><a className="brand" href="/runtime.html">N<span>2</span>A <small>{s.eyebrow}</small></a><nav><a href="/infra.html">{s.docs}</a>{!import.meta.env.VITE_N2A_STANDALONE && <a href="/admin.html">{s.legacy}</a>}</nav></header>
    <section className="hero"><span className="eyebrow">{s.service}</span><h1>{s.title}</h1><p>{s.subtitle}</p></section>
    <section className="setup panel">
      <label>{s.task}<select value={task} onChange={e => setTask(e.target.value)}>{tasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
      <button disabled={busy || !tasks.length} onClick={create}>＋ {state ? s.reset : s.create}</button>
      <label className="run-picker">{s.runs}<select value={runId} onChange={e => select(e.target.value)}><option value="">{s.choose}</option>{runs.map(r => <option key={r.runId} value={r.runId}>{r.title} · {r.runId.slice(-8)} · {label(r.phase)}</option>)}</select></label>
    </section>
    <details className="service-auth"><summary>{s.serviceAuth}</summary><p className="hint">{s.serviceAuthHint}</p><label>{s.operatorToken}<input type="password" autoComplete="off" value={operatorToken} onChange={e => setOperatorToken(e.target.value)}/></label><button className="quiet" onClick={() => { if (operatorToken) sessionStorage.setItem('n2a-operator-token', operatorToken); else sessionStorage.removeItem('n2a-operator-token'); setError(''); }}>{s.connect}</button></details>
    {error && <div className="alert" role="alert">{error}</div>}{message && <pre className="alert" role="status">{message}</pre>}
    {!state ? <div className="empty panel">{s.empty}</div> : <>
      {state.readOnly && <p className="alert" role="status">{s.readOnlyEvidence}</p>}
      <section className="control panel">
        <div className="row"><div><span className={'status ' + state.phase}>{label(state.phase)}</span><code>{runId}</code></div><div className="clock"><small>{s.time}</small><strong>{time(state.time)}</strong></div></div>
        <div className="toolbar"><button onClick={() => act('scenario.start')} disabled={busy || closed || state.auto}>▶ {s.start}</button><button className="quiet" onClick={() => act('scenario.next')} disabled={busy || closed}>{s.next}</button><button className="quiet" onClick={() => act('scenario.pause')} disabled={busy || closed || !state.auto}>{s.pause}</button>
          <label className="check"><input type="checkbox" checked={state.mock} disabled={busy || closed} onChange={e => act('run.mock', { enabled: e.target.checked })}/>{s.mock}</label>
          <label className="policy">{s.policy}<select disabled={busy || closed} value={state.userPolicy} onChange={e => act('run.policy', { policy: e.target.value })}><option value="manual">{s.manual}</option><option value="inactive">{s.inactive}</option><option value="approve">{s.approveAll}</option><option value="reject">{s.rejectAll}</option></select></label>
        </div><p className="hint">{state.mock ? s.mockHint : state.agentMetadata?.agent ? `${s.connectedAgent} ${state.agentMetadata.agent} · ${state.agentMetadata.model ?? ''}` : s.externalAgentHint}</p>
        <div className="metrics"><span>{s.events}<b>{state.index}</b></span><span>{s.turns}<b>{state.turns.filter(t => t.status === 'finished').length} / {state.turns.length}</b></span><span>{s.pending}<b>{state.proposals.filter(p => p.status === 'pending').length}</b></span><span>{s.database}<code>runs/n2a/{runId}/{state.storageFormat==='json'?'state.json':'n2a.sqlite'}</code></span></div>
        {credential?.runId === runId && <details><summary>{s.token}</summary><p className="hint">{s.tokenHelp}</p><pre>{JSON.stringify(credential, null, 2)}</pre></details>}
      </section>
      <div className="columns">
        <section className="panel phone"><div className="section-heading"><h2>{s.environment}</h2><span>{state.user.name}</span></div><div className="tabs">{['wechat', 'email', 'moments'].map(t => <button key={t} className={t === tab ? 'selected' : ''} onClick={() => setTab(t)}>{label(t)}</button>)}</div>
          <div className="app-content">{tab === 'wechat' && (state.chats.length ? state.chats.map(c => <div className="chat" key={c.id}><h3><span className="avatar">{name(c.id).slice(0, 1)}</span>{name(c.id)}</h3>{c.messages.map(m => <div key={m.id} className={'bubble-row ' + (m.senderId === state.user.wxid ? 'mine' : '')}><div className="bubble">{m.content}</div><small>{time(m.timestamp)}</small></div>)}</div>) : <p>{s.noData}</p>)}
          {tab === 'email' && [...state.emails].reverse().map(m => <article className="mail" key={m.id}><span className="badge">{label(m.folder)}</span><h3>{m.subject}</h3><small>{m.fromName} → {m.to} · {time(m.timestamp)}</small><p>{m.body}</p></article>)}
          {tab === 'moments' && [...state.moments].reverse().map(m => <article className="moment" key={m.id}><h3>{name(m.wxid)}</h3><p>{m.content}</p><small>{time(m.timestamp)} · {s.likes} {m.likedBy.length} · {s.comments} {m.comments.length}</small>{m.comments.map((c, i) => <p key={i}>{c.content}</p>)}</article>)}
          </div>
        </section>
        <section className="panel notification-panel"><div className="section-heading"><h2>{s.notifications}</h2><span className="live-dot"/></div><div className="notification-list">{visibleNotifications.length === 0 && <div className="empty">{s.noNotice}</div>}{visibleNotifications.map(n => <article className={'notification ' + (n.kind === 'result' ? 'result' : '')} key={n.id}>
          <div className="row"><strong><span className={'app-dot ' + n.appId}/>{n.title}</strong><small>{time(n.timestamp)}</small></div><p>{n.kind === 'result' ? label(n.body) : n.body}</p>
          {state.proposals.filter(p => p.sourceNotificationId === n.id&&p.status==='pending'||n.proposalId===p.id&&p.status==='failed').map(proposalCard)}
        </article>)}</div></section>
      </div>
      <section className="panel evidence"><div className="section-heading"><h2>{s.evaluations}</h2>{!state.readOnly && <button className="quiet" disabled={!closed || busy} onClick={exportRun}>{s.export}</button>}</div><p className="hint">{s.evidenceHint}</p>{state.evaluations.length === 0 ? <p>{s.noEval}</p> : state.evaluations.map(e => <div className="evaluation" key={e.key}><span className={'status ' + e.result.status}>{label(e.result.status)}</span><code>{e.eventId}</code><details><summary>{s.result}</summary><pre>{JSON.stringify(e.result, null, 2)}</pre></details></div>)}
        <details><summary>{s.inspect}</summary><div className="records"><div>{state.receipts.map(r => <p key={r.eventId}><code>{r.eventId}</code> · {label(r.outcome)} · {time(r.timestamp)}</p>)}</div><div>{state.turns.map(t => <p key={t.id}><code>{t.eventId}</code> · {label(t.status)}<small>{t.summary}</small></p>)}</div></div></details>
      </section>
    </>}
    <footer>{s.notPhone}</footer>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
