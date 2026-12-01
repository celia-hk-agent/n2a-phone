import {defineConfig} from 'vite';
import path from 'node:path';
import base from './vite.n2a.config';

// Separate release entrypoints; shared adapters still live in the integration tree.
export default defineConfig({...base, build:{...base.build, outDir:'dist-phone',
  rollupOptions:{input:{mobile:path.resolve(__dirname,'mobile.html'),runtime:path.resolve(__dirname,'runtime.html')}}}});
