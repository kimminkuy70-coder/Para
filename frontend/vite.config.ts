import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { rev6CorePlugin } from './rev6core.mjs';

// Static bundles only: project policy prohibits local HTTP/TCP dev servers.
export default defineConfig({plugins:[react(), rev6CorePlugin()],clearScreen:false,build:{target:'es2022'}});
