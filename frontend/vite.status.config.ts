import { defineConfig } from 'vite';

// Wafer Stack Status 파일에 넣는 화면 코드 하나(src/wsf/status.ts, CSS 포함). 앱 빌드 뒤에 같은 dist 에 더함
export default defineConfig({clearScreen:false,publicDir:false,build:{target:'es2022',outDir:'dist',emptyOutDir:false,
  lib:{entry:'src/wsf/status.ts',formats:['iife'],name:'WSF',fileName:()=>'wsf-status.js'}}});
