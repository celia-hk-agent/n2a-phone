// Phone-owned, same-origin client. A host provides the voice-key meta tag.
let session: Promise<void> | undefined;
async function ensureSession(): Promise<void> {
  session ??= (async () => {
    const response = await fetch('/api/studio/session', {credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000)});
    const result = await response.json();
    if (!response.ok || !result?.ok) throw new Error(result?.error || '当前地址未连接到实验服务，请打开已启动的 Studio 实验入口后重试。');
  })().catch(error => {session=undefined;throw error;});
  await session;
}
export interface RealCall {id:string;number:string;status:string;createdAt:number;endedAt?:number;source?:string;serviceCallId?:string}
export interface VoiceState {configured:boolean;ready:boolean;accountSid:string;accountType:string;fromNumber:string;publicUrl:string;lastError:string;calls:RealCall[]}
export const hasLocalVoice=()=>!!document.querySelector<HTMLMetaElement>('meta[name="n2a-voice-key"]')?.content;
export async function voiceApi<T>(path:string,body?:unknown,keepalive=false):Promise<T>{
  await ensureSession();
  const key=document.querySelector<HTMLMetaElement>('meta[name="n2a-voice-key"]')?.content;
  if(!key)throw new Error('请从本机 http://127.0.0.1:3200/studio.html 打开真实通话。');
  const response=await fetch('/api/studio/voice/'+path,{credentials:'same-origin',cache:'no-store',keepalive,
    headers:{'X-N2A-Voice-Key':key,'Content-Type':'application/json'},signal:AbortSignal.timeout(60000),
    ...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});
  const result=await response.json();if(!result.ok)throw new Error(result.error||'电话服务暂时不可用。');return result.data as T;
}
