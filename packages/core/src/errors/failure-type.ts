// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** What kind of failure it was, for a log line. Never the message: that can carry an address. */
export function failureType(error: unknown): string {
  return error instanceof Error
    ? error.name
    : typeof error;
}
