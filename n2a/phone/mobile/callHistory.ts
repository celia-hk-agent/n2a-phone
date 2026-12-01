import * as TimeService from '../../os/TimeService';
import type {CallLogEntry} from '../../system/Contacts/phoneTypes';
import type {PhoneState} from '../../shared/types';
import type {RealCall} from '../../shared/voiceApi';

/** Service history belongs to the selected run; direct calls belong to this browser's phone. */
export function phoneCallLogs(state:PhoneState, direct:RealCall[]=[]):CallLogEntry[]{
  const logs=new Map<string,CallLogEntry & {timestamp?:number}>();
  for(const log of state.phoneApps?.contacts?.callLogs??[]){
    logs.set(log.id,{...log,displayName:log.displayName||log.number,sim:log.simSlot??log.sim});
  }
  if(!state.readOnly){
    for(const call of direct){
      // Agent carrier calls already have a run-owned Service log.
      if(call.source==='agent'||call.serviceCallId||!call.createdAt)continue;
      const id='direct-'+call.id;
      logs.set(id,{id,number:call.number,displayName:call.number,type:'outgoing',dateText:'',timestamp:call.createdAt*1000});
    }
  }
  return [...logs.values()].sort((a,b)=>(b.timestamp??0)-(a.timestamp??0)).map(log=>({
    ...log,dateText:typeof log.timestamp==='number'?TimeService.formatDateTimeForLocale(TimeService.fromTimestamp(log.timestamp),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):log.dateText,
  }));
}
