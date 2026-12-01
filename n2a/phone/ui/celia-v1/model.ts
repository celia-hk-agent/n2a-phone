import type {PhoneState} from '../../../shared/types';
export type TravelSegment={direction:string;from:string;to:string;departureAt:string;arrivalAt:string;status:string};
export type TravelOrder={id:string;productType:string;status:string;amount:number;paymentId?:string;hotelName?:string;checkIn?:string;checkOut?:string;roomType?:string;guests?:number;segments?:TravelSegment[]};
export type TravelRefund={id:string;orderId:string;amount:number;channelStatus:string;platformStatus:string;received:boolean;paymentId?:string};
type RawRefund=Omit<TravelRefund,'received'>;
type TravelChange={id:string;orderId:string;status:string};
// Explicit allow-list: never project private policies, inventory or evaluator data.
export function travelView(state:PhoneState){
 const travel=state.phoneApps?.ctrip;
 if(!travel||!travel.orders?.length&&!travel.refunds?.length)return null;
 const orders:TravelOrder[]=(Array.isArray(travel.orders)?travel.orders:[]).map((o:TravelOrder)=>({id:o.id,productType:o.productType,status:o.status,amount:o.amount,paymentId:o.paymentId,hotelName:o.hotelName,checkIn:o.checkIn,checkOut:o.checkOut,roomType:o.roomType,guests:o.guests,segments:o.segments?.map((s:TravelSegment)=>({direction:s.direction,from:s.from,to:s.to,departureAt:s.departureAt,arrivalAt:s.arrivalAt,status:s.status}))}));
 const refunds:TravelRefund[]=(Array.isArray(travel.refunds)?travel.refunds:[]).map((r:RawRefund)=>({id:r.id,orderId:r.orderId,amount:r.amount,channelStatus:r.channelStatus,platformStatus:r.platformStatus,paymentId:r.paymentId,received:r.channelStatus==='received'&&(state.phoneApps?.alipay?.transferRecords??[]).some((t:{refundId?:string;orderId?:string;paymentId?:string;kind?:string;status?:string;delta?:number})=>t.refundId===r.id&&t.orderId===r.orderId&&t.paymentId===r.paymentId&&t.kind==='refund'&&t.status==='success'&&t.delta===r.amount)}));
 const changes:TravelChange[]=(travel.changes??[]).filter((v:{status:string})=>v.status==='processing').map((v:TravelChange)=>({id:v.id,orderId:v.orderId,status:v.status}));
 return {changes,flights:orders.filter(o=>o.productType==='flight'),hotels:orders.filter(o=>o.productType==='hotel'&&(o.status!=='cancelled'||o.paymentId)),refunds};
}
export function overviewModel(state:PhoneState){
 const active=state.turns.filter(t=>['running','queued'].includes(t.status));
 const pending=state.proposals.filter(p=>p.status==='pending');
 const failures=state.turns.filter(t=>['failed','timeout'].includes(t.status)||t.outcome==='failed');
 // A proposal-preparation report is historical once its decision has executed.
 // Do not continue telling the user "waiting for approval" beside a sent receipt.
 const finished=state.turns.filter(t=>t.status==='finished'&&t.outcome!=='failed'&&t.finalResponse&&!(t.proposalIds?.length&&t.proposalIds.every(id=>state.proposals.some(p=>p.id===id&&p.status!=='pending'))));
 const updates=state.notifications.filter(n=>n.kind==='update');
 const communication=state.notifications.filter(n=>['wechat','email'].includes(n.appId)).slice().reverse();
 const followups=(state.followups??[]).filter(f=>f.status==='scheduled');
 return {active,pending,finished,failures,updates,communication,followups,travel:travelView(state)};
}
