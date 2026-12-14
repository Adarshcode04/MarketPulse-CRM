import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && process.env.NETLIFY === 'true') {
    const env = loadEnv(mode, process.cwd(), '');
    const apiBaseUrl = (env.VITE_API_BASE_URL || '').trim();
    if (!apiBaseUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(apiBaseUrl)) {
      throw new Error(
        'Netlify production build aborted: set VITE_API_BASE_URL to your deployed backend URL (ending with /api) and do not point to localhost.'
      );
    }
  }

  return {
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  };
});
