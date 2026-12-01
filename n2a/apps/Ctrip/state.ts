import {createAppStore} from '../../os/createAppStore';
import {CTRIP_CONFIG} from './data';
export const useCtripStore = createAppStore('ctrip', CTRIP_CONFIG);
