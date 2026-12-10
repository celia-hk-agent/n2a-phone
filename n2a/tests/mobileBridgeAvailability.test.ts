import {afterEach,expect,it,vi} from 'vitest';
import {call,useBridge,initializeBridge} from '../phone/mobile/bridge';
import type {PhoneState} from '../shared/types';
import {strings as s} from '../shared/res/phoneStrings';

afterEach(()=>{useBridge.setState(useBridge.getInitialState(),true);vi.unstubAllGlobals();});

it('does not send user input or approvals from a retained disconnected snapshot',async()=>{
  const postMessage=vi.fn();vi.stubGlobal('parent',{postMessage});
  useBridge.setState({state:{phase:'running',readOnly:false} as PhoneState,decidable:false,canMessage:false,writable:false});
  for(const method of ['user.message.send','user.message.submit','agent.proposals.decide','user.wechat.read','user.phone.dial','user.phone.hangup','user.sms.send']){
    await expect(call(method,{})).rejects.toThrow(s.phoneReadOnly);
  }
  expect(postMessage).not.toHaveBeenCalled();
  expect(useBridge.getState().pending).toBe(false);
});

it('accepts a small message receipt without replacing the phone snapshot',async()=>{
  let receive!:(event:MessageEvent)=>void;
  const postMessage=vi.fn(),apply=vi.fn();
  const parent={postMessage};
  vi.stubGlobal('parent',parent);vi.stubGlobal('location',{origin:'http://localhost'});
  vi.stubGlobal('window',{addEventListener:(_name:string,listener:typeof receive)=>{receive=listener;},setTimeout,clearTimeout});
  const state={phase:'running',runId:'r'} as PhoneState;
  initializeBridge(apply);
  receive({source:parent,origin:location.origin,data:{kind:'n2a.mobile.state',channel:'channel',state,canMessage:true,decidable:true}} as unknown as MessageEvent);
  const request=call('user.message.submit',{requestId:'same-id',content:'hello'});
  const id=postMessage.mock.calls.at(-1)![0].id;
  const receipt={inputId:'input-1',turnId:'turn-1'};
  receive({source:parent,origin:location.origin,data:{kind:'n2a.mobile.result',channel:'channel',id,receipt}} as unknown as MessageEvent);
  await expect(request).resolves.toEqual(receipt);
  expect(useBridge.getState().state).toBe(state);
  expect(useBridge.getState().pending).toBe(false);
  expect(apply).toHaveBeenCalledTimes(1);
});

function bridgeFixture(){
  let receive!:(event:MessageEvent)=>void;
  const parent={postMessage:vi.fn()},apply=vi.fn();
  vi.stubGlobal('parent',parent);vi.stubGlobal('location',{origin:'http://localhost'});
  vi.stubGlobal('window',{addEventListener:(_name:string,listener:typeof receive)=>{receive=listener;},setTimeout,clearTimeout});
  initializeBridge(apply);
  const message=(data:Record<string,unknown>)=>receive({source:parent,origin:location.origin,data:{channel:'test',...data}} as unknown as MessageEvent);
  return {message,parent,apply};
}
it('shows a pending rejection immediately and restores controls after a failed decision',async()=>{
  const {message,parent}=bridgeFixture();
  const state={runId:'r',phase:'running',proposals:[{id:'p',status:'pending'}]} as PhoneState;
  message({kind:'n2a.mobile.state',state,decidable:true});
  const response=call('agent.proposals.decide',{id:'p',decision:'reject'});
  const rejected=expect(response).rejects.toThrow('Unavailable');
  expect(useBridge.getState()).toMatchObject({pending:true,deciding:{id:'p',decision:'reject'},state});
  expect(state.proposals[0].status).toBe('pending');
  const id=parent.postMessage.mock.calls.at(-1)![0].id;
  message({kind:'n2a.mobile.result',id,error:'Unavailable'});
  await rejected;
  expect(useBridge.getState().pending).toBe(false);
  expect(useBridge.getState().deciding).toBeUndefined();
  expect(useBridge.getState().state).toBe(state);
});
it('settles a decision even when its successful response has no fresh snapshot',async()=>{
  const {message,parent}=bridgeFixture();
  const state={runId:'r',phase:'running'} as PhoneState;
  message({kind:'n2a.mobile.state',state,decidable:true});
  const response=call('agent.proposals.decide',{id:'p',decision:'reject'});
  message({kind:'n2a.mobile.result',id:parent.postMessage.mock.calls.at(-1)![0].id});
  await expect(response).resolves.toBeUndefined();
  expect(useBridge.getState().state).toBe(state);
  expect(useBridge.getState().deciding).toBeUndefined();
  expect(parent.postMessage.mock.calls.filter(([m])=>m.kind==='n2a.mobile.call')).toHaveLength(1);
});
it('scopes presentation intent to a live run and clears it when the parent finishes the action',()=>{
  const {message}=bridgeFixture(),state={runId:'r',phase:'running'} as PhoneState;
  const intent={id:'click',runId:'r',eventId:'e',kind:'message'};
  message({kind:'n2a.mobile.state',state,intent});
  expect(useBridge.getState().intent).toEqual(intent);
  message({kind:'n2a.mobile.state',state});
  expect(useBridge.getState().intent).toBeUndefined();
  for(const next of [{...state,runId:'other'},{...state,readOnly:true},{...state,phase:'failed'}]){
    message({kind:'n2a.mobile.state',state:next,intent});
    expect(useBridge.getState().intent).toBeUndefined();
  }
});

