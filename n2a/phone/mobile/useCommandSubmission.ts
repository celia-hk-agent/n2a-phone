import {useRef} from 'react';
import {call} from './bridge';

export type CommandContext={source:'assistant'|'board'|'notification';proposalId?:string;expectedVersion?:number;optionId?:string};
/** Keep an idempotency key across uncertain sends; a fresh draft starts a new request. */
export function useCommandSubmission(){
  const attempt=useRef<{key:string;requestId:string;context:CommandContext}|undefined>(undefined);
  return async(content:string,context:CommandContext)=>{
    const key=JSON.stringify([content.trim(),context.source,context.proposalId,context.optionId]);
    if(attempt.current?.key!==key)attempt.current={key,requestId:crypto.randomUUID(),context};
    const request=attempt.current!;
    try{
      await call('user.message.submit',{requestId:request.requestId,content:content.trim(),context:request.context});
      attempt.current=undefined;
    }catch(error){
      if(String(error).includes('Suggestion has changed'))attempt.current=undefined;
      throw error;
    }
  };
}
