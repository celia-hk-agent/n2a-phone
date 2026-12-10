import {afterEach,expect,it,vi} from 'vitest';
import {conversationMessages,deliverMessage,useOutgoingMessages} from '../phone/mobile/outgoingMessages';
import type {PhoneState,UserMessageReceipt} from '../shared/types';

const phone=():PhoneState=>({runId:'run-1',inbox:[],turns:[],userMessageInteractions:[]} as unknown as PhoneState);
const params={requestId:'request-1',content:'查看邮件'};
const receipt={inputId:'input-1',turnId:'turn-1'};
const messages=(state=phone())=>conversationMessages(state,useOutgoingMessages.getState().messages);
afterEach(()=>useOutgoingMessages.setState({messages:[]}));

it('shows a pending bubble before the network resolves and acknowledges without a snapshot',async()=>{
  let finish!:(receipt:UserMessageReceipt)=>void;
  const transmit=vi.fn(()=>new Promise<UserMessageReceipt>(resolve=>{finish=resolve;}));
  const request=deliverMessage('run-1','user.message.submit',params,transmit);
  expect(messages()).toMatchObject([{content:params.content,outgoing:{status:'sending'}}]);
  expect(phone().inbox).toEqual([]);
  await deliverMessage('run-1','user.message.submit',params,transmit);
  expect(transmit).toHaveBeenCalledTimes(1);
  finish(receipt);await request;
  expect(messages()).toMatchObject([{outgoing:{status:'sent',inputId:'input-1'}}]);
});

it('reconciles a snapshot arriving before the receipt and survives an older poll',async()=>{
  let finish!:(receipt:UserMessageReceipt)=>void;
  const request=deliverMessage('run-1','user.message.submit',params,()=>new Promise(resolve=>{finish=resolve;}));
  const state=phone();
  state.inbox=[{id:'input-1',eventId:'manual-1',kind:'user_message',content:params.content,data:{requestId:params.requestId}}];
  const key=messages()[0].id;
  expect(messages(state)).toEqual([{id:key,role:'user',content:params.content}]);
  finish(receipt);await request;
  expect(messages(state)).toHaveLength(1);
  expect(messages()[0]).toMatchObject({id:key,outgoing:{status:'sent'}});
  state.turns=[{id:'turn-1',inputId:'input-1',eventId:'manual-1',status:'finished',finalResponse:'邮件摘要'}];
  expect(messages(state).map(m=>m.role)).toEqual(['user','assistant']);
});

it('matches scripted sends by interaction/event identity, never by repeated text',async()=>{
  await deliverMessage('run-1','user.message.send',{id:'interaction-4',content:params.content},async()=>receipt);
  const state=phone();
  state.userMessageInteractions=[{id:'interaction-4',eventId:'event-4',content:params.content,status:'sent',timestamp:1,createdAt:1}];
  state.inbox=[{id:'old',eventId:'event-1',kind:'user_message',content:params.content},
    {id:'input-1',eventId:'event-4',kind:'user_message',content:params.content}];
  expect(messages(state)).toHaveLength(2);
  expect(messages(state).every(m=>!m.outgoing)).toBe(true);
  expect(messages({...state,runId:'another',inbox:[]})).toEqual([]);
});

it('keeps unconfirmed input retryable with the same id after a lost receipt',async()=>{
  const transmit=vi.fn().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(receipt);
  await expect(deliverMessage('run-1','user.message.submit',params,transmit)).rejects.toThrow('timeout');
  expect(messages()).toMatchObject([{outgoing:{status:'unconfirmed'}}]);
  const failed=useOutgoingMessages.getState().messages[0];
  await deliverMessage(failed.runId,failed.method,failed.params,transmit);
  expect(transmit.mock.calls[0]).toEqual(transmit.mock.calls[1]);
  expect(messages()).toHaveLength(1);
  expect(messages()[0].outgoing?.status).toBe('sent');
});

it('does not claim delivery for an invalid receipt or deduplicate distinct equal messages',async()=>{
  await expect(deliverMessage('run-1','user.message.submit',params,async()=>undefined)).rejects.toThrow();
  await deliverMessage('run-1','user.message.submit',{...params,requestId:'request-2'},async()=>({...receipt,inputId:'input-2'}));
  expect(messages().map(m=>m.outgoing?.status)).toEqual(['unconfirmed','sent']);
});
