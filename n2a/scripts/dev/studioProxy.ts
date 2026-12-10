import type {ProxyOptions} from 'vite';

/** Keep the console API and runtime API on the same configured backend. */
export function studioProxy(target: string, uiPort: number): Record<string, ProxyOptions> {
  const trustedOrigins=new Set([`http://127.0.0.1:${uiPort}`,`http://localhost:${uiPort}`]);
  const options:ProxyOptions={target,changeOrigin:true,configure(proxy){
    proxy.on('proxyReq',(request,source)=>{
      // Unknown origins stay intact so Studio can enforce its existing boundary.
      if(source.headers.origin&&trustedOrigins.has(source.headers.origin))request.setHeader('Origin',new URL(target).origin);
    });
  }};
  return Object.fromEntries([
    '/api/studio','/api/n2a','/@app-assets','/icons','/ime','/sdcard',
    '/vendor','/scenario-assets','/ui-replays','/infra/content','/cdn',
  ].map(prefix=>[prefix,options]));
}
