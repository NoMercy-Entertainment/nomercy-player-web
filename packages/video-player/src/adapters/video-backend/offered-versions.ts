// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceSwitched, SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsLevel } from './hls-variants';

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
  /** Every version that was open once: a closed level on screen still has its name. */
  private readonly _known = new Map<string, SourceVersion>();
  private _open: ReadonlyArray<SourceVersion> = [];
  private _isByLevel = false;

  constructor(
    private readonly _url: string,
    versions: ReadonlyArray<SourceVersion>,
  ) {
    this.open(versions);
  }

  /** The versions that may play now. */
  open(versions: ReadonlyArray<SourceVersion>): void {
    this._open = versions;

    versions.forEach((version) =>
      this._known.set(version.id, version));
  }

  /** `undefined` when the url holds several versions and nothing tells which one plays. */
  versionOf(level: HlsLevel | undefined): SourceVersion | undefined {
    const [chosen] = this._open;
    const isOnlyVersion = this._known.size === 1 || chosen?.variantUri === undefined;

    return this._named(level, [...this._known.values()]) ?? (isOnlyVersion
      ? chosen
      : undefined);
  }

  /** Levels are closed only when the playlist has the levels that the offer names. */
  match(levels: ReadonlyArray<HlsLevel>): void {
    const isWholePlaylist = this._open[0]?.variantUri === undefined;

    this._isByLevel = !isWholePlaylist && levels.some((level) =>
      this._named(level, this._open) !== undefined);
  }

  leavesOut(level: HlsLevel): boolean {
    return this._isByLevel && this._named(level, this._open) === undefined;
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

  private _named(
    level: HlsLevel | undefined,
    versions: ReadonlyArray<SourceVersion>,
  ): SourceVersion | undefined {
    const { uri } = level ?? {};

    if (uri === undefined)
      return undefined;

    return versions.find(({ variantUri }) =>
      variantUri !== undefined && isSameAddress(uri, variantUri, this._url));
  }
}
