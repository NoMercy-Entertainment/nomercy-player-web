// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendEventPayload } from './IVideoBackend';
import { hlsErrorCode, StreamError } from '@nomercy-entertainment/nomercy-player-core';

const CODEC_LABELS: Array<[RegExp, string]> = [
  [/avc1|h264/i, 'H.264'],
  [/hvc1|hev1|h265/i, 'H.265 (HEVC)'],
  [/av01/i, 'AV1'],
  [/vp09|vp9/i, 'VP9'],
  [/vp8/i, 'VP8'],
  [/mp4a\.40/i, 'AAC'],
  [/mp4a\.6b/i, 'MP3'],
  [/ac-3|ec-3/i, 'Dolby Audio'],
  [/opus/i, 'Opus'],
  [/flac/i, 'FLAC'],
];

export function humanCodec(raw: string): string {
  const parts = raw.split(',').map((segment) => segment.trim());
  const labels = parts.map((part) => {
    for (const [re, label] of CODEC_LABELS) {
      if (re.test(part))
        return label;
    }

    return part;
  });
  const unique = Array.from(new Set(labels));

  return unique.join(' + ');
}

export function hlsFatalError(failure: BackendEventPayload['stream:error']): StreamError {
  const {
    details,
    status,
    reason,
    part,
    rawCodec,
  } = failure;
  const context = {
    ...(status === undefined
      ? {}
      : { httpStatus: status }),
    ...(rawCodec
      ? { codec: humanCodec(rawCodec) }
      : {}),
  };

  return new StreamError({
    code: hlsErrorCode(details, reason, status),
    ...(part === undefined
      ? {}
      : { part }),
    severity: 'error',
    scope: {
      kind: 'stream',
      id: 'hls',
    },
    message: `HLS fatal: ${details}`,
    ...(Object.keys(context).length
      ? { context }
      : {}),
    ...(reason === undefined
      ? {}
      : { reason }),
  });
}
