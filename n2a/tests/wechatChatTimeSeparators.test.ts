import {describe,expect,it} from 'vitest';
import * as TimeService from '../os/TimeService';
import {strings} from '../apps/Wechat/res/strings';
import {stringsEn} from '../apps/Wechat/res/strings.en';
import {formatChatTime,withTimeSeparators} from '../apps/Wechat/utils/chatTimeSeparators';
import type {Message} from '../apps/Wechat/types';

// Local wall-clock parts keep the test independent of the machine's time zone.
const local=(month:number,day:number,hour:number,minute:number,year=2026)=>TimeService.fromLocalParts(year,month-1,day,hour,minute).getTime();
const text=(id:string,timestamp:number,type:Message['type']='text'):Message=>({id,type,content:id,senderId:'wxid_wang',timestamp});

describe('WeChat chat time separators',()=>{
  it('adds a row before the first message and after gaps over five minutes',()=>{
    const rows=withTimeSeparators([text('a',local(10,19,9,0)),text('b',local(10,19,9,5)),text('c',local(10,19,9,10,)+1),text('d',local(10,19,13,0))]);
    expect(rows.map(r=>r.kind==='time'?'T':r.msg.id)).toEqual(['T','a','b','T','c','T','d']);
    expect(rows[0]).toEqual({kind:'time',id:'time-row-a',timestamp:local(10,19,9,0)});
  });
  it('keeps stored time rows and does not duplicate them',()=>{
    const stored=[text('a',local(10,17,18,20)),text('time-1',local(10,19,9,0)-1,'time'),text('b',local(10,19,9,0))];
    expect(withTimeSeparators(stored).map(r=>r.kind==='time'?'T':r.msg.id)).toEqual(['T','a','time-1','b']);
    expect(withTimeSeparators([])).toEqual([]);
  });
  it('formats like WeChat relative to simulated now',()=>{
    const now=local(10,19,18,30);
    expect(formatChatTime(local(10,19,9,6),now,strings)).toBe('今天 09:06');
    expect(formatChatTime(local(10,18,23,59),now,strings)).toBe('昨天 23:59');
    expect(formatChatTime(local(10,17,18,20),now,strings)).toBe('10月17日 18:20');
    expect(formatChatTime(local(12,31,8,0,2025),now,strings)).toBe('2025年12月31日 08:00');
    expect(formatChatTime(local(10,19,9,6),now,stringsEn)).toBe('Today 09:06');
    expect(formatChatTime(local(10,17,18,20),now,stringsEn)).toBe('10/17 18:20');
  });
});
