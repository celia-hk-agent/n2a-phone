import {describe,it,expect} from 'vitest';
import {approvalIntent,executeApprovalBatch,pendingNow,type Edits,type Selections} from '../phone/ui/xiaoyi-v3/approvalBatch';
import {draftKey} from '../phone/ui/state';
import type {PhoneState} from '../shared/types';
import meeting from '../public/ui-replays/meeting-task.json';
function setup(){
 const state=structuredClone(meeting.stages[2].state) as unknown as PhoneState;state.readOnly=false;state.uiCapabilities={messageBodyEdits:1};
 const drafts:Edits={},selections:Selections={},calls:Record<string,unknown>[]=[],done:string[]=[];
 const live={state:state as PhoneState|null,decidable:true,pending:false,drafts,selections};
 return {state,live,drafts,selections,calls,done,capture:()=>pendingNow(state).map(p=>approvalIntent(p,state,drafts,selections)!),io:{current:()=>live,submit:async(params:Record<string,unknown>)=>{calls.push(params);state.proposals.find(p=>p.id===params.id)!.status='executed';},completed:(i:{id:string})=>done.push(i.id)}};
}
describe('batch approval is the reviewed snapshot, not a moving queue',()=>{
 it('executes each visible version exactly once with captured edits',async()=>{const x=setup(),p=x.state.proposals[0];x.drafts[draftKey(p.id,p.version)]={0:'明天不能参加。'};const r=await executeApprovalBatch(x.state.runId,x.capture(),x.io);expect(r.reason).toBe('complete');expect(x.calls).toHaveLength(2);expect(x.calls[0].messageEdits).toEqual({'0':'明天不能参加。'});expect(x.done).toHaveLength(2);});
 it('stops if a later version changes after the first action',async()=>{const x=setup(),submit=x.io.submit;x.io.submit=async p=>{await submit(p);x.state.proposals[1].version++;};const r=await executeApprovalBatch(x.state.runId,x.capture(),x.io);expect(r.completed).toBe(1);expect(r.reason).toBe('changed');expect(x.calls).toHaveLength(1);});
 it('stops if a later draft changes, rather than sending newly typed text',async()=>{const x=setup(),submit=x.io.submit;x.io.submit=async p=>{await submit(p);const q=x.state.proposals[1];x.drafts[draftKey(q.id,q.version)]={0:'新的未审查文本'};};const r=await executeApprovalBatch(x.state.runId,x.capture(),x.io);expect(r.reason).toBe('changed');expect(x.calls).toHaveLength(1);});
 it('stops on a normal bridge response whose proposal failed',async()=>{const x=setup();x.io.submit=async p=>{x.calls.push(p);x.state.proposals.find(q=>q.id===p.id)!.status='failed';};const r=await executeApprovalBatch(x.state.runId,x.capture(),x.io);expect(r.reason).toBe('failed');expect(r.completed).toBe(0);expect(x.calls).toHaveLength(1);expect(x.done).toHaveLength(0);});
 it('does not replay an unknown outcome or proceed after a rejected request',async()=>{const x=setup();x.io.submit=async p=>{x.calls.push(p);throw new Error('timeout');};const r=await executeApprovalBatch(x.state.runId,x.capture(),x.io);expect(r.reason).toBe('unknown');expect(x.calls).toHaveLength(1);});
 it('stops if a new pending item arrives; never includes it silently',async()=>{const x=setup(),captured=x.capture();x.state.proposals.push({...structuredClone(x.state.proposals[0]),id:'new'});const r=await executeApprovalBatch(x.state.runId,captured,x.io);expect(r.reason).toBe('changed');expect(x.calls).toHaveLength(0);});
 it('respects run, permission and read-only changes',async()=>{for(const change of ['run','permission','readOnly']){const x=setup(),captured=x.capture(),run=x.state.runId;if(change==='run')x.state.runId='other';if(change==='permission')x.live.decidable=false;if(change==='readOnly')x.state.readOnly=true;expect((await executeApprovalBatch(run,captured,x.io)).reason).toBe('unavailable');expect(x.calls).toHaveLength(0);}});
 it('does not capture empty actions, required-review items, missing options or invalid edits',()=>{const x=setup(),p=x.state.proposals[0];p.needsReview=true;expect(approvalIntent(p,x.state,x.drafts,x.selections)).toBeUndefined();p.needsReview=false;p.options=[{id:'one',label:'one',actions:p.actions}];expect(approvalIntent(p,x.state,x.drafts,x.selections)).toBeUndefined();p.selectedOptionId='one';x.drafts[draftKey(p.id,p.version)]={0:''};expect(approvalIntent(p,x.state,x.drafts,x.selections)).toBeUndefined();});
 it('stops when the visible action request changes even if version and executable action do not',async()=>{
  const x=setup(),captured=x.capture();x.state.proposals[0].actionRequest='回复收到，暂不确认参会';
  const r=await executeApprovalBatch(x.state.runId,captured,x.io);
  expect(r.reason).toBe('changed');expect(x.calls).toHaveLength(0);
 });
 it('stops before the next item if its request changes during batch execution',async()=>{
  const x=setup(),submit=x.io.submit;
  x.io.submit=async params=>{await submit(params);x.state.proposals[1].actionRequest='回复资料收到，稍后核对';};
  const r=await executeApprovalBatch(x.state.runId,x.capture(),x.io);
  expect(r.completed).toBe(1);expect(r.reason).toBe('changed');expect(x.calls).toHaveLength(1);
 });
 it('captures request identity but never sends display metadata as an executable parameter',async()=>{
  const x=setup(),intents=x.capture();
  expect(JSON.parse(intents[0].fingerprint).actionRequest).toBe(x.state.proposals[0].actionRequest);
  const r=await executeApprovalBatch(x.state.runId,intents,x.io);
  expect(r.reason).toBe('complete');
  for(const params of x.calls){expect(params).not.toHaveProperty('actionRequest');expect(params).not.toHaveProperty('fingerprint');}
 });

});
