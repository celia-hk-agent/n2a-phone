import type {PhoneState} from '../../shared/types';

/** Distinguish a live Service call from the browser microphone's preview dial. */
export function dialRoute(state:PhoneState|null,decidable:boolean,localVoice:boolean,number:string):'service'|'direct'|'none'{
  if(!state||state.readOnly)return 'none';
  const digits=number.replace(/\D/g,'').replace(/^852(?=\d{8}$)/,'');
  const npc=/^(\d)\1{7}$/.test(digits);
  const live=decidable&&!!state.runId&&['ready','running','playground'].includes(state.phase);
  if(live)return localVoice&&!npc?'direct':'none';
  if(state.runId||state.phase!=='ready'||!localVoice||npc)return 'none';
  return 'direct';
}
