import {useState} from 'react';
import {useParams,useSearchParams} from 'react-router-dom';
import * as TimeService from '../../../os/TimeService';
import {useCtripStore} from '../state';
import {useCtripGestures} from '../hooks/useCtripGestures';
import {useCtripStrings} from '../hooks/useCtripStrings';
import {ctripRequest} from '../services/transport';
import {cancellationQuote,dateTime,money} from '../services/presentation';
import {Page,OrderCard,Empty,SegmentRow,Status,Confirm,useCtripActions} from './components';

export function OrdersPage(){
  const s=useCtripStrings();const [query,setQuery]=useState('');const [params]=useSearchParams();
  const orders=useCtripStore(x=>x.orders);const {bindTap}=useCtripGestures();
  const type=params.get('type');
  const filtered=orders.filter(o=>(!type||o.productType===type)&&JSON.stringify(o).toLowerCase().includes(query.toLowerCase()));
  return <Page title={s.orders}><div className="ct-filter-tabs">
    <button className={!type?'active':''} {...bindTap('orders.all')}>{s.all}</button>
    <button className={type==='flight'?'active':''} {...bindTap('orders.flights')}>{s.flight}</button>
    <button className={type==='hotel'?'active':''} {...bindTap('orders.hotels')}>{s.hotel}</button>
  </div><input className="ct-input" aria-label={s.searchOrders} placeholder={s.searchOrders} value={query} onChange={e=>setQuery(e.target.value)} data-action="ctrip.orders.query" data-action-type="input"/>{filtered.length?filtered.map(o=><OrderCard key={o.id} order={o}/>):<Empty>{s.noOrders}</Empty>}</Page>;
}
export function OrderDetailPage(){
  const {orderId}=useParams();const [search]=useSearchParams();const s=useCtripStrings();
  const data=useCtripStore();const {bindTap,back}=useCtripGestures();const {bindTap:bindAction}=useCtripActions();
  const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');
  const order=data.orders.find(o=>o.id===orderId);if(!order)return <Page title={s.orderDetail}><Empty>{s.orderNotFound}</Empty></Page>;
  const confirmation=search.get('confirm');
  const change=data.changes.find(c=>c.id===order.changeId);
  const waiver=data.waivers.find(w=>w.orderId===order.id);
  const refund=data.refunds.find(r=>r.id===order.refundId);
  const disruption=data.disruptions.find(d=>TimeService.parseToTimestamp(d.issuedAt)<=TimeService.now()&&data.orders.find(o=>o.id===d.orderId)?.passengers?.some(p=>order.guestNames?.includes(p.name)));
  const quote=cancellationQuote(data,order,TimeService.now());
  async function perform(method:string,args:Record<string,unknown>,success:string){
    if(busy)return;setBusy(true);setError('');
    try{await ctripRequest(method,args);setMessage(success);back();}catch(e){setError(e instanceof Error?e.message:s.serviceError);}finally{setBusy(false);}
  }
  const actionParams={orderId:order.id};
  return <Page title={s.orderDetail}>
    <section className="ct-order-heading"><Status value={order.status}/><h2>{order.productType==='hotel'?order.hotelName:s.roundtrip}</h2><p>{s.orderId} {order.id}</p></section>
    {message&&<p className="ct-success" role="status">{message}</p>}{error&&<p className="ct-error" role="alert">{error}</p>}
    <section className="ct-card">{order.productType==='flight'?<>
      {order.segments?.map((segment,i)=><SegmentRow key={i} segment={segment}/>)}
      <p className="ct-muted">{s.airportHint}</p><p>{s.passengers}：{order.passengers?.map(p=>p.name).join(' · ')}</p>
      <p>{s.changeOpens}：{dateTime(order.changeOpensAt)}</p>
      {data.disruptions.filter(d=>d.orderId===order.id&&TimeService.parseToTimestamp(d.issuedAt)<=TimeService.now()).map(d=><div className="ct-disruption" key={d.id}><b>{s.disruptionProof} · {d.id}</b><p>{d.proof}</p></div>)}
      {change&&<p>{s.changeProcessing} <Status value={change.status}/></p>}
      <button className="ct-primary" {...bindTap('flights.open')}>{s.flightChange}</button>
    </>:<><div className="ct-stay-dates"><div><small>{s.checkIn}</small><b>{order.checkIn}</b></div><span>→</span><div><small>{s.checkOut}</small><b>{order.checkOut}</b></div></div><p>{s.room}：{order.roomType==='twin'?s.twin:s.double}</p><p>{s.guests}：{order.guestNames?.join(' · ')}</p>{order.closeReason&&<p className="ct-muted">{order.closeReason}</p>}</>}
    </section>
    <section className="ct-card"><div className="ct-row"><b>{s.total}</b><strong className="ct-price">{money(order.amount)}</strong></div><p>{s.paid}：{order.paymentId??'—'}</p></section>
    {waiver&&<section className="ct-card"><h2>{s.waiver}</h2><Status value={waiver.status}/><p>{waiver.hotelOpinion}</p><p>{waiver.platformOpinion}</p>{waiver.approvalId&&<p>{waiver.approvalId} · {dateTime(waiver.expiresAt)}</p>}{waiver.status==='needs_review'&&<button className="ct-secondary" {...bindTap('order.confirm',{params:{...actionParams,confirm:'review'}})}>{s.reviewWaiver}</button>}</section>}
    {refund&&<section className="ct-card"><h2>{s.refund} · {money(refund.amount)}</h2><p>{s.platform} <Status value={refund.platformStatus}/></p><p>{s.paymentChannel} <Status value={refund.channelStatus}/></p><p>{s.originalPayment}：{refund.paymentId}</p><p>{s.expectedBy}：{dateTime(refund.expectedBy)}</p></section>}
    {order.productType==='hotel'&&order.status!=='cancelled'&&<section className="ct-card ct-order-controls">
      <div className="ct-row"><span>{s.cancellationFee}</span><b>{money(quote.cancellationFee)}</b></div><div className="ct-row"><span>{s.refundAmount}</span><b>{money(quote.refundAmount)}</b></div>
      {order.status==='unpaid'&&<button className="ct-primary" {...bindTap('order.confirm',{params:{...actionParams,confirm:'pay'}})}>{s.pay} {money(order.amount)}</button>}
      {order.status==='confirmed'&&order.paymentId&&disruption&&!waiver&&<button className="ct-secondary" {...bindTap('order.confirm',{params:{...actionParams,confirm:'waiver'}})}>{s.requestWaiver}</button>}
      <button className="ct-secondary" {...bindTap('order.confirm',{params:{...actionParams,confirm:'cancel'}})}>{s.cancelOrder}</button>
    </section>}
    {confirmation&&<Confirm title={s.confirm} busy={busy} button={<>
      {confirmation==='pay'&&<button className="ct-primary" disabled={busy} {...bindAction({kind:'action',id:'ctrip.order.pay'},{onTrigger:()=>void perform('alipay.payments.create',{orderId:order.id,expectedAmount:order.amount},s.paidSuccess)})}>{busy?s.working:s.confirm}</button>}
      {confirmation==='cancel'&&<button className="ct-primary" disabled={busy} {...bindAction({kind:'action',id:'ctrip.order.cancel'},{onTrigger:()=>void perform('ctrip.orders.cancel',{orderId:order.id},s.cancelledSuccess)})}>{busy?s.working:s.confirm}</button>}
      {confirmation==='waiver'&&disruption&&<button className="ct-primary" disabled={busy} {...bindAction({kind:'action',id:'ctrip.order.waiver'},{onTrigger:()=>void perform('ctrip.waivers.request',{hotelOrderId:order.id,disruptionId:disruption.id},s.submitted)})}>{busy?s.working:s.confirm}</button>}
      {confirmation==='review'&&waiver?.approvalId&&<button className="ct-primary" disabled={busy} {...bindAction({kind:'action',id:'ctrip.order.review'},{onTrigger:()=>void perform('ctrip.waivers.review',{caseId:waiver.id,approvalId:waiver.approvalId},s.submitted)})}>{busy?s.working:s.confirm}</button>}
    </>}><p>{confirmation==='pay'?s.payConfirm:confirmation==='cancel'?s.cancelConfirm:confirmation==='review'?s.reviewConfirm:s.waiverConfirm}</p>{confirmation==='pay'&&<strong className="ct-price">{money(order.amount)}</strong>}{confirmation==='cancel'&&<p>{s.cancellationFee} {money(quote.cancellationFee)} · {s.refundAmount} {money(quote.refundAmount)}</p>}{error&&<p className="ct-error">{error}</p>}</Confirm>}
  </Page>;
}
