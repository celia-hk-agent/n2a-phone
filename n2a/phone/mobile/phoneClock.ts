import * as TimeService from '../../os/TimeService';
import type {PhoneState} from '../../shared/types';

function flowing(state:PhoneState|undefined|null){
  return !!state&&state.clock?.mode==='realtime'&&!state.readOnly&&!state.rollbackFrozen
    &&['ready','running','playground'].includes(state.phase);
}

/** The service owns time. Interpolate between observations, never advance events. */
export function syncPhoneClock(state:PhoneState,old?:PhoneState|null){
  if(!old||old.runId!==state.runId||old.time!==state.time||flowing(old)!==flowing(state)){
    TimeService.setSpeed(1);
    TimeService.useSimulatedTime(state.time,flowing(state));
  }
}
