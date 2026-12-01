import type {Briefing,PhoneState,Proposal} from '../../../shared/types';
import {presentationFacts} from '../freshness';

/** Only exact source references connect a notification and an Agent judgment. */
export function briefingMatchesNotification(brief:Briefing,note:PhoneState['notifications'][number]) {
  return brief.sources.some(source=>source.kind==='notification'&&source.id===note.id
    ||source.kind==='email'&&note.appId==='email'&&source.id===note.sourceMessageId
    ||source.kind==='observation'&&source.id===note.observationId);
}
export function notificationInsights(state:PhoneState,id:string,history=false) {
  const note=state.notifications.find(n=>n.id===id);
  if(!note)return [];
  const facts=presentationFacts(state).briefings;
  return (history?facts.all:facts.current).filter(b=>briefingMatchesNotification(b,note))
    .sort((a,b)=>Number(a.stale)-Number(b.stale)||b.updatedAt-a.updatedAt||a.key.localeCompare(b.key));
}
export function briefingRoute(key:string) {return 'briefing:'+encodeURIComponent(key);}
export function briefingApp(state:PhoneState,brief:Briefing) {
  for(const source of brief.sources){
    if(source.kind==='notification'){const note=state.notifications.find(n=>n.id===source.id);if(note)return note.appId;}
    if(source.kind==='email')return 'email';
    if(source.kind==='observation'){const observation=state.observations?.find(o=>o.id===source.id);if(observation)return observation.appId;}
    if(source.kind==='calendar')return 'calendar';
  }
  return 'assistant';
}
/** One row per current subject; exact proposal/primary-source overlap shares a row. */
export function nowInsights(state:PhoneState,pending:Proposal[]) {
  return presentationFacts(state).briefings.current.filter(b=>!pending.some(p=>{
    if(b.sources.some(s=>s.kind==='proposal'&&s.id===p.id))return true;
    const first=b.sources[0],note=state.notifications.find(n=>n.id===p.sourceNotificationId);
    return !!first&&!!note&&briefingMatchesNotification({...b,sources:[first]},note);
  })).sort((a,b)=>b.updatedAt-a.updatedAt||a.key.localeCompare(b.key));
}
