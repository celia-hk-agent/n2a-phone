import versions from './registry.json';
export type UIVersion='original'|'xiaoyi-v3';
const available=new Set<string>(['original','xiaoyi-v3']);
export const uiVersions=versions.filter(v=>available.has(v.id)&&v.selectable!==false);
/** Historical Celia demonstrations remain on their archived branch, not this runtime. */
export function uiOptions(_current?:UIVersion){return uiVersions;}
export function resolveUI(value:unknown):UIVersion{return typeof value==='string'&&available.has(value)?value as UIVersion:'original';}
export function canSwitchUI(pending:boolean,dirty:boolean,uncertain:boolean,scripted=false){return !pending&&!dirty&&!uncertain&&!scripted;}
