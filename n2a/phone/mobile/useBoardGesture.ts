import {useRef} from 'react';
import type React from 'react';

/** Capture an intentional horizontal swipe; leave vertical scroll and taps intact. */
export function useBoardGesture(enabled:boolean,open:boolean,show:()=>void,hide:()=>void,canStart:()=>boolean=()=>true,openDirection:'left'|'right'='right'){
  const pointer=useRef<{id:number;x:number;y:number;target:EventTarget;claimed:boolean;cancelling:boolean;open:boolean}|null>(null);
  const suppressClick=useRef(false);
  return {
    onPointerDownCapture(event:React.PointerEvent<HTMLDivElement>){
      suppressClick.current=false;pointer.current=null;
      // Sample eligibility before scrolling can change the launcher page.
      if(!enabled||(!open&&!canStart())||!event.isPrimary||(event.pointerType==='mouse'&&event.button!==0)||(event.target as HTMLElement).closest('input,textarea,select,[data-board-no-swipe],[data-command-surface]'))return;
      const box=event.currentTarget.getBoundingClientRect();
      if(event.clientY>box.bottom-30||event.clientY<box.top+35)return;
      pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY,target:event.target,claimed:false,cancelling:false,open};
    },
    onPointerMoveCapture(event:React.PointerEvent<HTMLDivElement>){
      const p=pointer.current;if(!p||p.id!==event.pointerId)return;
      const dx=event.clientX-p.x,dy=event.clientY-p.y;
      if(!p.claimed){
        if(Math.abs(dy)>14&&Math.abs(dy)>Math.abs(dx)){pointer.current=null;return;}
        if(Math.abs(dx)<18||Math.abs(dx)<Math.abs(dy)*1.5||(openDirection==='left'?(p.open?dx<=0:dx>=0):(p.open?dx>=0:dx<=0)))return;
        p.claimed=true;p.cancelling=true;
        // Cancel the launcher's or shade's pending gesture before taking ownership.
        p.target.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:p.id,pointerType:event.pointerType,isPrimary:true,clientX:event.clientX,clientY:event.clientY}));
        p.cancelling=false;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      event.preventDefault();event.stopPropagation();
    },
    onPointerUpCapture(event:React.PointerEvent<HTMLDivElement>){
      const p=pointer.current;pointer.current=null;if(!p||p.id!==event.pointerId||!p.claimed)return;
      event.preventDefault();event.stopPropagation();suppressClick.current=true;
      if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
      const dx=event.clientX-p.x;
      if(Math.abs(dx)>=Math.min(64,event.currentTarget.getBoundingClientRect().width*.18)){if(p.open)hide();else show();}
    },
    onPointerCancelCapture(){if(!pointer.current?.cancelling)pointer.current=null;},
    onClickCapture(event:React.MouseEvent<HTMLDivElement>){if(suppressClick.current){suppressClick.current=false;event.preventDefault();event.stopPropagation();}},
  };
}
