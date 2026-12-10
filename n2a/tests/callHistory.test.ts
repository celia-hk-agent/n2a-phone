import {expect,it,vi} from 'vitest';
vi.mock('../os/TimeService',()=>({fromTimestamp:(t:number)=>t,formatDateTimeForLocale:(t:number)=>'time:'+t}));
import {phoneCallLogs} from '../phone/mobile/callHistory';
import type {PhoneState} from '../shared/types';

const state={phoneApps:{contacts:{callLogs:[{id:'npc',number:'88888888',timestamp:10000,dateText:'old',type:'outgoing'}]}}} as unknown as PhoneState;
const direct={id:'real',number:'+85291234567',status:'completed',createdAt:20};
it('combines persisted direct and NPC history, sorted with carrier seconds converted to milliseconds',()=>{
  const logs=phoneCallLogs(state,[direct,direct]);
  expect(logs).toMatchObject([
    {id:'direct-real',displayName:'+85291234567',dateText:'time:20000',type:'outgoing'},
    {id:'npc',displayName:'88888888',dateText:'time:10000'},
  ]);
  expect(state.phoneApps!.contacts.callLogs[0].dateText).toBe('old');
});
it('does not duplicate Agent carrier legs or mix local calls into an archived run',()=>{
  expect(phoneCallLogs(state,[{...direct,source:'agent'},{...direct,serviceCallId:'npc'}])).toHaveLength(1);
  expect(phoneCallLogs({...state,readOnly:true},[direct])).toHaveLength(1);
});
