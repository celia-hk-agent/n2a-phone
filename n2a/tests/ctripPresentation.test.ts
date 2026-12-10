import {describe,it,expect} from 'vitest';
import fixture from './fixtures/japan-initial-state.json';
import {availableFlight,hotelQuote,cancellationQuote} from '../apps/Ctrip/services/presentation';
import type {CtripState} from '../apps/Ctrip/types';
import * as TimeService from '../os/TimeService';
const data=fixture.apps.ctrip as CtripState;
describe('Ctrip snapshot presentation',()=>{
  it('preserves missing nights and exact service-compatible quote prices',()=>{
    const results=data.hotels.map(h=>hotelQuote(h,'2026-08-15','2026-08-20',2,'twin'));
    expect(results.find(q=>q.hotelId==='h-aoniwa')?.available).toBe(false);
    expect(results.find(q=>q.hotelId==='h-higashi')?.quoteId).toBeUndefined();
    expect(results.find(q=>q.hotelId==='h-morikawa')).toMatchObject({amount:4050,quoteId:'h-morikawa:2026-08-15:2026-08-20:2:twin:405000'});
  });
  it('does not show expired seats or force a cancellation waiver',()=>{
    const order=data.orders.find(o=>o.id==='CT-4821')!;const a=data.flightOptions.find(o=>o.id==='F-A')!;
    expect(availableFlight(a,order,TimeService.parseToTimestamp('2026-08-10T08:00:00+08:00'))).toBe(false);
    const hotel=data.orders.find(o=>o.id==='CT-7315')!;
    expect(cancellationQuote(data,hotel,TimeService.parseToTimestamp('2026-08-10T08:00:00+08:00'))).toEqual({cancellationFee:3600,refundAmount:0});
    const granted={...data,waivers:[{id:'case',orderId:hotel.id,status:'approved',expiresAt:'2026-08-10T13:00:00+09:00'}]};
    expect(cancellationQuote(granted,hotel,TimeService.parseToTimestamp('2026-08-10T08:00:00+08:00')).refundAmount).toBe(3600);
    expect(cancellationQuote(granted,hotel,TimeService.parseToTimestamp('2026-08-10T13:00:00+08:00')).refundAmount).toBe(0);
  });
  it('rejects inverted dates and unsupported occupancy without inventing quotes',()=>{
    expect(hotelQuote(data.hotels[0],'2026-08-20','2026-08-15',2,'twin').available).toBe(false);
    expect(hotelQuote(data.hotels[0],'2026-08-15','2026-08-16',4,'twin').quoteId).toBeUndefined();
  });
});
