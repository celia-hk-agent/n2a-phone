import {expect,it} from 'vitest';
import {dialRoute} from '../phone/mobile/dialRouting';
import type {PhoneState} from '../shared/types';
const state=(phase:string,extra:Record<string,unknown>={})=>({phase,...extra}) as PhoneState;
it('routes NPC to Service and a real manual call to microphone transport',()=>{
  expect(dialRoute(state('running',{runId:'r'}),true,true,'88888888')).toBe('none');
  expect(dialRoute(state('playground',{runId:'r'}),true,true,'91234567')).toBe('direct');
});
it('routes ready manual calls without advancing the script',()=>{
  expect(dialRoute(state('ready',{runId:'r',agentReady:true}),true,true,'91234567')).toBe('direct');
  expect(dialRoute(state('ready',{runId:'r',agentReady:false}),true,true,'91234567')).toBe('direct');
  expect(dialRoute(state('ready',{runId:'r',agentReady:true}),true,true,'88888888')).toBe('none');
});
it('permits ordinary direct preview calls only on the local phone capability',()=>{
  expect(dialRoute(state('ready'),false,true,'+852 9123 4567')).toBe('direct');
  expect(dialRoute(state('ready'),false,false,'91234567')).toBe('none');
  expect(dialRoute(state('ready'),false,true,'88888888')).toBe('none');
  expect(dialRoute(state('ready'),false,true,'+85288888888')).toBe('none');
});
it('never turns a stale or archived experiment into an unintended browser call',()=>{
  for(const phase of ['ready','running','playground','completed']){
    expect(dialRoute(state(phase,{runId:'r'}),false,true,'91234567')).toBe('none');
    expect(dialRoute(state(phase,{runId:'r',readOnly:true}),true,true,'91234567')).toBe('none');
  }
});
