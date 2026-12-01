import {useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import * as TimeService from '../../../os/TimeService';
import {useCtripStore} from '../state';
import {useCtripGestures} from '../hooks/useCtripGestures';
import {useCtripStrings} from '../hooks/useCtripStrings';
import {ctripRequest} from '../services/transport';
import {availableFlight,hotelQuote,money} from '../services/presentation';
import {Page,Empty,SegmentRow,Confirm,useCtripActions} from './components';
import {IcHotel} from '../res/icons';
import type {Order} from '../types';

export function FlightsPage(){
  const s=useCtripStrings();const data=useCtripStore();const {bindTap,back}=useCtripGestures();const {bindTap:bindAction}=useCtripActions();
  const [search]=useSearchParams();const [selected,setSelected]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [message,setMessage]=useState('');
  const flights=data.orders.filter(o=>o.productType==='flight');const order=flights.find(o=>o.id===selected)??flights[0];
  const option=data.flightOptions.find(o=>o.id===search.get('confirm')&&o.orderId===order?.id);
  async function submit(){
    if(!order||!option||busy)return;setBusy(true);setError('');
    try{await ctripRequest('ctrip.flights.changes.submit',{orderId:order.id,optionId:option.id,passengerIds:order.passengers?.map(p=>p.id)});setMessage(s.changeSubmitted);back();}catch(e){setError(e instanceof Error?e.message:s.serviceError);}finally{setBusy(false);}
  }
  const opens=!!order?.changeOpensAt&&TimeService.now()>=TimeService.parseToTimestamp(order.changeOpensAt);
  return <Page title={s.flight}><div className="ct-card"><label className="ct-field">{s.selectOrder}<select value={order?.id??''} onChange={e=>setSelected(e.target.value)} data-action="ctrip.flight.order" data-action-type="select">{flights.map(o=><option key={o.id} value={o.id}>{o.id} · {o.passengers?.map(p=>p.name).join(' / ')}</option>)}</select></label>{order&&<p className="ct-muted">{s.changeOpens}：{order.changeOpensAt?.replace('T',' ').slice(0,16)}</p>}</div>
    {message&&<p className="ct-success" role="status">{message}</p>}{error&&<p className="ct-error" role="alert">{error}</p>}
    {!order&&<Empty>{s.noFlights}</Empty>}
    {order&&data.flightOptions.filter(o=>o.orderId===order.id).map(o=>{
      const available=availableFlight(o,order,TimeService.now());const free=o.kind==='reissue'&&o.additionalAmount===0;
      return <section className="ct-card" key={o.id}><div className="ct-row"><b>{o.id} · {free?s.freeChange:s.newPurchase}</b><span className="ct-price">{money(o.additionalAmount)}</span></div>{o.segments.map((seg,i)=><SegmentRow key={i} segment={seg}/>)}<p className="ct-muted">{s.airportHint}</p><button className="ct-primary" disabled={!available||!free||!opens||order.status!=='disrupted'||!!order.changeId} {...bindTap('flight.confirm',{params:{confirm:o.id}})}>{!available?s.noSeats:free?s.freeChange:s.newPurchase}</button></section>;
    })}
    {option&&<Confirm title={s.freeChange} busy={busy} button={<button className="ct-primary" disabled={busy} {...bindAction({kind:'action',id:'ctrip.flight.submit'},{onTrigger:()=>void submit()})}>{busy?s.working:s.confirm}</button>}><p>{s.changeConfirm}</p>{option.segments.map((seg,i)=><SegmentRow key={i} segment={seg}/>)}{error&&<p className="ct-error">{error}</p>}</Confirm>}
  </Page>;
}
export function HotelsPage(){
  const s=useCtripStrings();const data=useCtripStore();const {bindTap,go}=useCtripGestures();const {bindTap:bindAction}=useCtripActions();const [search]=useSearchParams();
  const flight=data.orders.find(o=>o.productType==='flight'&&o.status!=='cancelled');
  const suggested=flight&&data.flightOptions.find(o=>o.orderId===flight.id&&o.kind==='reissue'&&availableFlight(o,flight,TimeService.now()));
  const segments=(flight?.changeId?flight.segments:suggested?.segments)??flight?.segments;
  const [start,setStart]=useState(()=>segments?.[0]?.departureAt.slice(0,10)??TimeService.getDate().toISOString().slice(0,10));
  const [end,setEnd]=useState(()=>segments?.[1]?.departureAt.slice(0,10)??TimeService.fromTimestamp(TimeService.now()+86400000).toISOString().slice(0,10));
  const [names,setNames]=useState(()=>flight?.passengers?.map(p=>p.name).join('、')??'');
  const [guests,setGuests]=useState(flight?.passengers?.length??2);
  const [range,setRange]=useState({start,end,guests});const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const quotes=data.hotels.map(h=>hotelQuote(h,range.start,range.end,range.guests,'twin'));
  const quote=quotes.find(q=>q.hotelId===search.get('confirm'));
  const guestNames=names.split(/[,，、\n]/).map(n=>n.trim()).filter(Boolean);
  async function book(){
    if(!quote?.quoteId||busy)return;
    if(guestNames.length!==range.guests){setError(s.namesInvalid);return;}
    setBusy(true);setError('');
    try{const order=await ctripRequest<Order>('ctrip.bookings.create',{quoteId:quote.quoteId,guestNames});go('order.open',{orderId:order.id},{mode:'replace'});}catch(e){setError(e instanceof Error?e.message:s.serviceError);}finally{setBusy(false);}
  }
  function searchHotels(){
    const count=(TimeService.parseToTimestamp(end+'T00:00:00Z')-TimeService.parseToTimestamp(start+'T00:00:00Z'))/86400000;
    if(!Number.isFinite(count)||count<1||count>30){setError(s.datesInvalid);return;}
    setError('');setRange({start,end,guests});
  }
  return <Page title={s.hotel}><section className="ct-card ct-hotel-search"><div className="ct-form-row"><label className="ct-field">{s.checkIn}<input type="date" aria-label={s.checkIn} value={start} onChange={e=>setStart(e.target.value)} data-action="ctrip.hotel.dates" data-action-type="input"/></label><label className="ct-field">{s.checkOut}<input type="date" aria-label={s.checkOut} value={end} onChange={e=>setEnd(e.target.value)} data-action="ctrip.hotel.dates" data-action-type="input"/></label></div>
    <div className="ct-form-row"><label className="ct-field">{s.occupancy}<input type="number" min={1} max={6} value={guests} onChange={e=>setGuests(Number(e.target.value))} data-action="ctrip.hotel.guests" data-action-type="input"/></label><span className="ct-room-type">{s.twin}</span></div><label className="ct-field">{s.guestNames}<input value={names} onChange={e=>setNames(e.target.value)} data-action="ctrip.hotel.guests" data-action-type="input"/></label><button className="ct-primary" {...bindAction({kind:'action',id:'ctrip.hotel.search'},{onTrigger:searchHotels})}>{s.staySearch}</button></section>
    {error&&<p className="ct-error" role="alert">{error}</p>}
    {quotes.map((q,i)=><section className="ct-card ct-hotel-result" key={q.hotelId}><div className={'ct-hotel-art ct-art-'+i}><IcHotel size={42}/></div><div><h3>{q.hotelName}</h3><p>{s.twin} · {range.guests} · {q.nights} {s.nightUnit}</p><p className={q.available?'ct-blue':'ct-muted'}>{q.available?s.available:s.unavailable}</p><strong className="ct-price">{q.available?money(q.amount!):'—'}</strong><small className="ct-muted"> {s.perStay}</small><button className="ct-primary" disabled={!q.available} {...bindTap('hotel.confirm',{params:{confirm:q.hotelId}})}>{s.book}</button></div></section>)}
    {!quotes.length&&<Empty>{s.noHotels}</Empty>}
    {quote&&<Confirm title={s.book} busy={busy} button={<button className="ct-primary" disabled={busy||!quote.available} {...bindAction({kind:'action',id:'ctrip.hotel.book'},{onTrigger:()=>void book()})}>{busy?s.working:s.confirm}</button>}><h3>{quote.hotelName}</h3><p>{s.bookConfirm}</p><p>{quote.checkIn} — {quote.checkOut}</p><p>{names}</p><strong className="ct-price">{money(quote.amount??0)}</strong>{error&&<p className="ct-error">{error}</p>}</Confirm>}
  </Page>;
}
