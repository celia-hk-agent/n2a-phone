import type {PhoneState} from '../../shared/types';
import type {User, ContactItem, ChatSession, Moment} from '../../apps/Wechat/types';
import defaults from '../../apps/Wechat/data/defaults.json';

type Person = {wxid:string;name:string;avatar?:string};
const original=[defaults.user,...defaults.contacts];
const photoPool=[...new Set(original.map(p=>p.avatar).filter(Boolean))];
const asset=(source:string)=>/^(?:https?:|data:|\/)/.test(source)?source:'/@app-assets/Wechat/'+source;
function knownAvatar(person:Person) {
  const named=[...new Set(original.filter(p=>p.name===person.name).map(p=>p.avatar))];
  return person.avatar?.trim()||original.find(p=>p.wxid===person.wxid)?.avatar
    ||(named.length===1?named[0]:undefined);
}
function photoIndex(identity:string) {
  return Array.from(identity).reduce((hash,char)=>(Math.imul(hash,31)+char.codePointAt(0)!)>>>0,0)%photoPool.length;
}
export function avatar(person:Person) {
  return asset(knownAvatar(person)||photoPool[photoIndex(person.wxid||person.name)]);
}
/** Reserve explicit/original photos, then assign distinct bundled photos by identity. */
function projectAvatars(people:Person[]) {
  const result=new Map<string,string>(),used=new Set<string>();
  for(const person of people){const source=knownAvatar(person);if(source){result.set(person.wxid,asset(source));used.add(asset(source));}}
  for(const person of [...people].sort((a,b)=>a.wxid.localeCompare(b.wxid))){
    if(result.has(person.wxid))continue;
    const start=photoIndex(person.wxid||person.name);
    const source=photoPool.map((_,offset)=>asset(photoPool[(start+offset)%photoPool.length])).find(url=>!used.has(url))??avatar(person);
    result.set(person.wxid,source);used.add(source);
  }
  return result;
}
export function project(state: PhoneState) {
  const identities=[state.user,...state.contacts];
  for(const chat of state.chats)if(!identities.some(p=>p.wxid===chat.id))identities.push({wxid:chat.id,name:chat.id});
  const photos=projectAvatars(identities);
  const user: User = {...state.user, avatar: photos.get(state.user.wxid)!, region: '', gender: '', phone: '', signature: '', addresses: [], invoices: [], beans: 0};
  const contacts: ContactItem[] = state.contacts.map(c=>({...c, avatar: photos.get(c.wxid)!}));
  const person = (wxid: string) => wxid===user.wxid ? user : contacts.find(c=>c.wxid===wxid) ?? {wxid, name: wxid, avatar: photos.get(wxid)??avatar({wxid,name:wxid})};
  const chats: ChatSession[] = state.chats.map(c=>({...c, user: person(c.id), messages: c.messages.map(m=>({...m, type: m.type??'text'}))}));
  const moments: Moment[] = [...state.moments].sort((a,b)=>b.timestamp-a.timestamp).map(m=>({...m, userName: person(m.wxid).name, userAvatar: person(m.wxid).avatar, comments: m.comments.map(c=>({...c,userName:person(c.wxid).name}))}));
  return {user, contacts, chats, moments};
}
