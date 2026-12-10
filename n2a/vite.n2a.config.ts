import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import {fileSystemPlugin} from './scripts/build/fileSystemPlugin';
import {studioProxy} from './scripts/dev/studioProxy';
import {cpSync,existsSync,readdirSync} from 'node:fs';

// Reuse the complete original OS and App tree; only data/service boundaries are adapted.
const adapters = new Map([
  ['os/createAppStore.ts', 'phone/mobile/storeAdapter.ts'],
  ['os/FileSystemService.ts', 'phone/mobile/fileSystemAdapter.ts'],
  ['os/NotificationService.ts', 'phone/mobile/notifications.ts'],
  ['os/AgentApprovalService.ts', 'phone/mobile/approvals.ts'],
  ['os/components/AgentApprovalCard.tsx', 'phone/mobile/ApprovalCard.tsx'],
].map(([source,target])=>[path.resolve(__dirname,source),path.resolve(__dirname,target)]));
let assetOutput = 'dist-n2a';
// Explicit opt-in proxy for an isolated Studio. Default builds have no proxy.
const studioOrigin=process.env.N2A_STUDIO_ORIGIN;
const uiPort=Number(process.env.N2A_UI_PORT||9371);
export default defineConfig({
  plugins: [fileSystemPlugin(__dirname), {name:'n2a-original-app-adapters',enforce:'pre',resolveId(source,importer){
    if(!importer)return;
    const absolute=source.startsWith('@/')?path.resolve(__dirname,source.slice(2)):source.startsWith('.')?path.resolve(path.dirname(importer),source):source;
    // The store adapter retains the original registry and selectors.
    const importerFile=importer.split('?')[0];
    for(const [adapter,original] of [['storeAdapter','createAppStore'],['fileSystemAdapter','FileSystemService']]){
      const base=path.resolve(__dirname,'os/'+original);
      if(importerFile===path.resolve(__dirname,'phone/mobile/'+adapter+'.ts')&&(absolute===base||absolute===base+'.ts'))return base+'.ts';
    }
    return adapters.get(absolute)??adapters.get(absolute+'.ts')??adapters.get(absolute+'.tsx');
  }},react(), {name: 'n2a-public-assets', configResolved(config){assetOutput=config.build.outDir;}, closeBundle() {
    for(const folder of ['icons','ime','sdcard','vendor','scenario-assets','ui-replays'])if(existsSync('public/'+folder))cpSync('public/'+folder, path.join(assetOutput,folder), {recursive: true});
    // Match the original build's stable /@app-assets URLs, including WeChat avatars.
    for(const base of ['apps','system'])for(const app of readdirSync(base,{withFileTypes:true})){
      if(!app.isDirectory())continue;
      for(const folder of ['assets','wmr']){
        const source=path.join(base,app.name,folder);
        if(existsSync(source))cpSync(source,path.join(assetOutput,'@app-assets',app.name,folder==='assets'?'':folder),{recursive:true});
      }
    }
  }}],
  server: studioOrigin ? {host:'127.0.0.1',port:uiPort,strictPort:true,proxy:studioProxy(studioOrigin,uiPort)} : undefined,
  publicDir: false,
  define: { 'import.meta.env.VITE_N2A_STANDALONE': 'true' },
  resolve: { alias: { '@n2a/phone/time':path.resolve(__dirname,'phone/time.ts'),'@n2a/phone':path.resolve(__dirname,'phone/public.ts'), '@': path.resolve(__dirname, '.') } },
  build: {
    outDir: 'dist-n2a',
    rollupOptions: { input: { mobile: path.resolve(__dirname, 'mobile.html'), runtime: path.resolve(__dirname, 'runtime.html'), infra: path.resolve(__dirname, 'infra.html'), studio: path.resolve(__dirname, 'studio.html') } },
  },
});
