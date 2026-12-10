import {expect,it,vi} from 'vitest';
import type {PhoneState} from '../shared/types';

const {store} = vi.hoisted(()=>({store:{getState:()=>({items:[]}),setState:vi.fn()}}));
vi.mock('../os/createAppStore',()=>({getStore:()=>store}));
vi.mock('../system/Contacts/state',()=>({useContactsStore:{setState:vi.fn()}}));
vi.mock('../os/TimeService',()=>({fromTimestamp:(t:number)=>t,formatDateTimeForLocale:()=> '10/28 18:02'}));
vi.mock('../os/providers/ContactsProvider',()=>({useContactsProviderStore:{setState:vi.fn()}}));
vi.mock('../os/providers/SmsProvider',()=>({useSmsProviderStore:{setState:vi.fn()}}));
vi.mock('../os/providers/MediaProvider',()=>({useMediaProviderStore:{setState:vi.fn()}}));
vi.mock('../os/OsStateStore',()=>({useOsStateStore:{}}));
vi.mock('../os/ContentResolver',()=>({default:{notifyChange:vi.fn()}}));

import {useContactsStore} from '../system/Contacts/state';
import {syncPhoneApps} from '../phone/mobile/phoneApps';

it('loads the initial task preview before an experiment has a run ID',()=>{
  const state={phoneApps:{browser:{items:['initial']}}} as unknown as PhoneState;
  syncPhoneApps(state,null);
  expect(store.setState).toHaveBeenCalledExactlyOnceWith({items:['initial']});
});

it('replaces unrelated phone history with service call facts and keeps newest first',()=>{
  const callLogs=[{id:'old',number:'1',timestamp:10,simSlot:1},{id:'new',number:'2',timestamp:20,simSlot:2}];
  const state={phoneApps:{contacts:{callLogs,people:[]}}} as unknown as PhoneState;
  syncPhoneApps(state,null);
  expect(useContactsStore.setState).toHaveBeenCalledWith({callLogs:[
    {...callLogs[1],displayName:'2',sim:2,dateText:'10/28 18:02'}, {...callLogs[0],displayName:'1',sim:1,dateText:'10/28 18:02'},
  ]});
  expect(callLogs[0].id).toBe('old');
});

it('preserves direct call history when a later Service snapshot updates contacts',()=>{
  const direct={id:'manual',number:'+85291234567',status:'completed',createdAt:20};
  const old={runId:'r',phoneApps:{contacts:{callLogs:[],people:[]}}} as unknown as PhoneState;
  const state={...old,phoneApps:{contacts:{callLogs:[{id:'npc',number:'88888888',timestamp:10}],people:[]}}} as unknown as PhoneState;
  syncPhoneApps(state,old,[direct]);
  expect(useContactsStore.setState).toHaveBeenLastCalledWith({callLogs:[
    expect.objectContaining({id:'direct-manual',number:direct.number}),expect.objectContaining({id:'npc'}),
  ]});
});
