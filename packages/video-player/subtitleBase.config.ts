import { execFileSync } from 'node:child_process';
import { relative } from 'node:path';
import { mergeConfig } from 'vite';
import base from './vitest.config';

const paths = new Set(execFileSync('git', ['--no-optional-locks', 'diff', '--name-only', 'HEAD', '--', '../core/src', 'src'], { encoding: 'utf8' }).trim().split(/\r?\n/u));
export default mergeConfig(base, {
  plugins: [{
    name: 'read-base',
    enforce: 'pre',
    load(id: string) {
      const file = relative('../..', id).replaceAll('\\', '/');
      if (paths.has(file)) {
        return execFileSync('git', ['--no-optional-locks', 'show', 'HEAD:' + file], { encoding: 'utf8' });
      }
    },
  }],
});
