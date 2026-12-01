import type {PhoneState} from '../../shared/types';

/** Follow new incoming events once, leaving replies and manual browsing alone. */
export function nextNotificationFocus(previous:PhoneState|null,next:PhoneState,foreground:{boardOpen?:boolean;assistantEditing?:boolean;voiceActive?:boolean;followFromOverview?:boolean}={}):string|undefined {
  if(!previous||previous.runId!==next.runId||previous.readOnly||next.readOnly)return;
  const stepped=!next.auto&&next.index>previous.index;
  if(!stepped&&!next.auto&&!(previous.auto&&['completed','playground'].includes(next.phase)))return;
  // An explicit step follows its new event even from the board or a saved draft.
  // Xiaoyi previews follow from the overview too; continuous updates preserve editing.
  if(!stepped&&(foreground.assistantEditing||foreground.voiceActive||foreground.boardOpen&&!foreground.followFromOverview))return;
  if(!['running','completed','playground'].includes(next.phase))return;
  if(next.userMessageInteractions?.some(i=>i.status==='pending'))return;
  const userInputs=new Set(next.inbox.filter(i=>i.kind==='user_message').map(i=>i.id));
  if(next.turns.some(t=>userInputs.has(t.inputId)&&['queued','running'].includes(t.status)))return;
  const known=new Set(previous.notifications.map(n=>n.id));
  const incoming=next.notifications.filter(n=>n.kind==='incoming'&&n.eventId&&!n.dismissed&&!known.has(n.id));
  const newest=incoming.at(-1);
  if(!newest)return;
  // Multiple events may arrive between polls. A later user.message owns the
  // foreground, even if its input and reply have already completed in that poll.
  const eventOrder=new Map(next.receipts.map((r,index)=>[r.eventId,index]));
  const notificationIndex=eventOrder.get(newest.eventId!)??-1;
  if(next.inbox.some(i=>i.kind==='user_message'&&(eventOrder.get(i.eventId)??-1)>notificationIndex))return;
  return newest.id;
}
