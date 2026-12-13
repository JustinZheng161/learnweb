import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiPort = Number(process.env.LEARNWEB_API_PORT || '3001');
if (!Number.isSafeInteger(apiPort) || apiPort < 1 || apiPort > 65535) {
  throw new Error('LEARNWEB_API_PORT must be an integer between 1 and 65535');
}
const proxy = { '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: true } };
export default defineConfig({
  plugins: [react()],
  // Prebundle both entry points in dev so the first uncommon language does
  // not trigger Vite's dependency-scan reload and discard an unsaved draft.
  optimizeDeps: { include: ['@uiw/react-md-editor/common', '@uiw/react-md-editor'] },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
});
