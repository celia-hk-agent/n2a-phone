import {describe,it,expect} from 'vitest';
import {createDisplayPreferenceStorage,displayPreferenceKey,mergeDisplayPreferences} from '../phone/ui/xiaoyi-v3/preferenceStorage';
const defaults={compact:false,hidden:false,largeText:false,reduceTransparency:false,modules:{following:true,work:true,finance:true,life:true,agenda:true,activity:true}};
describe('optional display settings persistence',()=>{
  it('restores explicitly hidden modules across a new view without hiding new defaults',()=>{
    const host=new Map<string,string>(),port={getItem:(key:string)=>host.get(key)??null,setItem:(key:string,value:string)=>{host.set(key,value);},removeItem:(key:string)=>{host.delete(key);}};
    createDisplayPreferenceStorage(()=>port).setItem(displayPreferenceKey,JSON.stringify({modules:{finance:false}}));
    const saved=JSON.parse(createDisplayPreferenceStorage(()=>port).getItem(displayPreferenceKey)!);
    expect(mergeDisplayPreferences(saved,defaults).modules).toEqual({...defaults.modules,finance:false});
  });
  it('restores only known boolean display fields, never authority or App facts',()=>{
    expect(mergeDisplayPreferences({compact:true,hidden:'yes',permission:'full',chats:[1],modules:{finance:false,work:'false',other:false}},defaults))
      .toEqual({...defaults,compact:true,modules:{...defaults.modules,finance:false}});
  });
  it.each(['unavailable','cross-origin','write-denied'])('falls back to memory when storage is %s',mode=>{
    const storage=createDisplayPreferenceStorage(()=>{
      if(mode==='unavailable')return undefined;
      if(mode==='cross-origin')throw new Error('Blocked');
      return {getItem:()=>null,setItem:()=>{throw new Error('Denied');},removeItem:()=>{throw new Error('Denied');}};
    });
    expect(()=>storage.setItem(displayPreferenceKey,'display-only')).not.toThrow();
    expect(storage.getItem(displayPreferenceKey)).toBe('display-only');
    expect(()=>storage.removeItem(displayPreferenceKey)).not.toThrow();expect(storage.getItem(displayPreferenceKey)).toBeNull();
  });
  it('refuses unrelated storage keys',()=>{
    const host=new Map<string,string>(),storage=createDisplayPreferenceStorage(()=>({getItem:key=>host.get(key)??null,setItem:(key,value)=>{host.set(key,value);},removeItem:key=>{host.delete(key);}}));
    storage.setItem('launcher','business-data');expect(host.size).toBe(0);expect(storage.getItem('launcher')).toBeNull();
  });
});
