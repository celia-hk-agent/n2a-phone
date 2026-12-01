import type {Action,PhoneState} from '../../../shared/types';
import {presentAction} from '../../mobile/actionPresentation';

type Resources={waiverAction:string;waiverEffect:string;orderLabel:string};

/** A public action preview, not an inferred outcome or a permission decision. */
export function presentCeliaAction(action:Action,state:PhoneState,c:Resources){
 if(action.method==='ctrip.waivers.request'){
  const id=String(action.params.hotelOrderId??'');
  const order=state.phoneApps?.ctrip?.orders?.find((o:{id:string})=>o.id===id);
  return {label:c.waiverAction,subject:order?.hotelName??`${c.orderLabel} ${id}`,body:c.waiverEffect};
 }
 return presentAction(action,state);
}
