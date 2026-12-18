import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { rev6CorePlugin } from './rev6core.mjs';

// Wafer Stack Status 파일에 넣는 화면 코드 하나(src/wsf/status.tsx, CSS = 글로 안에). 앱 빌드 뒤에 같은 dist 에 더함.
// 따로 뽑힌 CSS 파일 = 쓰지 않음(Status 파일은 한 파일, status.tsx 가 ?inline 으로 넣음)
export default defineConfig({plugins:[react(),rev6CorePlugin(),{name:'one-file',enforce:'post',generateBundle(_o,b){for(const k of Object.keys(b))if(k.endsWith('.css'))delete b[k];}}],
  clearScreen:false,publicDir:false,define:{'process.env.NODE_ENV':'"production"'},
  build:{target:'es2022',outDir:'dist',emptyOutDir:false,lib:{entry:'src/wsf/status.tsx',formats:['iife'],name:'WSF',fileName:()=>'wsf-status.js'}}});
