import {expect,it} from 'vitest';
import {readThrough,unreadCount} from '../apps/Wechat/utils/unread';
import type {Message} from '../apps/Wechat/types';

const message=(id:string,extra:Partial<Message>={}):Message=>({id,type:'text',senderId:'peer',content:id,timestamp:1,...extra});

it('counts incoming unread messages, excluding history, own sends and timeline entries',()=>{
  const messages=[message('history'),message('read',{read:true}),message('new',{read:false}),
    message('own',{read:false,senderId:'owner'}),message('time',{read:false,type:'time'}),
    message('system',{read:false,type:'system'}),message('image',{read:false,type:'image'})];
  expect(unreadCount(messages,'owner')).toBe(2);
});

it('clears only the viewed boundary even when messages share the same scenario timestamp',()=>{
  const messages=[message('first',{read:false}),message('newer',{read:false})];
  const read=readThrough(messages,'owner','first');
  expect(unreadCount(read,'owner')).toBe(1);
  expect(messages[0].read).toBe(false);
  expect(readThrough(read,'owner','first')).toEqual(read);
  expect(readThrough(read,'owner','unknown')).toBe(read);
  expect(unreadCount(readThrough(read,'owner','newer'),'owner')).toBe(0);
});
