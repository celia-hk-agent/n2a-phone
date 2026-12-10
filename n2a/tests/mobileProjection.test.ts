import {describe, expect, it} from 'vitest';
import {avatar,project} from '../phone/mobile/projection';
import type {PhoneState} from '../shared/types';

describe('N2A state rendered by original MobileGym pages',()=>{
  it('preserves server identities, ownership, timestamps and likes without mutating the snapshot',()=>{
    const state={user:{wxid:'owner',name:'小明'},contacts:[{wxid:'peer',name:'张伟'}],chats:[{id:'peer',messages:[{id:'m1',senderId:'peer',content:'邀请',timestamp:100},{id:'m2',senderId:'owner',content:'收到',timestamp:101}]}],moments:[{id:'p1',wxid:'peer',content:'动态',timestamp:90,likedBy:['owner'],comments:[{id:'c1',wxid:'owner',content:'赞',timestamp:91}]}]} as PhoneState;
    const before=JSON.stringify(state), view=project(state);
    expect(view.chats[0].user.wxid).toBe('peer');
    expect(view.chats[0].messages.map(m=>[m.id,m.senderId,m.timestamp])).toEqual([['m1','peer',100],['m2','owner',101]]);
    expect(view.moments[0].likedBy).toEqual(['owner']);
    expect(view.moments[0].comments?.[0].userName).toBe('小明');
    expect(view.user.avatar).toBe('/@app-assets/Wechat/avatars/avatar_64.jpg');
    expect(view.chats[0].user.avatar).toBe('/@app-assets/Wechat/avatars/avatar_10.jpg');
    expect(view.moments[0].userAvatar).toBe(view.chats[0].user.avatar);
    expect(JSON.stringify(state)).toBe(before);
  });
  it('respects explicit avatars and assigns a stable bundled photo to unknown identities',()=>{
    expect(avatar({wxid:'peer',name:'张伟',avatar:'avatars/avatar_20.jpg'})).toBe('/@app-assets/Wechat/avatars/avatar_20.jpg');
    expect(avatar({wxid:'peer',name:'张伟',avatar:'https://example.com/me.jpg'})).toBe('https://example.com/me.jpg');
    expect(avatar({wxid:'peer',name:'张伟',avatar:'/cdn/me.jpg'})).toBe('/cdn/me.jpg');
    expect(avatar({wxid:'unknown',name:'新人'})).toMatch(/\/avatars\/avatar_\d+\.jpg$/);
    expect(avatar({wxid:'unknown',name:'新人'})).toBe(avatar({wxid:'unknown',name:'改名后'}));
  });
  it('uses different photos across owner and scenario contacts, consistently in chats and moments',()=>{
    const state={runId:'avatars',user:{wxid:'wxid_owner',name:'林予安'},contacts:[{wxid:'wxid_0',name:'陈可'},{wxid:'wxid_1',name:'妈妈'}],chats:[{id:'wxid_0',messages:[]},{id:'wxid_1',messages:[]}],moments:[{id:'m',wxid:'wxid_1',content:'周末',timestamp:0,likedBy:[],comments:[]}]} as unknown as PhoneState;
    const before=JSON.stringify(state),a=project(state),photos=[a.user.avatar,...a.contacts.map(p=>p.avatar)];
    expect(new Set(photos).size).toBe(3);
    expect(a.chats[0].user.avatar).toBe(a.contacts[0].avatar);
    expect(a.moments[0].userAvatar).toBe(a.contacts[1].avatar);
    state.contacts.reverse();const b=project(state);
    for(const person of a.contacts)expect(b.contacts.find(p=>p.wxid===person.wxid)?.avatar).toBe(person.avatar);
    state.contacts.reverse();expect(JSON.stringify(state)).toBe(before);
  });
});
