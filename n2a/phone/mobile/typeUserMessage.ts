/** Type into a real focused input, then activate the same send button a user sees. */
export async function typeUserMessage(input:HTMLTextAreaElement,button:HTMLButtonElement,content:string,signal:AbortSignal,onStage:(stage:string)=>void){
  const wait=(ms:number)=>new Promise<void>((resolve,reject)=>{
    if(signal.aborted){reject(new DOMException('Cancelled','AbortError'));return;}
    const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelled','AbortError'));};
    const timer=window.setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);
    signal.addEventListener('abort',abort,{once:true});
  });
  const update=(value:string,data:string|null)=>{
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(input,value);
    input.setSelectionRange(value.length,value.length);
    input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data}));
  };
  onStage('opening');await wait(0);
  input.focus({preventScroll:true});input.click();update('',null);
  onStage('keyboard');await wait(120);
  onStage('typing');
  let value='';const characters=Array.from(content);
  for(const character of characters){await wait(Math.min(25,1600/characters.length));value+=character;update(value,character);}
  await wait(100);onStage('sending');
  button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));
  await wait(80);
  button.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch'}));
  button.click();
}
