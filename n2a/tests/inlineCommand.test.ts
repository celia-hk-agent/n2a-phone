import {afterEach,expect,it,vi} from 'vitest';
import {commandProgress,mayRecede} from '../phone/mobile/inlineCommandState';
import {createHoldToSpeak} from '../phone/mobile/holdToSpeak';
import type {PhoneState} from '../shared/types';
import type {OutgoingMessage} from '../phone/mobile/outgoingMessages';
const phone=()=>({runId:'r',inbox:[],turns:[],proposals:[]} as unknown as PhoneState);
const message:OutgoingMessage={key:'r:req',runId:'r',method:'user.message.submit',params:{requestId:'req'},content:'同一句',status:'sent',inputId:'input',turnId:'turn'};

afterEach(()=>vi.useRealTimers());
it('links exactly, ignoring same text and unrelated Agent activity',()=>{
  const state=phone();state.inbox=[{id:'other',eventId:'e',kind:'user_message',content:message.content}];state.turns=[{id:'other',inputId:'other',eventId:'e',status:'running'}];
  expect(commandProgress(state,message).kind).toBe('accepted');
  state.turns.push({id:'turn',inputId:'input',eventId:'e2',status:'queued'});
  expect(commandProgress(state,message).kind).toBe('queued');
  expect(commandProgress({...state,runId:'another'},message).kind).toBe('idle');
});
it('never auto-hides questions, failures or unresolved approvals',()=>{
  const state=phone();const turn:PhoneState['turns'][number]={id:'turn',inputId:'input',eventId:'e',status:'finished',outcome:'no_action',finalResponse:'Which meeting?'};state.turns=[turn];
  expect(mayRecede(commandProgress(state,message))).toBe(false);
  turn.outcome='failed';expect(commandProgress(state,message).kind).toBe('failed');
  turn.outcome='completed';expect(mayRecede(commandProgress(state,message))).toBe(false);
  turn.interactionResponse={kind:'answer',text:'No conflicts found'};expect(mayRecede(commandProgress(state,message))).toBe(true);
  state.proposals=[{id:'p',sourceInputId:'input',status:'pending'}] as PhoneState['proposals'];
  expect(commandProgress(state,message).kind).toBe('approval');expect(mayRecede(commandProgress(state,message))).toBe(false);
});
class Recognition{
  static last:Recognition;lang='';continuous=false;interimResults=false;onstart:(()=>void)|null=null;onresult:((e:any)=>void)|null=null;onerror:((e:{error:string})=>void)|null=null;onend:(()=>void)|null=null;
  start=vi.fn(()=>{Recognition.last=this;this.onstart?.();});stop=vi.fn();abort=vi.fn();
}
const setup=()=>{vi.useFakeTimers();const onText=vi.fn(),onError=vi.fn(),onPhase=vi.fn();return {onText,onError,onPhase,voice:createHoldToSpeak({factory:Recognition,lang:'zh-CN',onText,onError,onPhase})};};
it('does not record on a quick tap; sends final transcript once after release/end',()=>{
  const {voice,onText}=setup();voice.start();vi.advanceTimersByTime(200);expect(voice.release()).toBe(false);vi.advanceTimersByTime(500);expect(onText).not.toHaveBeenCalled();
  voice.start();vi.advanceTimersByTime(400);const r=Recognition.last;r.onresult?.({results:[Object.assign([{transcript:'妈妈先别回'}],{isFinal:true})]});
  expect(onText).not.toHaveBeenCalled();voice.release();expect(r.stop).toHaveBeenCalledOnce();r.onend?.();r.onend?.();expect(onText).toHaveBeenCalledExactlyOnceWith('妈妈先别回');
});
it('cancel, errors, empty results and late callbacks never send',()=>{
  const {voice,onText,onError}=setup();voice.start();vi.advanceTimersByTime(400);const r=Recognition.last;voice.cancel();r.onresult?.({results:[Object.assign([{transcript:'late'}],{isFinal:true})]});r.onend?.();expect(onText).not.toHaveBeenCalled();
  voice.start();vi.advanceTimersByTime(400);Recognition.last.onerror?.({error:'not-allowed'});expect(onError).toHaveBeenCalledWith('not-allowed');voice.release();expect(onText).not.toHaveBeenCalled();
  voice.start();vi.advanceTimersByTime(400);voice.release();Recognition.last.onend?.();expect(onError).toHaveBeenCalledWith('no-speech');expect(onText).not.toHaveBeenCalled();
});
it('bounds listening and transcription and aborts on disposal',()=>{
  const {voice,onText,onError}=setup();voice.start();vi.advanceTimersByTime(60400);expect(onError).toHaveBeenCalledWith('timeout');expect(onText).not.toHaveBeenCalled();
  voice.start();vi.advanceTimersByTime(400);voice.release();vi.advanceTimersByTime(8000);expect(onText).not.toHaveBeenCalled();
  voice.start();voice.dispose();vi.advanceTimersByTime(1000);expect(onText).not.toHaveBeenCalled();
});
it('replaces obsolete approval prose with actual proposal result links',()=>{
 const state=phone();state.turns=[{id:'turn',inputId:'input',eventId:'e',status:'finished',outcome:'completed',finalResponse:'Please allow this action',proposalIds:['p']}];
 state.proposals=[{id:'p',sourceInputId:'input',status:'executed'}] as PhoneState['proposals'];
 expect(commandProgress(state,message).kind).toBe('result');
 state.proposals[0].status='failed';expect(commandProgress(state,message).kind).toBe('failed');
});

it('accepts a gesture-owned threshold without adding a second recording delay',()=>{
  vi.useFakeTimers();const onText=vi.fn(),onError=vi.fn(),onPhase=vi.fn();
  const voice=createHoldToSpeak({factory:Recognition,lang:'zh-CN',holdDelay:0,onText,onError,onPhase});
  voice.start();vi.advanceTimersByTime(0);expect(Recognition.last.start).toHaveBeenCalledOnce();
  voice.release();Recognition.last.onresult?.({results:[Object.assign([{transcript:'会议推迟半小时'}],{isFinal:true})]});
  Recognition.last.onend?.();expect(onText).toHaveBeenCalledExactlyOnceWith('会议推迟半小时');
});
