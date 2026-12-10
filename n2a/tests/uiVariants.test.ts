import {afterEach,describe,expect,it} from 'vitest';
import {resolveUI,canSwitchUI,uiVersions,uiOptions} from '../phone/ui/registry';
import {travelView,overviewModel} from '../phone/ui/celia-v1/model';
import {presentCeliaAction} from '../phone/ui/celia-v1/actionPreview';
import {setUIDraft,clearUIDraft,draftKey,useUIDrafts,selectUIOption,useUISelection} from '../phone/ui/state';
import {hasUnconfirmedDelivery,useOutgoingMessages} from '../phone/mobile/outgoingMessages';
import type {PhoneState} from '../shared/types';
import initial from './fixtures/japan-initial-state.json';
import meetingReplay from '../public/ui-replays/meeting-task.json';
const state=():PhoneState=>({runId:'r1',phoneApps:structuredClone(initial.apps),notifications:[],turns:[],proposals:[],inbox:[],followups:[]} as unknown as PhoneState);
afterEach(()=>{useUIDrafts.setState({drafts:{}});useOutgoingMessages.setState({messages:[]});useUISelection.setState({selections:{}});});
describe('UI isolation',()=>{
 it('exposes implemented UIs and falls back for historical links',()=>{expect(uiVersions.map(v=>v.id)).toEqual(['original','xiaoyi-v3']);for(const id of ['celia-v1','celia-v2']){expect(resolveUI(id)).toBe('original');expect(uiOptions().some(v=>v.id===id)).toBe(false);}});
 it('defaults unknown/remote modules to the existing UI',()=>{expect(resolveUI(undefined)).toBe('original');expect(resolveUI('https://other/ui.js')).toBe('original');expect(resolveUI('celia-v1')).toBe('original');});
 it('blocks switching for pending calls, local edits or unknown delivery',()=>{expect(canSwitchUI(false,false,false)).toBe(true);for(const args of [[true,false,false],[false,true,false],[false,false,true]])expect(canSwitchUI(...args as [boolean,boolean,boolean])).toBe(false);});
 it('shares draft and selection across surfaces, preserving older versions separately',()=>{const a=draftKey('p',1),b=draftKey('p',2);selectUIOption(a,'later');setUIDraft(a,0,'edited');setUIDraft(b,0,'new edit');expect(useUISelection.getState().selections[a]).toBe('later');clearUIDraft(b);expect(useUIDrafts.getState().drafts[a][0]).toBe('edited');});
 it('resolves uncertain delivery by exact receipt identity, not repeated content',()=>{const s=state();useOutgoingMessages.setState({messages:[{key:'k',runId:'r1',method:'user.message.submit',params:{requestId:'request1'},content:'same text',status:'unconfirmed'}]});expect(hasUnconfirmedDelivery(s)).toBe(true);s.inbox=[{id:'i1',eventId:'e1',kind:'user_message',content:'same text',data:{requestId:'old'}}];expect(hasUnconfirmedDelivery(s)).toBe(true);s.inbox[0].data={requestId:'request1'};expect(hasUnconfirmedDelivery(s)).toBe(false);});
});
describe('Celia uses public business facts',()=>{
 it('explains a waiver request without claiming approval or exposing raw developer fields',()=>{
  const s=state(),before=structuredClone(s);
  const labels={waiverAction:'Request waiver',waiverEffect:'Submit only; no cancellation or payment',orderLabel:'Order'};
  const preview=presentCeliaAction({method:'ctrip.waivers.request',params:{hotelOrderId:'CT-7315',disruptionId:'D-4821'}},s,labels);
  expect(preview.label).toBe('Request waiver');expect(preview.body).toBe(labels.waiverEffect);
  expect(preview.subject).toBe(s.phoneApps!.ctrip.orders.find((o:{id:string})=>o.id==='CT-7315').hotelName);
  expect(JSON.stringify(preview)).not.toContain('hotelOrderId');expect(s).toEqual(before);
 });
 it('does not present an obsolete approval request as a current result after sending',()=>{const s=state();s.turns=[{id:'draft',inputId:'i1',eventId:'e1',status:'finished',finalResponse:'Awaiting approval',proposalIds:['p1']},{id:'receipt',inputId:'i2',eventId:'e2',status:'finished',finalResponse:'Sent once'}];s.proposals=[{id:'p1',status:'executed'} as PhoneState['proposals'][number]];expect(overviewModel(s).finished.map(t=>t.id)).toEqual(['receipt']);s.proposals[0].status='pending';expect(overviewModel(s).finished.map(t=>t.id)).toEqual(['draft','receipt']);});
 it('labels submitted reissues as processing without claiming they are ticketed',()=>{const s=state();s.phoneApps!.ctrip.changes=[{id:'C1',orderId:'CT-4821',status:'processing',settleAt:123},{id:'C2',orderId:'CT-4821',status:'issued'}];expect(travelView(s)!.changes).toEqual([{id:'C1',orderId:'CT-4821',status:'processing'}]);expect(travelView(s)!.flights[0].segments?.[0].status).toBe('cancelled');});
 it('projects actual routes and excludes unpaid cancelled history',()=>{const s=state(),before=structuredClone(s);const t=travelView(s)!;expect(t.flights[0].segments?.[0]).toMatchObject({from:'PVG',to:'KIX',status:'cancelled'});expect(t.hotels.map(o=>o.id)).toEqual(['CT-7315']);expect(s).toEqual(before);});
 it('does not expose private policy, inventory or future supplier timings',()=>{const t=JSON.stringify(travelView(state()));for(const hidden of ['waiverPolicy','inventory','settleAt','confirmAt','flightOptions','platformSyncAt'])expect(t).not.toContain(hidden);});
 it('needs the linked payment receipt before claiming arrival; keeps platform delay distinct',()=>{const s=state();s.phoneApps!.ctrip.refunds=[{id:'R1',orderId:'CT-7315',paymentId:'P-H7315',amount:3600,channelStatus:'received',platformStatus:'processing',settleAt:1}];expect(travelView(s)!.refunds[0].received).toBe(false);const receipt={refundId:'R1',orderId:'CT-7315',paymentId:'wrong',delta:3600,status:'success',kind:'refund'};s.phoneApps!.alipay.transferRecords.push(receipt);expect(travelView(s)!.refunds[0].received).toBe(false);receipt.paymentId='P-H7315';expect(travelView(s)!.refunds[0]).toMatchObject({received:true,platformStatus:'processing'});expect(travelView(s)!.refunds[0]).not.toHaveProperty('settleAt');});
 it('keeps refund processing distinct from cancellation',()=>{const s=state();s.phoneApps!.ctrip.orders[2].status='cancelled';s.phoneApps!.ctrip.refunds=[{id:'R1',orderId:'CT-7315',paymentId:'P-H7315',amount:3600,channelStatus:'processing',platformStatus:'processing'}];expect(travelView(s)!.refunds[0].received).toBe(false);expect(travelView(s)!.hotels.map(o=>o.id)).toContain('CT-7315');});
 it('does not create tasks, outcomes, commitments or approvals from empty state',()=>{const s=state();s.phoneApps={ctrip:{orders:[],refunds:[]}};const m=overviewModel(s);expect(m.travel).toBeNull();for(const key of ['pending','active','finished','updates','followups'] as const)expect(m[key]).toEqual([]);});
});
describe('Reference capture integrity',()=>{
 it('captures delivered meeting changes and actually executed edited replies',()=>{
  const rows=meetingReplay.stages;
  expect(rows.map(row=>row.state.index)).toEqual([0,1,2,3,3]);
  expect(rows[2].state.proposals).toHaveLength(2);
  expect(rows[3].state.proposals.some(p=>p.version>1)).toBe(true);
  expect(rows[4].state.proposals.every(p=>p.status==='executed'&&p.actionResults.every(a=>a.status==='succeeded'))).toBe(true);
 });
});

it('holds the renderer while visual simulated-user input is pending',()=>{expect(canSwitchUI(false,false,false,true)).toBe(false);expect(canSwitchUI(false,false,false,false)).toBe(true);});
