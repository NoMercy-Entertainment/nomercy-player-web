// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  NMVideoPlayer,
} from './index';
import type {
  FullscreenState,
  PipState,
  Stretching,
  TheaterState,
  VideoRect,
} from './types';

/** How the picture is shown. The player class writes these itself. */
export interface FullscreenMethods {
  /** Whether the picture fills the screen; with a value, change that. */
  fullscreen: {
    (): FullscreenState;
    (state: FullscreenState | boolean): void;
  };
  /** Switch fullscreen on or off. */
  toggleFullscreen: () => void;
}

type FullscreenMethodsFits<Player extends FullscreenMethods> = Player;

/** A method the player class stops having, or has in another shape, is named in a compile error here. */
export type FullscreenMethodsProof = FullscreenMethodsFits<NMVideoPlayer>;

/** How the picture is shown. The player class writes these itself. */
export interface PipMethods {
  /** Whether the picture floats in its own window; with a value, change that. */
  pip: {
    (): PipState;
    (state: PipState | boolean): void;
  };
  /** Switch picture in picture on or off. */
  togglePip: () => void;
}

type PipMethodsFits<Player extends PipMethods> = Player;

/** A method the player class stops having, or has in another shape, is named in a compile error here. */
export type PipMethodsProof = PipMethodsFits<NMVideoPlayer>;

/** How the picture is shown. The player class writes these itself. */
export interface TheaterMethods {
  /** Whether the player takes the wide layout; with a value, change that. */
  theater: {
    (): TheaterState;
    (state: TheaterState | boolean): void;
  };
  /** Switch the wide layout on or off. */
  toggleTheater: () => void;
}

type TheaterMethodsFits<Player extends TheaterMethods> = Player;

/** A method the player class stops having, or has in another shape, is named in a compile error here. */
export type TheaterMethodsProof = TheaterMethodsFits<NMVideoPlayer>;

/** How the picture is shown. The player class writes these itself. */
export interface PictureMethods {
  /** How the picture is stretched into its frame; with a value, change it. */
  aspectRatio: {
    (): Stretching;
    (value: Stretching): void;
  };
  /** Go to the next way of stretching the picture. */
  cycleAspectRatio: () => void;
  /** Where the picture sits inside the player. */
  videoRect: () => VideoRect | null;
}

type PictureMethodsFits<Player extends PictureMethods> = Player;

/** A method the player class stops having, or has in another shape, is named in a compile error here. */
export type PictureMethodsProof = PictureMethodsFits<NMVideoPlayer>;
