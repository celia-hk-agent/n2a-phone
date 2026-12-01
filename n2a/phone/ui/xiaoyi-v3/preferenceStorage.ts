/** Only display settings may outlive the phone view; never App facts or authority. */
export const displayPreferenceKey = 'n2a-xiaoyi-v3-preferences';
type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type DisplayPreferences = {
  compact:boolean; hidden:boolean; largeText:boolean; reduceTransparency:boolean;
  modules:Record<string,boolean>;
};

export function createDisplayPreferenceStorage(resolve:()=>StoragePort|undefined):StoragePort {
  const memory=new Map<string,string>();
  let unavailable=false;
  function host() {
    if(unavailable)return undefined;
    try{return resolve();}catch{unavailable=true;return undefined;}
  }
  return {
    getItem(key) {
      if(key!==displayPreferenceKey)return null;
      try { const value=host()?.getItem(key); if(value!=null){memory.set(key,value);return value;} }
      catch { unavailable=true; }
      return memory.get(key)??null;
    },
    setItem(key,value) {
      if(key!==displayPreferenceKey)return;
      memory.set(key,value);
      try { host()?.setItem(key,value); } catch { unavailable=true; }
    },
    removeItem(key) {
      if(key!==displayPreferenceKey)return;
      memory.delete(key);
      try { host()?.removeItem(key); } catch { unavailable=true; }
    },
  };
}

/** Missing fields retain defaults; unknown or non-boolean values are not restored. */
export function mergeDisplayPreferences<T extends DisplayPreferences>(saved:unknown,current:T):T {
  const value=saved&&typeof saved==='object'?saved as Record<string,unknown>:{};
  const result={...current,modules:{...current.modules}};
  for(const key of ['compact','hidden','largeText','reduceTransparency'] as const) {
    if(typeof value[key]==='boolean')result[key]=value[key];
  }
  const modules=value.modules&&typeof value.modules==='object'?value.modules as Record<string,unknown>:{};
  for(const key of Object.keys(current.modules))if(typeof modules[key]==='boolean')result.modules[key]=modules[key];
  return result;
}
