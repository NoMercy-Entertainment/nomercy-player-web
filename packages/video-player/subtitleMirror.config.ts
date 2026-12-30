import { resolve } from 'node:path';
import { mergeConfig } from 'vite';
import base from './vitest.config';

export default mergeConfig(base, {
  resolve: {
    alias: [{
      find: /^@nomercy-entertainment\/nomercy-libass$/,
      replacement: resolve('../../../nomercy-libass-fonts/engine-web/dist/index.js'),
    }],
  },
});
