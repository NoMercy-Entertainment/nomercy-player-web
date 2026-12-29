// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Makes the player's elements. Set `elementFactory` for another document or tagged nodes. */
export interface IElementFactory {
  create<K extends keyof HTMLElementTagNameMap>(type: K): HTMLElementTagNameMap[K];
  createSvg(): SVGSVGElement;
}
