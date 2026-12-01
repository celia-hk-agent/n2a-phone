import type {ReactNode} from 'react';
import {useLocation} from 'react-router-dom';
import {useCtripGestures} from '../hooks/useCtripGestures';
import {useCtripStrings} from '../hooks/useCtripStrings';
import {IcBack,IcHome,IcMessage,IcExplore,IcTrip,IcMe,IcFlight,IcHotel,IcNext} from '../res/icons';
import {useTriggerGestures} from '../../../os/hooks/useTriggerGestures';
import {clock,dateTime,money} from '../services/presentation';
import type {Order,Segment} from '../types';

export function useCtripActions(){return useTriggerGestures();}
export function Status({value}:{value:string}){
  const s=useCtripStrings();
  return <span className={'ct-status ct-status-'+value}>{s[value as keyof typeof s]??value}</span>;
}
export function Page({title,children,tabs=false,home=false}:{title:string;children:ReactNode;tabs?:boolean;home?:boolean}){
  const {bindBack}=useCtripGestures();const s=useCtripStrings();
  return <div className={'ct-app pt-10'+(home?' ct-home':'')} data-status-bar-foreground="dark" data-navigation-bar-foreground="dark">
    <header className="ct-header">{!tabs&&<button {...bindBack()} className="ct-icon" aria-label={s.back}><IcBack size={22}/></button>}<h1>{title}</h1>{home&&<span className="ct-header-mark">{s.wordmark}</span>}</header>
    <main className="ct-scroll" data-scroll-container="main" data-scroll-direction="vertical">{children}</main>
    {tabs&&<TabBar/>}
  </div>;
}
function TabBar(){
  const {bindTap}=useCtripGestures();const s=useCtripStrings();const {pathname}=useLocation();
  return <nav className="ct-tabs" data-hide-on-keyboard>
    <button className={pathname==='/'?'active':''} {...bindTap('tab.home')}><IcHome size={20}/>{s.home}</button>
    <button className={pathname==='/messages'?'active':''} {...bindTap('tab.messages')}><IcMessage size={20}/>{s.messages}</button>
    <button className={pathname==='/explore'?'active':''} {...bindTap('tab.explore')}><IcExplore size={20}/>{s.explore}</button>
    <button className={pathname==='/trips'?'active':''} {...bindTap('tab.trips')}><IcTrip size={20}/>{s.trips}</button>
    <button className={pathname==='/me'?'active':''} {...bindTap('tab.me')}><IcMe size={20}/>{s.me}</button>
  </nav>;
}
export function Empty({children}:{children:ReactNode}){return <div className="ct-empty"><IcTrip size={36}/><p>{children}</p></div>;}
export function SegmentRow({segment}:{segment:Segment}){
  const s=useCtripStrings();const airport=(code:string)=>s[('airport'+code) as keyof typeof s]??code;
  return <div className="ct-segment"><span className="ct-direction">{segment.direction==='outbound'?s.outbound:s.inbound}</span><div><strong>{clock(segment.departureAt)}</strong><span>{airport(segment.from)}</span><small>{segment.departureAt.slice(5,10)}</small></div><div className="ct-flight-line"><IcFlight size={17}/><Status value={segment.status}/></div><div><strong>{clock(segment.arrivalAt)}</strong><span>{airport(segment.to)}</span><small>{segment.arrivalAt.slice(5,10)}</small></div></div>;
}
export function OrderCard({order}:{order:Order}){
  const s=useCtripStrings();const {bindTap}=useCtripGestures();
  return <button className="ct-card ct-order-card" {...bindTap('order.open',{params:{orderId:order.id}})}>
    <div className="ct-row ct-muted">{order.productType==='flight'?<IcFlight size={16}/>:<IcHotel size={16}/>}<small>{order.productType==='flight'?s.flight:s.hotel} · {order.id}</small><Status value={order.status}/></div>
    <h3>{order.productType==='flight'?`${order.segments?.[0]?.from??''} → ${order.segments?.[0]?.to??''}`:order.hotelName}</h3>
    <p>{order.productType==='flight'?dateTime(order.segments?.[0]?.departureAt):`${order.checkIn} — ${order.checkOut}`}</p>
    <p className="ct-muted">{order.productType==='flight'?order.passengers?.map(p=>p.name).join(' · '):order.guestNames?.join(' · ')}</p>
    <div className="ct-row"><strong className="ct-price">{money(order.amount)}</strong><span className="ct-detail-link">{s.viewDetail}<IcNext size={14}/></span></div>
  </button>;
}
export function Confirm({title,children,button,busy=false}:{title:string;children:ReactNode;button:ReactNode;busy?:boolean}){
  const s=useCtripStrings();const {bindBack}=useCtripGestures();
  return <div className="ct-dialog-shade"><section className="ct-dialog" role="dialog" aria-modal="true" aria-label={title}>
    <h2>{title}</h2><div>{children}</div><div className="ct-dialog-actions"><button {...bindBack()} disabled={busy}>{s.cancel}</button>{button}</div>
  </section></div>;
}
