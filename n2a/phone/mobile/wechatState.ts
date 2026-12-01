// Build-time adapter for the original pages. No original store, persistence or AI auto-reply is loaded.
import {create} from 'zustand';
import type {User, ContactItem, ChatSession, Moment, MomentDraft, TextMomentDraft} from '../../apps/Wechat/types';
import type {RightAction} from '../../apps/Wechat/state';
import {call, reportUnsupported} from './bridge';
import {avatar} from './projection';
type ViewState = {
  user: User; contacts: ContactItem[]; chats: ChatSession[]; moments: Moment[];
  momentDraft: MomentDraft; textMomentDraft: TextMomentDraft; _temp: {rightAction: RightAction | null};
  sendMessage: (wxid: string, content: string) => Promise<void>; sendPat: () => void;
  setMomentLiked: (momentId: string, liked: boolean) => Promise<void>;
  postMoment: (content: string, images?: string[], location?: string) => Promise<void>;
  setRightAction: (action: RightAction | null) => void;
  updateTextMomentDraft: (draft: Partial<TextMomentDraft>) => void; clearTextMomentDraft: () => void;
};
export const useWechatStore = create<ViewState>((set) => ({
  user: {wxid:'',name:'',avatar:avatar({wxid:'',name:''}),region:'',gender:'',phone:'',signature:'',addresses:[],invoices:[],beans:0},
  contacts: [], chats: [], moments: [], momentDraft: {content:'',location:null,selectedImages:[]}, textMomentDraft:{content:'',location:null}, _temp:{rightAction:null},
  sendMessage: async (wxid,content) => {await call('wechat.messages.send',{wxid,content});},
  sendPat: reportUnsupported,
  // Original like button is fire-and-forget; the bridge reports failures and never edits locally.
  setMomentLiked: async (momentId,liked) => {try {await call('wechat.moments.like',{momentId,liked});} catch { /* shown in bridge banner */ }},
  postMoment: async (content) => {await call('wechat.moments.post',{content});},
  setRightAction: action => set({_temp:{rightAction:action}}),
  updateTextMomentDraft: draft => set(state=>({textMomentDraft:{...state.textMomentDraft,...draft}})),
  clearTextMomentDraft: () => set({textMomentDraft:{content:'',location:null}}),
}));
export const selectMomentDraft = (state: ViewState) => state.momentDraft;
