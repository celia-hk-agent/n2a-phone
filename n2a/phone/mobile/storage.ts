// The embedded renderer is a view of a run, never another persistent phone database.
// Install before importing any original OS/App module. Other tabs keep their own Storage.
const values = new Map<string,string>();
const storage: Storage = {
  get length(){return values.size;},
  clear:()=>values.clear(),
  getItem:key=>values.get(String(key))??null,
  key:index=>[...values.keys()][index]??null,
  removeItem:key=>{values.delete(String(key));},
  setItem:(key,value)=>{values.set(String(key),String(value));},
};
Object.defineProperty(window,'localStorage',{configurable:true,value:storage});
