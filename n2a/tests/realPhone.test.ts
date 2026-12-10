import {beforeEach,afterEach,expect,it,vi} from 'vitest';
const mock=vi.hoisted(()=>({api:vi.fn(),events:{} as Record<string,()=>void>,deviceEvents:{} as Record<string,()=>void>,connect:vi.fn(),disconnect:vi.fn(),destroy:vi.fn(),mute:vi.fn()}));
vi.mock('../phone/mobile/voiceClient',()=>({voiceApi:mock.api}));
vi.mock('@twilio/voice-sdk',()=>({Device:class {constructor(){} on(name:string,fn:()=>void){mock.deviceEvents[name]=fn;} connect=mock.connect;destroy=mock.destroy;}}));
vi.stubGlobal('window',{addEventListener:vi.fn(),setInterval:(...args:Parameters<typeof setInterval>)=>setInterval(...args),clearInterval:(id:ReturnType<typeof setInterval>)=>clearInterval(id),isSecureContext:true});
vi.stubGlobal('navigator',{mediaDevices:{getUserMedia:vi.fn(async()=>({getTracks:()=>[{stop:vi.fn()}]}))}});
const {useRealPhone,dialRealPhone,endRealPhone,muteRealPhone,dismissRealPhone}=await import('../phone/mobile/realPhone');
beforeEach(()=>{
 vi.useFakeTimers();vi.clearAllMocks();mock.events={};mock.deviceEvents={};
 useRealPhone.setState({call:undefined,open:false,muted:false,error:'',history:[]});
 mock.connect.mockResolvedValue({on:(name:string,fn:()=>void)=>{mock.events[name]=fn;},disconnect:mock.disconnect,mute:mock.mute});
 mock.api.mockImplementation(async(path:string)=>path==='state'?{configured:true,ready:true,calls:[]}:path==='prepare'?{callId:'reserved',token:'jwt',number:'+85291234567'}:path==='end'?{id:'reserved',number:'+85291234567',status:'completed',createdAt:10,endedAt:20}:{id:'reserved',number:'+85291234567',status:'ringing',createdAt:10});
});
afterEach(async()=>{await endRealPhone();vi.useRealTimers();});
it('waits for carrier answer and sends the reservation only to the SDK',async()=>{
 await dialRealPhone('91234567');await Promise.resolve();
 expect(mock.connect).toHaveBeenCalledWith({params:{CallId:'reserved'}});
 expect(useRealPhone.getState().call?.status).toBe('ringing');
 expect(mock.events.accept).toBeUndefined();
 mock.api.mockImplementation(async()=>({id:'reserved',number:'+85291234567',status:'in-progress'}));
 await vi.advanceTimersByTimeAsync(1000);
 expect(useRealPhone.getState().call?.status).toBe('in-progress');
 muteRealPhone();expect(mock.mute).toHaveBeenCalledWith(true);
});
it('deduplicates repeated taps while a real call is active',async()=>{
 await dialRealPhone('91234567');await dialRealPhone('91234568');
 expect(mock.connect).toHaveBeenCalledTimes(1);
 expect(mock.api.mock.calls.filter(c=>c[0]==='prepare')).toHaveLength(1);
});
it('lets backend preflight recover a configured phone with a stale not-ready observation',async()=>{
 mock.api.mockResolvedValueOnce({configured:true,ready:false,calls:[],lastError:'旧的隧道状态'});
 await dialRealPhone('91234567');
 expect(mock.api).toHaveBeenCalledWith('prepare',{number:'91234567',requestId:expect.any(String)});
 expect(mock.connect).toHaveBeenCalledTimes(1);
 expect(useRealPhone.getState().error).toBe('');
});
it('reports the actual preflight failure without connecting the SDK or retrying the dial',async()=>{
 mock.api.mockImplementation(async(path:string)=>{
  if(path==='state')return {configured:true,ready:false,calls:[]};
  if(path==='prepare')throw new Error('电话专用回调尚未连通，请检查网络后重新连接。');
  throw new Error('Unexpected '+path);
 });
 await dialRealPhone('91234567');
 expect(mock.connect).not.toHaveBeenCalled();
 expect(mock.api.mock.calls.filter(c=>c[0]==='prepare')).toHaveLength(1);
 expect(useRealPhone.getState().error).toContain('回调尚未连通');
 expect(useRealPhone.getState().call).toBeUndefined();
});
it('rejects missing configuration before requesting a microphone or reserving a call',async()=>{
 mock.api.mockResolvedValueOnce({configured:false,ready:false,calls:[]});
 await dialRealPhone('91234567');
 expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
 expect(mock.api.mock.calls.some(c=>c[0]==='prepare')).toBe(false);
 expect(useRealPhone.getState().error).toContain('尚未配置');
});
it('does not prepare a paid call when microphone permission fails',async()=>{
 const mic=vi.mocked(navigator.mediaDevices.getUserMedia);mic.mockRejectedValueOnce(new Error('denied'));
 await dialRealPhone('91234567');
 expect(mock.connect).not.toHaveBeenCalled();expect(mock.api.mock.calls.some(c=>c[0]==='prepare')).toBe(false);
 expect(useRealPhone.getState().error).toContain('麦克风');
});
it('hangs up carrier and destroys media when user ends the call',async()=>{
 await dialRealPhone('91234567');await endRealPhone();
 expect(mock.api).toHaveBeenCalledWith('end',{callId:'reserved'});
 expect(mock.disconnect).toHaveBeenCalled();expect(mock.destroy).toHaveBeenCalled();
 expect(useRealPhone.getState().call?.status).toBe('completed');
 expect(useRealPhone.getState().history).toMatchObject([{id:'reserved',status:'completed',createdAt:10}]);
 dismissRealPhone();
 expect(useRealPhone.getState().history).toMatchObject([{id:'reserved',status:'completed'}]);
});

it('dismisses an ended call without losing history, but keeps an active call available',async()=>{
 await dialRealPhone('91234567');
 expect(dismissRealPhone()).toBe(false);
 await endRealPhone();
 useRealPhone.setState({history:[{id:'old',number:'91234567',status:'completed',createdAt:1}]});
 expect(dismissRealPhone()).toBe(true);
 expect(useRealPhone.getState()).toMatchObject({open:false,error:'',history:[{id:'old'}]});
 expect(useRealPhone.getState().call).toBeUndefined();
});
