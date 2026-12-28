// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceSwitched, SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsLevel } from './hls-variants';

interface HlsLevelList {
  levels: HlsLevel[];
  removeLevel: (index: number) => void;
}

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
  constructor(
    private readonly _url: string,
    private readonly _versions: ReadonlyArray<SourceVersion>,
  ) {}

  /** `undefined` when the url holds several versions and nothing tells which one plays. */
  versionOf(level: HlsLevel | undefined): SourceVersion | undefined {
    const [chosen, ...others] = this._versions;
    const isOnlyVersion = others.length === 0 || chosen?.variantUri === undefined;

    return this._named(level) ?? (isOnlyVersion
      ? chosen
      : undefined);
  }

  /** Takes the levels away that the offer leaves out, so hls.js can never go there. */
  keepOpen(hls: HlsLevelList): void {
    const isOpen = hls.levels.map((level) => this._named(level) !== undefined);
    const isWholePlaylist = this._versions[0]?.variantUri === undefined;

    if (isWholePlaylist || !isOpen.includes(true)) return;

    for (let i = isOpen.length - 1; i >= 0; i--) {
      if (!isOpen[i]) {
        hls.removeLevel(i);
      }
    }
  }

  /** The same change with the ids of the offer; `undefined` when the version stays the same. */
  withVersionIds(
    { from, to, ...change }: SourceSwitched,
    levels: ReadonlyArray<HlsLevel>,
  ): SourceSwitched | undefined {
    const old = this.versionOf(levels[Number(from)]);
    const next = this.versionOf(levels[Number(to)]);

    return old && next && old !== next
      ? {
          ...change,
          from: old.id,
          to: next.id,
          ...(next.fileId === undefined
            ? {}
            : { fileId: next.fileId }),
        }
      : undefined;
  }

  private _named(level: HlsLevel | undefined): SourceVersion | undefined {
    const { uri } = level ?? {};

    if (uri === undefined)
      return undefined;

    return this._versions.find(({ variantUri }) =>
      variantUri !== undefined && isSameAddress(uri, variantUri, this._url));
  }
}
