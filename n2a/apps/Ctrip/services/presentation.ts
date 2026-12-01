import * as TimeService from '../../../os/TimeService';
import type {CtripState, FlightOption, Hotel, HotelQuote, Order} from '../types';
// Pure projections for previews and archived snapshots. Business writes always go to Service.
export function hotelQuote(hotel:Hotel,checkIn:string,checkOut:string,guests:number,roomType:string):HotelQuote {
  const start=TimeService.parseToTimestamp(checkIn+'T00:00:00Z');
  const end=TimeService.parseToTimestamp(checkOut+'T00:00:00Z');
  const nights=(end-start)/86400000;
  const valid=Number.isInteger(nights)&&nights>=1&&nights<=30;
  const days=valid?Array.from({length:nights},(_,i)=>TimeService.fromTimestamp(start+i*86400000).toISOString().slice(0,10)):[];
  const available=valid&&hotel.roomType===roomType&&guests<=hotel.maxGuests&&days.every(d=>(hotel.inventory[d]?.rooms??0)>0);
  const cents=days.reduce((sum,d)=>sum+Math.round((hotel.inventory[d]?.price??0)*100),0);
  return {hotelId:hotel.id,hotelName:hotel.name,checkIn,checkOut,roomType,guests,nights:valid?nights:0,available,
    ...(available?{amount:cents/100,quoteId:`${hotel.id}:${checkIn}:${checkOut}:${guests}:${roomType}:${cents}`}:{})};
}
export function availableFlight(option:FlightOption,order:Order,time:number){
  return option.seats>=(order.passengers?.length??1)&&(!option.unavailableAt||time<TimeService.parseToTimestamp(option.unavailableAt));
}
export function cancellationQuote(data:CtripState,order:Order,time:number){
  const waiver=data.waivers.find(w=>w.orderId===order.id&&w.status==='approved'&&w.expiresAt&&time<=TimeService.parseToTimestamp(w.expiresAt));
  const free=order.freeCancelUntil&&time<=TimeService.parseToTimestamp(order.freeCancelUntil);
  const fee=order.status==='cancelled'?(order.chargedCancellationFee??0):!order.paymentId||free||waiver?0:(order.cancellationFee??0);
  return {cancellationFee:fee,refundAmount:Math.max(0,Math.round(((order.paymentId?order.amount:0)-fee)*100)/100)};
}
// Keep each airport's local time from the source ISO, including its timezone offset.
export function dateTime(value?:string){return value?value.slice(5,16).replace('T',' '):'—';}
export function clock(value:string){return value.slice(11,16);}
export function money(value:number){return `¥${value.toLocaleString('zh-CN',{maximumFractionDigits:2})}`;}
