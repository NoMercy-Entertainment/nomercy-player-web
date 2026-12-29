// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  AnyPlugin,
  ICueParser,
  IStreamFactory,
  Plugin,
  PluginCtorWithId,
} from '../index';
import type { playerCoreMethods } from './index';

/** What an app adds to the player. */
export interface PluginMethods {
  /** Add a plugin and give the player back, so calls chain. */
  addPlugin: <P extends AnyPlugin>(PluginClass: PluginCtorWithId & (new () => P), opts?: P['opts']) => this;
  /** Remove a plugin you added. */
  removePlugin: <P extends AnyPlugin>(PluginClass: PluginCtorWithId & (new () => P)) => void;
  /** Remove the plugin with this id. */
  removePluginById: (id: string) => void;
  /** The added plugin, or nothing. */
  getPlugin: <P extends object>(PluginClass: PluginCtorWithId & (new () => P)) => P | undefined;
  /** The plugin with this id, or nothing. */
  getPluginById: <P extends object = object>(id: string) => P | undefined;
  /** Every plugin of the player. */
  plugins: () => ReadonlyArray<Plugin>;
  /** Every plugin that is switched on. */
  enabledPlugins: () => ReadonlyArray<Plugin>;
  /** Add a way to open a stream. */
  registerStream: (factory: IStreamFactory, prepend?: boolean) => this;
  /** Remove the way to open a stream with this id. */
  unregisterStream: (id: string) => this;
  /** Add a reader for a subtitle or lyric format. */
  registerCueParser: (parser: ICueParser, prepend?: boolean) => void;
  /** Remove the reader with this id. */
  unregisterCueParser: (id: string) => void;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type PluginMethodsProof = NoneMissing<Exclude<keyof PluginMethods, Given<(typeof playerCoreMethods)[number]>>>;
