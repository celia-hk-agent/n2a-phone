/** Optional environment transport; ordinary offline MobileGym keeps its local outbox. */
export type SmsTransport = (number:string,content:string)=>Promise<string>;
let transport:SmsTransport|undefined;
export function configureSmsTransport(value:SmsTransport|undefined){transport=value;}
export function getSmsTransport(){return transport;}
