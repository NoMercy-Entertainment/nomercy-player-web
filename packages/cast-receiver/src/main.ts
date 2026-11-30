import type { CastLike } from './receiver';
import { startReceiver } from './receiver';

// `?screen=off` starts dark; by default a device with a display shows the now-playing view.
const screen = new URLSearchParams(window.location.search).get('screen') !== 'off';

startReceiver((window as unknown as { cast: CastLike }).cast, document.body, { screen });
