import { defineConfig } from 'vite';

// Relative base: any HTTPS host or sub-path can serve the built folder as is.
export default defineConfig({
  base: './',
  resolve: { tsconfigPaths: true },
  build: {
    target: 'es2019',
    sourcemap: false,
    modulePreload: false,
  },
});
