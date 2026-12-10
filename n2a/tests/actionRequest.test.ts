import {describe,it,expect} from 'vitest';
import {ACTION_REQUEST_UNITS,actionRequestUnits,shortActionRequest} from '../phone/ui/xiaoyi-v3/actionRequest';

describe('compact action requests preserve meaning instead of truncating it',()=>{
 it('accepts twenty full-width characters and rejects an overflow without slicing it',()=>{
  expect(ACTION_REQUEST_UNITS).toBe(20);
  expect(shortActionRequest('字'.repeat(20))).toBe('字'.repeat(20));
  expect(shortActionRequest('字'.repeat(21))).toBeUndefined();
 });
 it('budgets mixed text by display units and counts Unicode code points',()=>{
  expect(actionRequestUnits('中A😀')).toBeCloseTo(2.55);
  expect(shortActionRequest('a'.repeat(36))).toBe('a'.repeat(36));
  expect(shortActionRequest('a'.repeat(37))).toBeUndefined();
  expect(shortActionRequest('😀'.repeat(20))).toBe('😀'.repeat(20));
  expect(shortActionRequest('😀'.repeat(21))).toBeUndefined();
 });
 it.each(['回复计划19:00到家','不要确认出席，先询问改期','仅500元以内，无票则不订','询问17:40演示，说明录屏备选'])('retains qualifiers, negation, amounts and times exactly: %s',request=>{
  expect(shortActionRequest(request)).toBe(request);
 });
 it('rejects an over-budget condition rather than deleting its negation',()=>{
  const request='请帮我回复对方确认已经收到全部会议材料但是不要确认出席';
  expect(shortActionRequest(request)).toBeUndefined();
 });
 it.each(['回复…','回复...','回复\n可以','回复\r可以','回复\t可以','回复\u200b可以','回复\u202e可以','回复\u2028可以','回复\u2029可以','回复\ud800可以'])('rejects truncation marks, hidden controls and invalid Unicode: %j',request=>{
  expect(shortActionRequest(request)).toBeUndefined();
 });
 it('normalizes only harmless outer/repeated ASCII spaces',()=>{
  expect(shortActionRequest('  Ask  for  17:40  ')).toBe('Ask for 17:40');
 });
 it.each([undefined,null,0,{},'', '   '])('does not invent a request from invalid metadata: %j',request=>{
  expect(shortActionRequest(request)).toBeUndefined();
 });
});
