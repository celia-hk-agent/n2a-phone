import React,{useState} from 'react';
import {ArrowLeft,Settings2,ArrowUpRight,Plane,Building2,ReceiptText,Clock3,Check,ChevronRight,TriangleAlert,Signal,Wifi,BatteryMedium} from 'lucide-react';
import {useBridge} from '../../mobile/bridge';
import {closeActionBoard,useActionBoard} from '../../mobile/boardState';
import {openAssistant} from '../../mobile/assistantState';
import {useOsStateStore} from '../../../os/OsStateStore';
import {useKeyboard} from '../../../os/keyboard/useKeyboard';
import * as TimeService from '../../../os/TimeService';
import {useOverviewPreferences,useUIDrafts,clearUIDraft} from '../state';
import {CeliaApproval} from './Approval';
import {overviewModel} from './model';
import {useCeliaStrings} from './res/strings';
const day=(value?:string)=>value?value.slice(5,10).replace('-','/'):'';
function stamp(value:string){return `${day(value)} ${value.slice(11,16)} ${value.endsWith('+09:00')?'JST':'CST'}`;}
export function CeliaOverview(){
 const c=useCeliaStrings();
 const status=(value:string)=>(c.statuses as Record<string,string>)[value]??value;
 const battery=useOsStateStore(s=>s.hardware.battery.percent);
 const wifi=useOsStateStore(s=>s.settings.global.wifiEnabled);
 const {state,pending:writing}=useBridge(),open=useActionBoard(s=>s.open),{height}=useKeyboard();
 const [settings,setSettings]=useState(false);
 const localDrafts=useUIDrafts(s=>s.drafts);
 const {compact,hidden,modules}=useOverviewPreferences();
 const setCompact=(compact:boolean)=>useOverviewPreferences.setState({compact});
 const setHidden=(hidden:boolean)=>useOverviewPreferences.setState({hidden});
 const setModules=(modules:ReturnType<typeof useOverviewPreferences.getState>['modules'])=>useOverviewPreferences.setState({modules});
 if(!state||!open)return null;
 const m=overviewModel(state),amount=(value:number)=>hidden?'••••':new Intl.NumberFormat('zh-CN',{style:'currency',currency:'CNY',maximumFractionDigits:0}).format(value);
 const date=TimeService.fromTimestamp(state.time);
 return <section className={'celia-overview'+(compact?' is-compact':'')} aria-label={c.overview} data-status-bar-foreground="light" data-navigation-bar-foreground="light" style={{bottom:height}}>
  <div className="celia-statusbar"><time>{date.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}</time><span><Signal size={12}/>{wifi&&<Wifi size={13}/>}<small>{battery}%</small><BatteryMedium size={18}/></span></div>
  <div className="celia-scroll" data-scroll-container="celia.overview" data-scroll-direction="vertical">
   <header className="celia-heading"><div><button aria-label={c.back} onClick={closeActionBoard}><ArrowLeft size={18}/></button><span>{date.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})}</span><button aria-label={c.settings} onClick={()=>setSettings(!settings)}><Settings2 size={18}/></button></div><h1>{c.overview}</h1><p>{c.tagline}</p></header>
   {state.readOnly&&<p className="celia-readonly">{c.readOnly}</p>}
   {settings&&<section className="celia-glass celia-settings"><header><h2>{c.settings}</h2><button onClick={()=>setSettings(false)}>{c.close}</button></header><label>{c.density}<select value={compact?'compact':'full'} onChange={e=>setCompact(e.target.value==='compact')}><option value="full">{c.full}</option><option value="compact">{c.compact}</option></select></label><label>{c.safe}<input type="checkbox" checked={hidden} onChange={e=>setHidden(e.target.checked)}/></label>{(Object.keys(modules) as (keyof typeof modules)[]).map(key=><label key={key}>{key==='communication'?c.meeting:key==='travel'?c.travel:c.activity}<input type="checkbox" checked={modules[key]} onChange={e=>setModules({...modules,[key]:e.target.checked})}/></label>)}</section>}
   <section className="celia-glass celia-now"><details><summary><span className="celia-orb"/><div><h2>{c.now}</h2><p>{m.pending.length?`${m.pending.length} · ${m.pending[0].summary}`:m.active.length?c.working:m.updates.at(-1)?.title??m.finished.at(-1)?.finalResponse?.split('\n')[0]??c.quiet}</p></div><ChevronRight size={17}/></summary><div className="celia-now-content">{m.pending.map(p=><CeliaApproval key={p.id} approvalId={p.id}/>)}{!m.pending.length&&<p>{m.updates.at(-1)?.body??m.finished.at(-1)?.finalResponse??c.empty}</p>}</div></details></section>
   {!!m.failures.length&&<section className="celia-glass celia-warning"><header><TriangleAlert size={17}/><h2>{c.incomplete}</h2></header><p>{c.failureHint}</p></section>}
   {!!Object.keys(localDrafts).length&&<details className="celia-glass celia-draft-recovery"><summary>{c.savedDrafts} · {Object.keys(localDrafts).length}</summary>{Object.entries(localDrafts).map(([key,edits])=><div key={key}>{Object.values(edits).map((text,i)=><p key={i}>{text}</p>)}<button onClick={()=>clearUIDraft(key)}>{c.discard}</button></div>)}</details>}
   {!!m.updates.length&&<section className="celia-glass celia-update"><span className="celia-kicker">{c.latestReply}</span><h2>{m.updates.at(-1)!.title}</h2><p>{m.updates.at(-1)!.body}</p></section>}
   {modules.travel&&m.travel&&<section className="celia-glass celia-trip"><header><Plane size={17}/><h2>{c.travel}</h2><span>{c.facts}</span></header>
    {m.travel.changes.map(change=><p className="celia-operation" key={change.id}>{c.reissuePending} · {change.orderId}</p>)}
    {m.travel.flights.map(order=><div key={order.id} className="celia-flight"><div className="celia-trip-title"><strong>{c.ticket}</strong><small>{status(order.status)}</small></div>{order.segments?.map((segment,i)=><div className="celia-route" key={i}><span>{segment.direction==='outbound'?c.depart:c.return}</span><b>{segment.from}</b><i/><Plane size={13}/><i/><b>{segment.to}</b><small>{status(segment.status)}</small><p>{stamp(segment.departureAt)} → {stamp(segment.arrivalAt)}</p></div>)}<small className="celia-source">{order.id}</small></div>)}
    <div className="celia-trip-divider"/>{m.travel.hotels.map(order=><div key={order.id} className="celia-hotel"><Building2 size={16}/><div><strong>{order.hotelName}</strong><p>{day(order.checkIn)}—{day(order.checkOut)} · {order.roomType==='twin'?c.twin:order.roomType==='double'?c.double:order.roomType} · {order.guests} {c.people}</p><small>{order.id} · {status(order.status)}</small></div><b>{amount(order.amount)}</b></div>)}
    {!!m.travel.refunds.length&&<div className="celia-refunds">{m.travel.refunds.map(refund=><div key={refund.id}><ReceiptText size={16}/><span>{refund.received?c.received:c.refundPending}<small>{refund.orderId} · {c.platform}{status(refund.platformStatus)}</small></span><strong>{amount(refund.amount)}</strong></div>)}</div>}
   </section>}
   {modules.communication&&!!m.communication.length&&<section className="celia-glass celia-communication"><header><span className="celia-dot"/><h2>{m.travel?c.sources:c.meeting}</h2><small>{m.communication.length}</small></header><div className="celia-brief-list">{m.communication.slice(0,compact?1:3).map(n=><article key={n.id}><div><strong>{n.title}</strong><time>{TimeService.fromTimestamp(n.timestamp).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</time></div><p>{n.body}</p></article>)}</div>{m.communication.length>(compact?1:3)&&<details><summary>{c.all}</summary>{m.communication.slice(compact?1:3).map(n=><article key={n.id}><strong>{n.title}</strong><p>{n.body}</p></article>)}</details>}</section>}
   {modules.activity&&(!!m.active.length||!!m.finished.length||!!m.followups.length)&&<section className="celia-glass celia-activity"><header><Clock3 size={16}/><h2>{c.activity}</h2><span>{m.active.length?`${m.active.length} · ${c.working}`:m.finished.length?c.done:c.noResult}</span></header>
    {m.active.map(t=><div className="celia-progress" key={t.id}><span className="celia-pulse"/><p>{state.inbox.find(i=>i.id===t.inputId)?.kind==='user_decision'?c.checking:state.inbox.find(i=>i.id===t.inputId)?.content??c.working}</p></div>)}
    {m.finished.slice(-1).map(t=><details key={t.id}><summary><Check size={14}/><span>{t.finalResponse?.split('\n')[0]}</span><ChevronRight size={13}/></summary><p>{t.finalResponse}</p></details>)}
    {!m.active.length&&!m.finished.length&&<p>{c.noResult}</p>}
    {!!m.followups.length&&<div className="celia-followups"><h3>{c.followup}</h3>{m.followups.map(f=><div key={f.id}><time>{TimeService.fromTimestamp(f.dueAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</time><p>{f.reason}</p></div>)}</div>}
   </section>}
  </div>
  <button className="celia-composer" onClick={openAssistant} disabled={writing}><span className="celia-orb"/><span>{c.ask}</span><ArrowUpRight size={19}/></button>
  <button className="celia-home-indicator" aria-label={c.back} onClick={closeActionBoard}/>
 </section>;
}
