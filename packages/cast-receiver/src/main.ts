import type { CastLike } from './receiver';
import { startReceiver } from './receiver';

// `?screen=on` starts with the now-playing view visible; the default is dark.
const screen = new URLSearchParams(window.location.search).get('screen') === 'on';

startReceiver((window as unknown as { cast: CastLike }).cast, document.body, { screen });