it('acknowledges read state during a write without clearing its pending controls',async()=>{
  const {message,parent}=bridgeFixture();
  message({kind:'n2a.mobile.state',state:{runId:'r',phase:'running'},decidable:true,writable:false});
  useBridge.setState({pending:true,deciding:{id:'p',decision:'reject'}});
  const response=call('user.wechat.read',{wxid:'peer',throughMessageId:'m'});
  const id=parent.postMessage.mock.calls.at(-1)![0].id;
  message({kind:'n2a.mobile.result',id});
  await response;
  expect(useBridge.getState()).toMatchObject({pending:true,deciding:{id:'p',decision:'reject'},error:''});
});

it('never changes read state for an archived snapshot, even with write controls enabled',async()=>{
  useBridge.setState({state:{phase:'running',readOnly:true} as PhoneState,decidable:true,writable:true});
  await expect(call('user.wechat.read',{})).rejects.toThrow(s.phoneReadOnly);
  expect(useBridge.getState().error).toBe('');
});

it('refuses manual SMS from a replay even with generic write controls enabled',async()=>{
  useBridge.setState({state:{phase:'running',readOnly:true} as PhoneState,decidable:true,writable:true});
  await expect(call('user.sms.send',{phoneNumber:'+85291234567',content:'test'})).rejects.toThrow(s.phoneReadOnly);
});

it('allows priority hangup during refresh and another pending write, without clearing that write',async()=>{
  const {message,parent}=bridgeFixture();
  message({kind:'n2a.mobile.state',state:{runId:'r',phase:'running'},canHangup:true,decidable:false});
  useBridge.setState({pending:true,deciding:{id:'p',decision:'approve'}});
  const response=call('user.phone.hangup',{callId:'c'});
  expect(useBridge.getState().endingCallId).toBe('c');
  message({kind:'n2a.mobile.result',id:parent.postMessage.mock.calls.at(-1)![0].id});
  await response;
  expect(useBridge.getState()).toMatchObject({pending:true,deciding:{id:'p',decision:'approve'},endingCallId:'c'});
  message({kind:'n2a.mobile.state',canHangup:true,state:{runId:'r',phase:'running',telephony:{calls:[{id:'c',status:'ended'}]}}});
  expect(useBridge.getState().endingCallId).toBeUndefined();
});
it('restores hangup after a failed request and refuses archived hangup even with the priority capability',async()=>{
  const {message,parent}=bridgeFixture();
  message({kind:'n2a.mobile.state',state:{runId:'r',phase:'playground'},canHangup:true});
  const response=call('user.phone.hangup',{callId:'c'}),rejected=expect(response).rejects.toThrow('offline');
  message({kind:'n2a.mobile.result',id:parent.postMessage.mock.calls.at(-1)![0].id,error:'offline'});
  await rejected;
  expect(useBridge.getState().endingCallId).toBeUndefined();
  message({kind:'n2a.mobile.state',state:{runId:'r',phase:'playground',readOnly:true},canHangup:true,decidable:true,writable:true});
  await expect(call('user.phone.hangup',{callId:'c'})).rejects.toThrow(s.phoneReadOnly);
});

it('allows manual dialing after Agent readiness before the script starts',async()=>{
  const {message,parent}=bridgeFixture();
  message({kind:'n2a.mobile.state',state:{runId:'r',phase:'ready',agentReady:true},decidable:true});
  const response=call('user.phone.dial',{number:'88888888'});
  expect(parent.postMessage.mock.calls.at(-1)![0].method).toBe('user.phone.dial');
  message({kind:'n2a.mobile.result',id:parent.postMessage.mock.calls.at(-1)![0].id});
  await expect(response).resolves.toBeUndefined();
});
