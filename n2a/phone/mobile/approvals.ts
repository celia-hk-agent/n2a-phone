import {useBridge} from './bridge';
const empty={proposals:[]};
export const AgentApprovalService={
  getState:()=>useBridge.getState().state??empty,
  subscribe:(fn:()=>void)=>useBridge.subscribe(fn),
};
