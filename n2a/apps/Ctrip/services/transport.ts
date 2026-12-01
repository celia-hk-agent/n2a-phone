type Request = <T>(method:string,params:Record<string,unknown>)=>Promise<T>;
let request: Request = async()=>{throw new Error('Ctrip service unavailable');};
export function configureCtripTransport(transport:Request){request=transport;}
export function ctripRequest<T>(method:string,params:Record<string,unknown>){return request<T>(method,params);}
