import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file from the current directory
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [react()],
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        'next/cache': path.resolve(__dirname, './src/lib/next-shims/cache.ts'),
        'next/navigation': path.resolve(__dirname, './src/lib/next-shims/navigation.ts'),
      },
    },
    define: {
      'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(env.NEXT_PUBLIC_SUPABASE_URL || 'https://raqsemezjjxzoukjxrxf.supabase.co'),
      'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': JSON.stringify(env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''),
      'process.env.NEXT_PUBLIC_APP_URL': JSON.stringify(env.NEXT_PUBLIC_APP_URL || 'http://localhost:5173'),
      'process.env.SUPABASE_SERVICE_ROLE_KEY': JSON.stringify(env.SUPABASE_SERVICE_ROLE_KEY || ''),
    },
    build: {
      chunkSizeWarningLimit: 2000,
    },
    server: {
      port: 5173,
      host: true,
      // Proxy API calls during development
      proxy: {
        '/api/v1': {
          target: 'http://localhost:8787',
          changeOrigin: true,
        },
        '/health': {
          target: 'http://localhost:8787',
          changeOrigin: true,
        },
        '/docs/api': {
          target: 'http://localhost:8787',
          changeOrigin: true,
        },
      },
    }

  };
});
