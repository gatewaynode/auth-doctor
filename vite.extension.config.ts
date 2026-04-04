import { defineConfig } from 'vite';
import { resolve } from 'path';

/**
 * Builds extension scripts separately:
 * - background.ts as ES module (service worker)
 * - devtools.ts as ES module (devtools page bootstrap)
 * - webauthn-observer.ts as IIFE (MAIN world content script)
 * - webauthn-relay.ts as IIFE (ISOLATED world content script)
 */
export default defineConfig({
  build: {
    outDir: 'extension',
    emptyOutDir: false,
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'src/extension/background.ts'),
        devtools: resolve(__dirname, 'src/extension/devtools.ts'),
        api: resolve(__dirname, 'src/extension/api.ts'),
        'webauthn-observer': resolve(__dirname, 'src/extension/webauthn-observer.ts'),
        'webauthn-relay': resolve(__dirname, 'src/extension/webauthn-relay.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name].js',
        format: 'es',
      },
    },
    target: 'esnext',
    minify: false,
    sourcemap: true,
  },
  resolve: {
    alias: {
      $lib: resolve(__dirname, 'src/lib'),
    },
  },
});
