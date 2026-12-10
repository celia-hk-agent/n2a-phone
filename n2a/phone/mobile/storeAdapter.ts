import * as original from '../../os/createAppStore';
import {call, reportUnsupported, useBridge} from './bridge';
import {strings as s} from '../../shared/res/phoneStrings';
import {projectAppState} from './appProjection';
import {readThrough} from '../../apps/Wechat/utils/unread';
export * from '../../os/createAppStore';

export const createAppStore: typeof original.createAppStore = (appId, initial, options) => {
  const data=useBridge.getState().state?.phoneApps?.[appId];
  return original.createAppStore(appId,data?{...initial,...projectAppState(appId,data,initial)}:initial,options);
};

// Keep full original state shapes, selectors and registration. Replace business actions
// before an App can mount, so no original AI reply or local-only send can execute.
export const createAppStoreWithActions: typeof original.createAppStoreWithActions = (appId, initial, creator, options) =>
  original.createAppStoreWithActions(appId, {...initial,...(useBridge.getState().state?.phoneApps?.[appId]?projectAppState(appId,useBridge.getState().state!.phoneApps![appId],initial):{})}, (set,get)=>{
    const actions = creator(set,get);
    const ui = new Set(appId==='wechat'?['setRightAction','updateMomentDraft','clearMomentDraft','updateTextMomentDraft','clearTextMomentDraft']:appId==='calendar'?['setSelectedDate']:appId==='notes'?['setSelectedFolderId']:appId==='feishu'?['markRead']:[]);
    const routed: Record<string,(...args:any[])=>unknown> = appId==='wechat'?{
      sendMessage:(wxid,content)=>call('wechat.messages.send',{wxid,content}),
      markChatRead:async(wxid,throughMessageId)=>{
        const runId=useBridge.getState().state?.runId;
        await call('user.wechat.read',{wxid,throughMessageId});
        if(useBridge.getState().state?.runId!==runId)return;
        // Apply the acknowledged boundary immediately; normal polling persists it.
        const current=get();
        set({chats:current.chats.map((chat:any)=>chat.id===wxid?{...chat,messages:readThrough(chat.messages,current.user.wxid,throughMessageId)}:chat)} as any);
      },
      setMomentLiked:(momentId,liked)=>{void call('wechat.moments.like',{momentId,liked}).catch(()=>{});},
      commentMoment:(momentId,content)=>{void call('wechat.moments.comment',{momentId,content}).catch(()=>{});},
      postMoment:(content,images,location)=>{
        if(images?.length||location){reportUnsupported();return Promise.reject(new Error(s.phoneUnsupported));}
        return call('wechat.moments.post',{content});
      },
    }:appId==='email'?{
      markRead:(id)=>{if(useBridge.getState().writable&&!get().messages.find((m:{id:string;read:boolean})=>m.id===id)?.read)void call('email.messages.get',{id}).catch(()=>{});},
      reply:(id,body)=>call('email.messages.reply',{id,body}),
    }:appId==='feishu'?{
      sendMessage:(chatId,content)=>call('feishu.messages.send',{chatId,content}),
    }:{};
    return Object.fromEntries(Object.entries(actions).map(([name,action])=>[name,routed[name]??(ui.has(name)||/^(get|is|has|select|compute)[A-Z]/.test(name)?action:reportUnsupported)])) as typeof actions;
  },options);
