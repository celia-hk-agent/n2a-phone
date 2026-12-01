import {create} from 'zustand';
import type {UIVersion} from './registry';
export const useUI=create<{version:UIVersion}>(()=>({version:'original'}));
// Shared by notification and overview. Local drafts never mutate PhoneState.
export const useUIDrafts=create<{drafts:Record<string,Record<number,string>>}>(()=>({drafts:{}}));
export const draftKey=(id:string,version:number)=>`${id}:${version}`;
export function setUIDraft(key:string,index:number,value:string){useUIDrafts.setState(s=>({drafts:{...s.drafts,[key]:{...s.drafts[key],[index]:value}}}));}
export function clearUIDraft(key:string){useUIDrafts.setState(s=>{const drafts={...s.drafts};delete drafts[key];return {drafts};});}

export const useOverviewPreferences=create<{compact:boolean;hidden:boolean;modules:{communication:boolean;travel:boolean;activity:boolean}}>(()=>({compact:false,hidden:false,modules:{communication:true,travel:true,activity:true}}));

export const useUISelection=create<{selections:Record<string,string>}>(()=>({selections:{}}));
export function selectUIOption(key:string,id:string){useUISelection.setState(s=>({selections:{...s.selections,[key]:id}}));}
