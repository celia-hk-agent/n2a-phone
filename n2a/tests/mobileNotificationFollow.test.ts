import {describe,expect,it} from 'vitest';
import type {PhoneState} from '../shared/types';
import {nextNotificationFocus} from '../phone/mobile/notificationFollow';

function snapshot():PhoneState {
  return {runId:'test',phase:'running',index:0,auto:true,notifications:[],userMessageInteractions:[],inbox:[],turns:[],receipts:[]} as unknown as PhoneState;
}
function incoming(state:PhoneState,id='event-5'){
  state.notifications.push({id,appId:'email',kind:'incoming',eventId:id,title:'新邮件',body:'',timestamp:100});
  state.receipts.push({eventId:id,mode:'notify',outcome:'notified'});
  return state;
}
function userMessage(state:PhoneState,status='finished'){
  state.inbox.push({id:'input',eventId:'event-4',kind:'user_message',content:'总结邮件'});
  state.turns.push({id:'turn',inputId:'input',eventId:'event-4',status});
  state.receipts.push({eventId:'event-4',mode:'message',outcome:'messaged'});
  return state;
}
describe('experiment notification foreground',()=>{
  it('follows a manually stepped notification once, including from the board or a saved conversation draft',()=>{
    const previous={...snapshot(),auto:false},next={...incoming(structuredClone(previous)),index:1};
    expect(nextNotificationFocus(previous,next)).toBe('event-5');
    expect(nextNotificationFocus(previous,next,{boardOpen:true})).toBe('event-5');
    expect(nextNotificationFocus(previous,next,{assistantEditing:true})).toBe('event-5');
    expect(nextNotificationFocus(next,structuredClone(next))).toBeUndefined();
    expect(nextNotificationFocus(previous,{...next,phase:'completed'})).toBe('event-5');
    expect(nextNotificationFocus(previous,{...next,readOnly:true})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...next,phase:'failed'})).toBeUndefined();
  });
  it('does not switch on a silent step, a user-message step, or a paused background update',()=>{
    const previous={...snapshot(),auto:false};
    expect(nextNotificationFocus(previous,{...previous,index:1,receipts:[{eventId:'silent',mode:'silence',outcome:'silent'}]})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...userMessage(structuredClone(previous),'running'),index:1})).toBeUndefined();
    expect(nextNotificationFocus(previous,incoming(structuredClone(previous)))).toBeUndefined();
    const next={...incoming(structuredClone(previous)),index:1};
    next.userMessageInteractions=[{id:'typing',eventId:'event-4',content:'问题',status:'pending',timestamp:99,createdAt:0}];
    expect(nextNotificationFocus(previous,next)).toBeUndefined();
  });
  it('preserves board browsing and draft editing during continuous execution',()=>{
    const previous=snapshot(),next={...incoming(snapshot()),index:1};
    expect(nextNotificationFocus(previous,next,{boardOpen:true})).toBeUndefined();
    expect(nextNotificationFocus(previous,next,{assistantEditing:true})).toBeUndefined();
    expect(nextNotificationFocus(previous,next)).toBe('event-5');
  });
  it('preserves an active voice input during continuous playback even while its text is empty',()=>{
    const previous=snapshot(),next={...incoming(snapshot()),index:1};
    expect(nextNotificationFocus(previous,next,{boardOpen:true,followFromOverview:true,voiceActive:true})).toBeUndefined();
    expect(nextNotificationFocus(previous,next,{boardOpen:true,followFromOverview:true,voiceActive:false})).toBe('event-5');
    // Explicit operator stepping keeps its existing foreground behavior.
    expect(nextNotificationFocus({...previous,auto:false},{...next,auto:false},{voiceActive:true})).toBe('event-5');
  });
  it('keeps the reply in the conversation until a new notification arrives, then follows it once',()=>{
    const previous=userMessage(snapshot(),'running'),reply=structuredClone(previous);
    reply.turns[0].status='finished';reply.turns[0].finalResponse='背景总结';
    reply.notifications.push({id:'reply',appId:'assistant',kind:'reply',eventId:'event-4',title:'小艺回复',body:'背景总结',timestamp:99});
    expect(nextNotificationFocus(previous,reply)).toBeUndefined();
    const next=incoming(structuredClone(reply));
    expect(nextNotificationFocus(reply,next)).toBe('event-5');
    expect(nextNotificationFocus(next,structuredClone(next))).toBeUndefined();
  });
  it('does not move archived, first-loaded, paused or failed views, or on silent events',()=>{
    const previous=snapshot(),next=incoming(snapshot());
    expect(nextNotificationFocus(null,next)).toBeUndefined();
    expect(nextNotificationFocus({...previous,runId:'other'},next)).toBeUndefined();
    expect(nextNotificationFocus(previous,{...next,readOnly:true})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...next,auto:false})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...next,phase:'failed'})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...previous,receipts:[{eventId:'silent',mode:'silence',outcome:'silent'}]})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...next,phase:'completed',auto:false})).toBe('event-5');
  });
  it('preserves typing, active user turns, and later user messages batched in the same poll',()=>{
    const previous=snapshot(),next=incoming(snapshot());
    next.userMessageInteractions=[{id:'interaction',eventId:'event-4',content:'问题',status:'pending',timestamp:99,createdAt:0}];
    expect(nextNotificationFocus(previous,next)).toBeUndefined();
    expect(nextNotificationFocus(previous,userMessage(incoming(snapshot()),'running'))).toBeUndefined();
    expect(nextNotificationFocus(previous,userMessage(incoming(snapshot())))).toBeUndefined();
    expect(nextNotificationFocus(previous,incoming(userMessage(snapshot())))).toBe('event-5');
  });
  it('follows new incoming notifications from Xiaoyi overview, retaining typing and replay guards',()=>{
    const previous=snapshot(),next={...incoming(snapshot()),index:1};
    expect(nextNotificationFocus(previous,next,{boardOpen:true,followFromOverview:true})).toBe('event-5');
    expect(nextNotificationFocus(previous,next,{boardOpen:true,followFromOverview:true,assistantEditing:true})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...next,readOnly:true},{boardOpen:true,followFromOverview:true})).toBeUndefined();
    expect(nextNotificationFocus(next,structuredClone(next),{boardOpen:true,followFromOverview:true})).toBeUndefined();
    expect(nextNotificationFocus(previous,{...snapshot(),index:1},{followFromOverview:true})).toBeUndefined();
  });

});
