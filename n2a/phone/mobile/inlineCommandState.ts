import {create} from 'zustand';
import type {PhoneState} from '../../shared/types';
import {matchesInput, type OutgoingMessage} from './outgoingMessages';

export type InteractionContext={version:1;surface:'lock_screen'|'notification_center'|'overview';modality:'text'|'voice_transcription';visibleNotificationIds:string[];focusNotificationId?:string|null;replyToTurnId?:string};
export type InlineSession={draft:string;expanded:boolean;activeKey?:string;focusId?:string;feedbackCollapsed?:boolean;feedbackHidden?:boolean;notice:string};
const empty:InlineSession={draft:'',expanded:false,notice:''};
export const useInlineCommands=create<{sessions:Record<string,InlineSession>}>(()=>({sessions:{}}));
export const inlineSession=(runId:string)=>useInlineCommands.getState().sessions[runId]??empty;
export const patchInline=(runId:string,patch:Partial<InlineSession>)=>useInlineCommands.setState(s=>({sessions:{...s.sessions,[runId]:{...empty,...s.sessions[runId],...patch}}}));
export const hasInlineDraft=()=>Object.values(useInlineCommands.getState().sessions).some(s=>!!s.draft.trim());

/** Only exact input/turn identities may drive this command's feedback. */
export function commandProgress(state:PhoneState,message?:OutgoingMessage){
  if(!message||message.runId!==state.runId)return {kind:'idle' as const,proposals:[]};
  const entry=state.inbox.find(i=>matchesInput(state,message,i));
  const turn=state.turns.find(t=>t.id===message.turnId||!!entry&&t.inputId===entry.id);
  const related=state.proposals.filter(p=>!!(entry?.id??message.inputId)&&p.sourceInputId===(entry?.id??message.inputId)||turn?.proposalIds?.includes(p.id));
  const proposals=related.filter(p=>p.status==='pending');
  if(!turn)return {kind:entry||message.status==='sent'?'accepted' as const:message.status,proposals};
  if(['failed','timeout','cancelled','interrupted'].includes(turn.status)||turn.outcome==='failed'||['failed','timeout','interrupted','cancelled'].includes(turn.runtime?.status??''))return {kind:'failed' as const,turn,proposals};
  if(turn.status==='queued')return {kind:'queued' as const,turn,proposals};
  if(turn.status==='running')return {kind:'running' as const,turn,proposals};
  if(related.some(p=>p.status==='failed'))return {kind:'failed' as const,turn,proposals,related};
  if(proposals.length)return {kind:'approval' as const,turn,proposals};
  if(related.length&&related.every(p=>['executed','rejected','cancelled'].includes(p.status)))return {kind:'result' as const,turn,proposals,related};
  return {kind:'reply' as const,turn,proposals};
}

/** Auto-hide only explicitly answered turns without unresolved work; unknown/no_action may be a question. */
export function mayRecede(progress:ReturnType<typeof commandProgress>){
  return progress.kind==='reply'&&progress.turn?.status==='finished'&&progress.turn.interactionResponse?.kind==='answer'&&!progress.proposals.length;
}
