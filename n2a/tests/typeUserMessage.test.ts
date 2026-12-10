import {afterEach,expect,it,vi} from 'vitest';
import {typeUserMessage} from '../phone/mobile/typeUserMessage';
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
function fixture(){
  vi.useFakeTimers();
  class TextArea {
    value='';
    focus=vi.fn();click=vi.fn();setSelectionRange=vi.fn();dispatchEvent=vi.fn();
  }
  // Match the native setter used by React-controlled textareas.
  Object.defineProperty(TextArea.prototype,'value',{set(this:TextArea,v:string){Object.defineProperty(this,'value',{value:v,writable:true,configurable:true});}});
  vi.stubGlobal('HTMLTextAreaElement',TextArea);
  vi.stubGlobal('InputEvent',class{constructor(public type:string,public options:unknown){}});
  vi.stubGlobal('PointerEvent',class{constructor(public type:string,public options:unknown){}});
  vi.stubGlobal('window',{setTimeout});
  const input=new TextArea(),button={dispatchEvent:vi.fn(),click:vi.fn()},controller=new AbortController(),stage=vi.fn();
  return {input:input as unknown as HTMLTextAreaElement,button:button as unknown as HTMLButtonElement,controller,stage};
}
it('types the exact Unicode content before clicking Send once, within a bounded animation',async()=>{
  const f=fixture(),content='明天下午三点 🙂'.repeat(30),sent:string[]=[];
  vi.mocked(f.button.click).mockImplementation(()=>{sent.push(f.input.value);});
  const done=typeUserMessage(f.input,f.button,content,f.controller.signal,f.stage);
  await vi.advanceTimersByTimeAsync(2000);await done;
  expect(sent).toEqual([content]);
  expect(f.input.focus).toHaveBeenCalledOnce();
  expect(f.input.dispatchEvent).toHaveBeenCalledTimes(Array.from(content).length+1);
  expect(f.stage.mock.calls.map(([s])=>s)).toEqual(['opening','keyboard','typing','sending']);
});
it('aborting during typing never clicks Send',async()=>{
  const f=fixture();
  const done=typeUserMessage(f.input,f.button,'test message',f.controller.signal,f.stage);
  const aborted=expect(done).rejects.toMatchObject({name:'AbortError'});
  await vi.advanceTimersByTimeAsync(170);f.controller.abort();
  await aborted;await vi.runAllTimersAsync();
  expect(f.button.click).not.toHaveBeenCalled();
});
it('aborting after pointerdown still does not send',async()=>{
  const f=fixture();
  const done=typeUserMessage(f.input,f.button,'a',f.controller.signal,f.stage);
  const aborted=expect(done).rejects.toMatchObject({name:'AbortError'});
  await vi.advanceTimersByTimeAsync(250);f.controller.abort();
  await aborted;await vi.runAllTimersAsync();
  expect(f.button.dispatchEvent).toHaveBeenCalledOnce();
  expect(f.button.click).not.toHaveBeenCalled();
});
