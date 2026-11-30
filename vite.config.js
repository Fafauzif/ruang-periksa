import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/src\/(?:procedures|procedures-games|procedures-game-stage|procedure-frame)\.js$/.test(id)) return 'procedure-workbench';
          if (id.endsWith('/three/build/three.core.js')) return 'three-core';
          if (id.includes('/node_modules/three/')) return 'three-webgl';
          if (id.includes('/node_modules/@supabase/')) return 'supabase';
        },
      },
    },
  },
});
