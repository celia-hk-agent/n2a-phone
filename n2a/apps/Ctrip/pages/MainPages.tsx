import {useCtripStore} from '../state';
import {useCtripGestures} from '../hooks/useCtripGestures';
import {useCtripStrings} from '../hooks/useCtripStrings';
import {IcFlight,IcHotel,IcSwap,IcTrip,IcOrder,IcMe,IcBell,IcNext,IcSearch} from '../res/icons';
import {Page,OrderCard,Empty,Status} from './components';
import {dateTime,money} from '../services/presentation';

export function HomePage(){
  const s=useCtripStrings();const {bindTap}=useCtripGestures();const orders=useCtripStore(x=>x.orders);
  return <Page title={s.brand} tabs home>
    <div className="ct-intro">{s.hello}</div>
    <button className="ct-search-pill" {...bindTap('hotels.open')}><IcSearch size={18}/>{s.searchHint}<span>{s.search}</span></button>
    <div className="ct-services">
      <button className="ct-service-orange" {...bindTap('hotels.open')}><IcHotel size={28}/><b>{s.hotel}</b></button>
      <button className="ct-service-blue" {...bindTap('flights.open')}><IcFlight size={28}/><b>{s.flight}</b></button>
      <button className="ct-service-teal" {...bindTap('tab.trips')}><IcTrip size={28}/><b>{s.trips}</b></button>
      <button className="ct-service-purple" {...bindTap('orders.open')}><IcOrder size={28}/><b>{s.orders}</b></button>
    </div>
    <section className="ct-card ct-quick-search"><div className="ct-row"><b>{s.roundtrip}</b><span className="ct-blue">{s.airportHint}</span></div><div className="ct-cities"><strong>{s.airportPVG}</strong><IcSwap size={22}/><strong>{s.airportKIX}</strong></div><button className="ct-primary" {...bindTap('flights.open')}>{s.flightChange}</button></section>
    <button className="ct-hero" {...bindTap('tab.explore')}><div className="ct-sun"/><div className="ct-skyline"/><span>{s.journeyLabel}</span><h2>{s.hero}</h2><p>{s.heroSub}</p></button>
    <div className="ct-section-heading"><h2>{s.myOrders}</h2><button {...bindTap('orders.open')}>{s.all}<IcNext size={14}/></button></div>
    {orders.length?orders.slice(0,3).map(o=><OrderCard key={o.id} order={o}/>):<Empty>{s.noOrdersHint}</Empty>}
  </Page>;
}
export function MessagesPage(){
  const s=useCtripStrings();const {bindTap}=useCtripGestures();const data=useCtripStore();
  const count=data.disruptions.length+data.changes.length+data.refunds.length+data.waivers.length;
  return <Page title={s.messages} tabs><section className="ct-card ct-message-banner"><IcBell size={24}/><div><h2>{s.travelNotice}</h2><p>{s.noticeHint}</p></div></section>
    {!count&&<Empty>{s.noMessages}</Empty>}
    {data.disruptions.map(d=><button key={d.id} className="ct-card ct-notice" {...bindTap('order.open',{params:{orderId:d.orderId}})}><h3>{s.flightCancelled}</h3><p>{d.proof}</p><small>{dateTime(d.issuedAt)} · {d.orderId}</small></button>)}
    {data.changes.map(c=><button key={c.id} className="ct-card ct-notice" {...bindTap('order.open',{params:{orderId:c.orderId}})}><h3>{s.changeProcessing}</h3><Status value={c.status}/><p>{c.orderId}</p></button>)}
    {data.waivers.map(w=><button key={w.id} className="ct-card ct-notice" {...bindTap('order.open',{params:{orderId:w.orderId}})}><h3>{s.waiver}</h3><Status value={w.status}/><p>{w.platformOpinion??w.hotelOpinion??s.working}</p></button>)}
    {data.refunds.map(r=><button key={r.id} className="ct-card ct-notice" {...bindTap('order.open',{params:{orderId:r.orderId}})}><h3>{s.refund} · {money(r.amount)}</h3><p>{s.platform} <Status value={r.platformStatus}/></p><p>{s.paymentChannel} <Status value={r.channelStatus}/></p></button>)}
  </Page>;
}
export function ExplorePage(){
  const s=useCtripStrings();const {bindTap}=useCtripGestures();const hotels=useCtripStore(x=>x.hotels);
  return <Page title={s.exploreTitle} tabs><div className="ct-hero ct-explore-hero"><div className="ct-sun"/><div className="ct-skyline"/><span>{s.osakaLabel}</span><h2>{s.osaka}</h2><p>{s.osakaSub}</p></div><h2 className="ct-section-title">{s.exploreHotel}</h2><div className="ct-hotel-grid">{hotels.map((h,i)=><button className="ct-card" key={h.id} {...bindTap('hotels.open')}><div className={'ct-hotel-art ct-art-'+i}><IcHotel size={48}/></div><h3>{h.name}</h3><p>{h.roomType==='twin'?s.twin:s.double}</p></button>)}</div>{!hotels.length&&<Empty>{s.noHotels}</Empty>}</Page>;
}
export function TripsPage(){
  const s=useCtripStrings();const orders=useCtripStore(x=>x.orders);const {bindTap}=useCtripGestures();
  const active=orders.filter(o=>o.status!=='cancelled');
  return <Page title={s.tripTitle} tabs><section className="ct-card ct-trip-banner"><small>{s.nextTrip}</small><h2>{s.tripPlan}</h2><div className="ct-row"><button className="ct-chip" {...bindTap('flights.open')}>{s.seeFlight}</button><button className="ct-chip" {...bindTap('hotels.open')}>{s.seeHotel}</button></div></section>{active.map(o=><OrderCard key={o.id} order={o}/>)}{!active.length&&<Empty>{s.noOrders}</Empty>}<button className="ct-link" {...bindTap('orders.open')}>{s.viewOrders}<IcNext size={16}/></button></Page>;
}
export function MePage(){
  const s=useCtripStrings();const {bindTap}=useCtripGestures();const orders=useCtripStore(x=>x.orders);
  return <Page title={s.profileTitle} tabs><section className="ct-member"><div className="ct-avatar"><IcMe size={30}/></div><h2>{s.member}</h2><p>{s.memberSub}</p></section><section className="ct-card"><button className="ct-row ct-wide" {...bindTap('orders.open')}><h2>{s.myOrders}</h2><span>{s.all}<IcNext size={14}/></span></button><div className="ct-counts"><button {...bindTap('orders.open')}><b>{orders.filter(o=>o.status==='unpaid').length}</b>{s.pendingPayment}</button><button {...bindTap('tab.trips')}><b>{orders.filter(o=>!['cancelled','unpaid'].includes(o.status)).length}</b>{s.upcoming}</button><button {...bindTap('orders.open')}><b>{orders.filter(o=>o.status==='cancelled').length}</b>{s.history}</button></div></section><section className="ct-card"><h2>{s.benefits}</h2><p>{s.benefitsHint}</p><button className="ct-link" {...bindTap('tab.messages')}>{s.refund}<IcNext size={16}/></button></section></Page>;
}
