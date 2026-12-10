import {describe,expect,it} from 'vitest';
import {canSubmitMessage,messagePlaceholder} from '../phone/mobile/messageCapabilities';
import type {PhoneState} from '../shared/types';
import {strings as s} from '../shared/res/phoneStrings';
const phone=(extra:Partial<PhoneState>={})=>({phase:'running',agentReady:true,debug:false,...extra} as PhoneState);
describe('phone owner command entry',()=>{
  it('allows ready and running non-Debug trials, including while the Agent is working',()=>{
    expect(canSubmitMessage(phone({phase:'ready'}))).toBe(true);
    expect(canSubmitMessage(phone({phase:'playground'}))).toBe(true);
    expect(messagePlaceholder(phone({phase:'playground'}),'type')).toBe('type');
    expect(canSubmitMessage(phone({phase:'playground',readOnly:true}))).toBe(false);
    expect(canSubmitMessage(phone({turns:[{id:'busy',status:'running'}] as PhoneState['turns']}))).toBe(true);
  });
  it('keeps preview, historical, closed and unprepared phones read-only',()=>{
    for(const state of [null,phone({readOnly:true}),phone({agentReady:false}),...['completed','failed','timeout'].map(phase=>phone({phase}))])expect(canSubmitMessage(state)).toBe(false);
  });
  it('reserves scripted visual input until its actual send and explains the disabled state',()=>{
    const pending=phone({userMessageInteractions:[{id:'i',eventId:'e',content:'frozen',status:'pending',createdAt:1,timestamp:1}]});
    expect(canSubmitMessage(pending)).toBe(false);
    expect(messagePlaceholder(pending,'type')).toBe(s.assistantWaiting);
    expect(messagePlaceholder(phone({readOnly:true}),'type')).toBe(s.assistantReadonly);
    expect(messagePlaceholder(phone({agentReady:false}),'type')).toBe(s.assistantPreparing);
    expect(messagePlaceholder(phone(),'type')).toBe('type');
  });
});
