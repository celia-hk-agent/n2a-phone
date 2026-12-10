import { describe, expect, it, vi } from 'vitest';
import { createOptionalUIController } from '../phone/ui/optionalController';
const settle=async()=>{for(let i=0;i<6;i++)await Promise.resolve();};
function setup(){
  let resolve!:(value:{name:string})=>void, reject!:(error:Error)=>void;
  const load=vi.fn(()=>new Promise<{name:string}>((yes,no)=>{resolve=yes;reject=no;}));
  const current={pending:false,draft:false,unknown:false,scripted:false};
  const fallback=vi.fn(), canCommit=vi.fn(()=>!Object.values(current).some(Boolean));
  const controller=createOptionalUIController(load);
  controller.configure({canCommit,onFallback:reason=>{fallback(reason);controller.request('original');}});
  return {controller,current,load,fallback,canCommit,resolve:(value={name:'xiaoyi'})=>resolve(value),reject:(error=new Error('offline'))=>reject(error)};
}
describe('session-wide optional UI acceptance',()=>{
  it('does not load anything for original; all consumers share a single accepted snapshot',async()=>{
    const x=setup(), phone:unknown[]=[],approval:unknown[]=[],chat:unknown[]=[];
    for(const rows of [phone,approval,chat])x.controller.subscribe(()=>rows.push(x.controller.getSnapshot()));
    x.controller.request('original');await settle();expect(x.load).not.toHaveBeenCalled();
    x.controller.request('xiaoyi-v3');x.controller.request('xiaoyi-v3');await settle();
    expect(x.load).toHaveBeenCalledOnce();expect(x.controller.getSnapshot()).toMatchObject({module:null,loading:true});
    x.resolve();await settle();
    expect(x.controller.getSnapshot().module).toEqual({name:'xiaoyi'});
    expect(x.canCommit).toHaveBeenCalledTimes(2);
    expect(phone).toEqual(approval);expect(approval).toEqual(chat);
    expect(phone[1]).toBe(approval[1]);expect(approval[1]).toBe(chat[1]);
  });
  it.each(['pending','draft','unknown','scripted'] as const)('refuses activation when %s appears during loading, without changing current work',async reason=>{
    const x=setup();x.controller.request('xiaoyi-v3');await settle();x.current[reason]=true;
    const work=structuredClone(x.current);x.resolve();await settle();
    expect(x.controller.getSnapshot()).toEqual({module:null,loading:false,error:'blocked'});
    expect(x.current).toEqual(work);expect(x.fallback).toHaveBeenCalledExactlyOnceWith('blocked');
    // Subsequent state delivery or multiple renderers cannot re-accept the stale request.
    x.controller.request('original');await settle();expect(x.fallback).toHaveBeenCalledOnce();
  });
  it('checks a cached module again and needs a fresh explicit request after rejection',async()=>{
    const x=setup();x.controller.request('xiaoyi-v3');await settle();x.current.draft=true;x.resolve();await settle();
    x.current.draft=false;await settle();expect(x.controller.getSnapshot().module).toBeNull();
    x.controller.request('xiaoyi-v3');await settle();expect(x.controller.getSnapshot().module).toEqual({name:'xiaoyi'});expect(x.load).toHaveBeenCalledOnce();
    x.controller.request('original');expect(x.controller.getSnapshot().module).toBeNull();
    x.current.scripted=true;x.controller.request('xiaoyi-v3');await settle();
    expect(x.controller.getSnapshot().module).toBeNull();expect(x.fallback).toHaveBeenCalledTimes(2);
  });
  it('ignores stale resolution after switching back; a newer request owns activation',async()=>{
    const x=setup();x.controller.request('xiaoyi-v3');await settle();x.controller.request('original');x.resolve();await settle();
    expect(x.controller.getSnapshot()).toEqual({module:null,loading:false,error:null});expect(x.fallback).not.toHaveBeenCalled();
    x.controller.request('xiaoyi-v3');await settle();expect(x.controller.getSnapshot().module).toEqual({name:'xiaoyi'});
    x.controller.request('original');expect(x.controller.getSnapshot().module).toBeNull();
  });
  it('falls back only once on failure and can retry on a later explicit request',async()=>{
    const x=setup();x.controller.request('xiaoyi-v3');await settle();x.reject();await settle();
    expect(x.controller.getSnapshot()).toEqual({module:null,loading:false,error:'load-failed'});expect(x.fallback).toHaveBeenCalledExactlyOnceWith('load-failed');
    x.controller.request('xiaoyi-v3');await settle();expect(x.load).toHaveBeenCalledTimes(2);x.resolve();await settle();
    expect(x.controller.getSnapshot().module).toEqual({name:'xiaoyi'});expect(x.fallback).toHaveBeenCalledOnce();
  });
  it('does not report a failed stale request as failure of the current original surface',async()=>{
    const x=setup();x.controller.request('xiaoyi-v3');await settle();x.controller.request('original');x.reject();await settle();
    expect(x.controller.getSnapshot()).toEqual({module:null,loading:false,error:null});expect(x.fallback).not.toHaveBeenCalled();
  });
  it('does not activate without an installed guard',async()=>{
    const load=vi.fn(async()=>({name:'xiaoyi'})),controller=createOptionalUIController(load);
    controller.request('xiaoyi-v3');await settle();expect(load).not.toHaveBeenCalled();expect(controller.getSnapshot().module).toBeNull();
  });
});

it('uses only the newest request if users select Xiaoyi again before the same import resolves',async()=>{
  const x=setup(), accepted:unknown[]=[];
  x.controller.subscribe(()=>{if(x.controller.getSnapshot().module)accepted.push(x.controller.getSnapshot().module);});
  x.controller.request('xiaoyi-v3');await settle();x.controller.request('original');x.controller.request('xiaoyi-v3');await settle();
  x.resolve();await settle();expect(x.load).toHaveBeenCalledOnce();expect(accepted).toHaveLength(1);expect(x.fallback).not.toHaveBeenCalled();
});
