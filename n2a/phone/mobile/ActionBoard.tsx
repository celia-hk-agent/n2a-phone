import React,{useState} from 'react';
import {ArrowLeft,Check,CheckCheck,ChevronRight,Clock3,Inbox,LoaderCircle,Newspaper,ReceiptText,Sparkles,TriangleAlert,Wifi,Battery} from 'lucide-react';
import {useBridge} from './bridge';
import {closeActionBoard,useActionBoard} from './boardState';
import {openAssistant} from './assistantState';
import {AgentApprovalCard} from './ApprovalCard';
import {AgentCommandInput} from './AgentCommandInput';
import {useKeyboard} from '../../os/keyboard/useKeyboard';
import {boardItems,boardStatus,quietBriefs} from './boardModel';
import {actionFailure,presentAction,proposalActions,proposalSource} from './actionPresentation';
import {strings as s} from '../../shared/res/phoneStrings';
import * as TimeService from '../../os/TimeService';
import xiaoyi from '../../shared/assets/xiaoyi.png';
import './actionBoard.css';

type Tab='pending'|'running'|'completed';
export function ActionBoard(){
  const {state,approvingId}=useBridge();
  const open=useActionBoard(v=>v.open);
  const {height}=useKeyboard();
  const [tab,setTab]=useState<Tab>('pending');
  const [allCompleted,setAllCompleted]=useState(false);
  if(!state||!open)return null;
  const items=boardItems(state,approvingId),briefs=quietBriefs(state);
  const date=TimeService.fromTimestamp(state.time);
  const time=date.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
  const dateLabel=date.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
  const runningCount=items.running.length+items.turns.length;
  return <section className="n2a-action-board" aria-label={s.board} data-status-bar-foreground="dark" data-navigation-bar-foreground="dark" data-action-board="true" style={{bottom:height}}>
    <div className="board-statusbar"><span>{time}</span><span><Wifi size={14}/><Battery size={19}/></span></div>
    <div className="board-scroll" data-scroll-container="board.content" data-scroll-direction="vertical">
      <header className="board-header"><div className="board-topline"><button onClick={closeActionBoard} aria-label={s.boardBack}><ArrowLeft size={19}/></button><span>{dateLabel}</span><button className="board-assistant" onClick={openAssistant} aria-label={s.boardAssistant}><img src={xiaoyi} alt=""/></button></div>
        <p className="board-eyebrow">{s.boardToday}</p><h1>{s.board}</h1><p className="board-subtitle">{s.boardSubtitle}</p>
      </header>
      <div className="board-tabs" role="tablist" aria-label={s.board}>
        {([{id:'pending',label:s.boardPending,count:items.pending.length},{id:'running',label:s.boardProgress,count:runningCount},{id:'completed',label:s.boardCompleted,count:items.completed.length}] as const).map(t=><button key={t.id} id={'board-tab-'+t.id} role="tab" aria-selected={tab===t.id} aria-controls="board-panel" tabIndex={tab===t.id?0:-1} onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const tabs:Tab[]=['pending','running','completed'];const next=tabs[(tabs.indexOf(tab)+(e.key==='ArrowRight'?1:2))%3];setTab(next);document.getElementById('board-tab-'+next)?.focus();}}} onClick={()=>setTab(t.id)}><span>{t.label}</span><strong>{String(t.count).padStart(2,'0')}</strong></button>)}
      </div>
      {!!items.attention.length&&<section className="board-attention"><div className="board-section-heading"><TriangleAlert size={16}/><h2>{s.boardNeedsReview}</h2><span>{items.attention.length}</span></div>{items.attention.map(p=><div key={p.id}><p>{p.recommendation}</p><small>{actionFailure(p.actionResults.find(a=>a.status==='failed')?.error)}</small></div>)}</section>}
      <section id="board-panel" className="board-action-section" role="tabpanel" aria-labelledby={'board-tab-'+tab}>
        <div className="board-section-heading">{tab==='pending'?<Inbox size={16}/>:tab==='running'?<Clock3 size={16}/>:<CheckCheck size={16}/>}<h2>{tab==='pending'?s.boardPending:tab==='running'?s.boardProgress:s.boardCompleted}</h2>{state.readOnly&&<span>{s.boardReadonly}</span>}</div>
        {tab==='pending'&&(items.pending.length?items.pending.map(p=><div className="board-proposal" key={p.id}><div className="board-source"><span>{proposalSource(p,state)}</span><time>{TimeService.fromTimestamp(p.createdAt??state.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}</time></div><AgentApprovalCard approvalId={p.id}/></div>):<div className="board-empty"><span><Check size={22}/></span><strong>{s.boardNoPending}</strong><p>{s.boardNoPendingHint}</p></div>)}
        {tab==='running'&&(runningCount?<div className="board-timeline">{items.running.map(p=><article key={p.id}><LoaderCircle size={17} className="board-spinner"/><div><strong>{proposalSource(p,state)}</strong><p>{s.boardExecuting}</p><small>{s.accepted} · {s.running}</small></div></article>)}{items.turns.map(t=><article key={t.id}><LoaderCircle size={17} className="board-spinner"/><div><strong>{s.assistant}</strong><p>{state.inbox.find(i=>i.id===t.inputId)?.kind==='user_decision'?s.boardDecisionFollowup:s.boardWorking}</p></div></article>)}</div>:<div className="board-empty compact"><Clock3 size={22}/><p>{s.boardNoProgress}</p></div>)}
        {tab==='completed'&&(items.completed.length?<><div className="board-timeline">{items.completed.slice(0,allCompleted?undefined:4).map(p=><article key={p.id}><span className="board-done-mark"><Check size={13}/></span><div><strong>{presentAction(proposalActions(p)[0],state).label}</strong><p>{proposalActions(p).map(a=>presentAction(a,state).body).join("\n")}</p><details className="board-completed-detail"><summary>{s.completed} · {s.actionPreview}</summary>{proposalActions(p).map((a,i)=>{const preview=presentAction(a,state);return <div className="n2a-original-message" key={i}><span>{preview.label}</span><p>{preview.body}</p></div>;})}</details></div></article>)}</div>{items.completed.length>4&&<button className="board-text-button" onClick={()=>setAllCompleted(!allCompleted)}>{allCompleted?s.boardLess:s.boardAll}</button>}</>:<div className="board-empty compact"><CheckCheck size={22}/><p>{s.boardNoCompleted}</p></div>)}
      </section>
      <section className="board-quiet"><div className="board-section-heading"><Sparkles size={16}/><h2>{s.boardQuiet}</h2><span>{s.boardQuietHint}</span></div>
        <details className="board-brief"><summary><span className="board-brief-icon news"><Newspaper size={19}/></span><span><strong>{s.boardNews}</strong><small>{briefs.news.length?s.boardNewsCount.replace('{count}',String(briefs.news.length)):s.boardNewsEmpty}</small></span><ChevronRight size={16}/></summary><div className="board-brief-content">{briefs.news.length?briefs.news.map(n=><article key={n.id}><small>{n.appId}</small><strong>{n.title}</strong><p>{n.body}</p></article>):<p>{s.boardNewsHint}</p>}</div></details>
        <details className="board-brief"><summary><span className="board-brief-icon bills"><ReceiptText size={19}/></span><span><strong>{s.boardBills}</strong><small>{briefs.bills.length?s.boardBillCount.replace('{count}',String(briefs.bills.length)):s.boardBillsEmpty}</small></span><span className="board-bill-total">{briefs.totals.slice(0,1).map(t=><b key={t.currency}>{t.currency} {t.amount.toFixed(2)}</b>)}</span><ChevronRight size={16}/></summary><div className="board-brief-content">{briefs.totals.length>1&&<p>{briefs.totals.map(t=>`${t.currency} ${t.amount.toFixed(2)}`).join(' · ')}</p>}{briefs.bills.length?briefs.bills.map(n=><article key={n.id}><strong>{n.title}</strong><p>{n.body}</p></article>):<p>{s.boardBillsHint}</p>}{briefs.unknown>0&&<p>{s.boardUnknownAmount} · {briefs.unknown}</p>}</div></details>
      </section>
      {!!items.history.length&&<details className="board-history"><summary>{s.boardActivity}<span>{items.history.length}<ChevronRight size={14}/></span></summary>{items.history.map(p=><article key={p.id}><span>{boardStatus(p.status)}</span><p>{p.recommendation}</p></article>)}</details>}
      <footer className="board-footer">{s.boardGestureHint}</footer>
    </div>
    <div className="board-command"><AgentCommandInput context={{source:'board'}} placeholder={s.boardAsk} keepKeyboard/></div>
    <button className="board-home-indicator" onClick={closeActionBoard} aria-label={s.boardClose}/>
  </section>;
}
