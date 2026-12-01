import {defineConfig} from 'vite';
import path from 'node:path';
import {writeFileSync} from 'node:fs';
export default defineConfig({
  resolve:{alias:{'@':path.resolve(__dirname,'.')}},
  build:{outDir:'dist-phone-sdk',lib:{entry:{index:'phone/public.ts',time:'phone/time.ts'},formats:['es']},
    rollupOptions:{external:['react','react-dom','react/jsx-runtime','zustand','zustand/middleware']}},
  plugins:[{name:'phone-sdk-package',closeBundle(){writeFileSync('dist-phone-sdk/package.json',JSON.stringify({
    name:'@n2a/phone',version:'0.1.0',type:'module',exports:{'.':{types:'./types/phone/public.d.ts',import:'./index.js'},'./time':{types:'./types/phone/time.d.ts',import:'./time.js'}},
    peerDependencies:{react:'^19.0.0',zustand:'^5.0.0'}
  },null,2)+'\n');}}]
});
