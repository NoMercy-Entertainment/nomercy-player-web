import { mergeConfig } from 'vite';
import base from './packages/video-player/vite.config';
import { coreSourceAliases } from './config/core-aliases';
export default mergeConfig(base, {resolve: {alias: coreSourceAliases()}});
