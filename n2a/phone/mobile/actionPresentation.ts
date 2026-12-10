import type {Action,PhoneState,Proposal} from '../../shared/types';
import {strings as s,actionAppNames,actionVerbs,actionFieldLabels} from '../../shared/res/phoneStrings';

type ActionPreview={label:string;subject?:string;body:string};

export function proposalActions(p:Proposal,optionId?:string):Action[]{
  return p.options?.find(o=>o.id===(optionId??p.selectedOptionId))?.actions??p.actions;
}


function readableFields(value:unknown,path=''):string{
  if(Array.isArray(value))return value.map((item,i)=>readableFields(item,path+' '+(i+1))).join('\n');
  if(value&&typeof value==='object')return Object.entries(value).map(([key,item])=>readableFields(item,[path,(actionFieldLabels as Record<string,string>)[key]??key].filter(Boolean).join(' · '))).join('\n');
  return path+'：'+(value===null?s.actionUnset:typeof value==='boolean'?(value?s.actionYes:s.actionNo):String(value??''));
}
function genericAction(action:Action):ActionPreview{
  const parts=action.method.split('.');
  const app=(actionAppNames as Record<string,string>)[parts[0]]??s.phoneAction;
  const verb=(actionVerbs as Record<string,string>)[parts.at(-1)??'']??'';
  return {label:[app,verb].filter(Boolean).join(' · '),body:readableFields(action.params)};
}

/** Human-readable, exact message bodies. Never stringify executable parameters. */
export function presentAction(action:Action,state:{contacts:{wxid:string;name:string}[];emails:{id:string;fromName:string;subject:string}[];moments:{id:string;content:string}[]}):ActionPreview{
  const p=action.params;
  switch(action.method){
    case 'wechat.messages.send':return {label:s.replyTo.replace('{name}',state.contacts.find(c=>c.wxid===p.wxid)?.name??s.wechat),body:String(p.content??'')};
    case 'email.messages.reply':{
      const email=state.emails.find(m=>m.id===p.id);
      return {label:s.emailReplyTo.replace('{name}',email?.fromName??s.email),subject:email?.subject,body:String(p.body??'')};
    }
    case 'wechat.moments.post':return {label:s.postMoment,body:String(p.content??'')};
    case 'wechat.moments.comment':return {label:s.commentMoment,body:String(p.content??'')};
    case 'wechat.moments.like':return {label:p.liked?s.likeMoment:s.unlikeMoment,body:state.moments.find(m=>m.id===p.momentId)?.content??s.moments};
    default:return genericAction(action);
  }
}

export function proposalSource(p:Proposal,state:PhoneState){
  const note=state.notifications.find(n=>n.id===p.sourceNotificationId);
  return note?.appId!=='assistant'&&note?.title?note.title:s.assistant;
}

export function actionFailure(error?:string){
  if(/already has a reply/i.test(error??''))return s.emailAlreadyReplied;
  if(/not found|unknown|does not exist|unavailable/i.test(error??''))return s.actionTargetChanged;
  return error&&/\p{Script=Han}/u.test(error)?error:s.executionAttention;
}
