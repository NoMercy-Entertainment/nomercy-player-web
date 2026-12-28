// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsLevel, HlsLevelChoice } from './hls-variants';

/** A login token can sit in the query of a level, so only what `wanted` names must match. */
function isSameAddress(address: string, wanted: string, playlistUrl: string): boolean {
  const base = new URL(playlistUrl, globalThis.location?.href);
  const level = new URL(address, base);
  const version = new URL(wanted, base);

  return level.pathname === version.pathname && [...version.searchParams].every(([name, value]) =>
    level.searchParams.get(name) === value);
}

/** The versions of an offer that one url holds, the chosen one first, as levels of hls.js. */
export class OfferedVersions {
  /** The level of the chosen version; `undefined` when that version is the whole playlist. */
  chosenLevel: number | undefined;

  private _byLevel: ReadonlyArray<SourceVersion | undefined> = [];

  constructor(
    private readonly _url: string,
    private readonly _versions: ReadonlyArray<SourceVersion>,
  ) {}

  match(levels: ReadonlyArray<HlsLevel>): void {
    const [chosen] = this._versions;

    this._byLevel = levels.map(({ uri = '' }) =>
      this._versions.find(({ variantUri }) =>
        variantUri !== undefined && isSameAddress(uri, variantUri, this._url)));

    const index = this._byLevel.findIndex((version) => version && version === chosen);

    this.chosenLevel = index === -1
      ? undefined
      : index;
  }

  /** `undefined` when the url holds several versions and nothing tells which one plays. */
  versionOf(level: number): SourceVersion | undefined {
    const [chosen, ...others] = this._versions;
    const isWholePlaylist = others.length === 0 || chosen?.variantUri === undefined;
    const isOpening = level < 0 && this.chosenLevel !== undefined;

    return this._byLevel[level] ?? (isWholePlaylist || isOpening
      ? chosen
      : undefined);
  }

  /** The offer names other levels, but not this one: it was refused, or it failed here. */
  isClosed(level: number): boolean {
    return this.chosenLevel !== undefined && !this._byLevel[level];
  }

  /** hls.js goes to a level without errors when one fails, and the offer has its own next source. */
  keepOn(hls: HlsLevelChoice, loading: number): void {
    if (this.chosenLevel === undefined) return;

    hls.levels.forEach((level, index) => {
      if (index !== loading) {
        level.loadError = 1;
      }
    });
  }
}
