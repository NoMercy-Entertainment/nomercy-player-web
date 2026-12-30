// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { NMVideoPlayer } from '../../index';
import type { VideoPlaylistItem } from '../../types';
import { DrmError, Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { ProtectedOutput } from './protected-output';

/** Options for the video {@link DrmPlugin}. */
export interface DrmOptions {
  /** EME key system identifier — `'com.widevine.alpha' | 'com.apple.fps' | 'com.microsoft.playready'` etc. */
  keySystem: string;
  /** License server URL. */
  licenseUrl: string;
  /** Service certificate for FairPlay (optional for Widevine/PlayReady). */
  certificate?: ArrayBuffer | string;
  /** Optional request signer for license calls (HMAC etc.). */
  customSignRequest?: (request: Request) => Request | Promise<Request>;
  /** Optional license request body transformer. */
  transformLicenseRequest?: (challenge: ArrayBuffer) => ArrayBuffer | Promise<ArrayBuffer>;
  /** Optional license response body transformer. */
  transformLicenseResponse?: (response: ArrayBuffer) => ArrayBuffer | Promise<ArrayBuffer>;
  /** Output protection requirements. */
  hdcpRequired?: 'type-0' | 'type-1' | 'none';
}

/** Events emitted by the video {@link DrmPlugin}. */
export interface DrmEvents {
  'key:error': { sessionId: string; error: Error };
  unsupported: { reason: string };
}

function keyConfiguration(keySystem: string): MediaKeySystemConfiguration {
  const fairPlay = keySystem.startsWith('com.apple.fps');

  return {
    initDataTypes: fairPlay
      ? ['skd']
      : ['cenc'],
    audioCapabilities: [{ contentType: 'audio/mp4;codecs="mp4a.40.2"' }],
    videoCapabilities: [{ contentType: 'video/mp4;codecs="avc1.42E01E"' }],
  };
}

/**
 * EME DRM coordination plugin. Handles license acquisition for Widevine /
 * FairPlay / PlayReady and routes HDCP / output-protection signals.
 *
 * On an item with `drm`, it creates MediaKeys, binds them to the video element
 * and answers each `encrypted` event with a license exchange. Failures emit
 * `key:error`. Without EME it emits `unsupported` and exits cleanly.
 */
export class DrmPlugin<T extends VideoPlaylistItem = VideoPlaylistItem> extends Plugin<NMVideoPlayer<T>, DrmOptions, DrmEvents> {
  static override readonly id: string = 'drm';
  static override readonly version: string = '2.0.0';
  static override readonly description: string = 'EME DRM coordination — Widevine / FairPlay / PlayReady with HDCP signalling';

  private supported = false;
  private itemRequests: AbortController | undefined;
  private readonly output = new ProtectedOutput(
    (session) => this.stopForScreen(session),
    ({ sessionId }, error) => this.emit('key:error', {
      sessionId,
      error,
    }),
  );

  /** Probes EME availability and wires the `current` listener to trigger the key-system handshake. */
  override use(): void {
    const nav: Navigator | undefined = typeof navigator !== 'undefined'
      ? navigator
      : undefined;

    if (!nav || typeof nav.requestMediaKeySystemAccess !== 'function') {
      this.emit('unsupported', { reason: 'requestMediaKeySystemAccess not available in this environment' });

      return;
    }

    this.supported = true;

    this.on('stop', this.leaveItem);

    this.on('item', (payload) => {
      const item = payload?.item;

      this.leaveItem();

      if (!item || !('drm' in item)) return;

      const { drm } = item;

      if (!drm || typeof drm !== 'object') return;

      const keySystem = 'keySystem' in drm && typeof drm.keySystem === 'string'
        ? drm.keySystem
        : this.opts?.keySystem;

      this.itemRequests = this.abortable();
      void this.tryHandshake(keySystem, this.itemRequests.signal);
    });
  }

  /** Resets EME support state on teardown. */
  override dispose(): void {
    this.supported = false;
    this.leaveItem();
  }

  private readonly leaveItem = (): void => {
    this.itemRequests?.abort();
    this.itemRequests = undefined;
    this.output.startItem();
  };

  /**
   * Fetch a license blob from the configured license server. Wraps the
   * request through `customSignRequest` when provided so callers can apply
   * HMAC / proprietary signing without subclassing.
   */
  async fetchLicense(challenge: ArrayBuffer): Promise<ArrayBuffer> {
    const url = this.opts?.licenseUrl;
    const signal = this.itemRequests?.signal;

    if (!url) {
      throw new DrmError({
        code: 'core:drm/license-url-missing',
        severity: 'error',
        scope: {
          kind: 'plugin',
          id: DrmPlugin.id,
        },
        message: 'DrmPlugin: licenseUrl is required.',
        suggestion: 'Pass `licenseUrl` to addPlugin(DrmPlugin, { licenseUrl: \'https://...\' }).',
      });
    }

    const transformedChallenge = this.opts?.transformLicenseRequest
      ? await this.opts.transformLicenseRequest(challenge)
      : challenge;

    // When customSignRequest is provided, build a Request, run it through
    // the signer, and forward the signer's URL + headers to the kit fetch
    // helper. License servers expect POST with the challenge as the body.
    if (this.opts?.customSignRequest && typeof Request !== 'undefined') {
      const req = new Request(url, {
        method: 'POST',
        body: transformedChallenge,
      });
      const signed = await this.opts.customSignRequest(req);
      const signedHeaders: Record<string, string> = {};

      signed.headers.forEach((value, name) => { signedHeaders[name] = value; });
      const buf = await this.fetch<ArrayBuffer>(signed.url, {
        responseType: 'arrayBuffer',
        method: 'POST',
        body: transformedChallenge,
        ...(signal && { signal }),
        headers: signedHeaders,
      });

      return this.opts?.transformLicenseResponse
        ? await this.opts.transformLicenseResponse(buf)
        : buf;
    }

    const buf = await this.fetch<ArrayBuffer>(url, {
      responseType: 'arrayBuffer',
      method: 'POST',
      body: transformedChallenge,
      ...(signal && { signal }),
    });

    return this.opts?.transformLicenseResponse
      ? await this.opts.transformLicenseResponse(buf)
      : buf;
  }

  /** Returns the backend's `mediaKeys` if EME is supported and bound. */
  mediaKeys(): MediaKeys | null {
    if (!this.supported)
      return null;

    const ve = this.player.videoElement;

    return ve?.mediaKeys ?? null;
  }

  private openSession(keys: MediaKeys, event: MediaEncryptedEvent, signal: AbortSignal): void {
    const { initData, initDataType } = event;

    if (!initData || signal.aborted) return;

    const id = `${initDataType}:${new Uint8Array(initData).join(',')}`;
    const session = this.output.open(keys, id);

    if (!session) return;

    const active = (): boolean => !signal.aborted && this.output.owns(id, session);

    const fail = (err: Error): void => {
      if (!active()) return;

      this.output.close(id);

      this.emit('key:error', {
        sessionId: session.sessionId,
        error: err instanceof Error
          ? err
          : new Error(String(err)),
      });
    };

    const request = (event: Event): void => {
      if (!active()) return;

      if (!('message' in event) || !(event.message instanceof ArrayBuffer)) return;

      const exchange = this.exchangeLicense(session, event.message, active);

      void this.output.during(exchange, signal).catch(fail);
    };

    const read = (): void => this.output.read(id, session);

    this.listen(session, 'message', request, { signal });
    this.listen(session, 'keystatuseschange', read, { signal });
    void session.generateRequest(initDataType, initData).catch(fail);
  }

  private stopForScreen({ sessionId }: MediaKeySession): void {
    const error = new DrmError({
      code: 'core:drm/output-not-protected',
      severity: 'error',
      scope: {
        kind: 'plugin',
        id: DrmPlugin.id,
      },
      message: 'DrmPlugin: the cable or screen does not allow protected video.',
      reason: 'screen_hdcp_missing',
    });

    this.emit('key:error', {
      sessionId,
      error,
    });

    this.player.backend().stopSource?.(error);
  }

  private async exchangeLicense(
    session: MediaKeySession,
    challenge: ArrayBuffer,
    active: () => boolean,
  ): Promise<void> {
    const license = await this.fetchLicense(challenge);

    if (!active()) return;

    if (license.byteLength === 0) {
      throw new DrmError({
        code: 'core:drm/license-empty',
        severity: 'error',
        scope: {
          kind: 'plugin',
          id: DrmPlugin.id,
        },
        message: 'DrmPlugin: the license server returned an empty license.',
      });
    }

    await session.update(license);
  }

  private async installCertificate(keys: MediaKeys, signal: AbortSignal): Promise<void> {
    const certificate = this.opts?.certificate;

    if (certificate === undefined) return;

    const bytes = typeof certificate === 'string'
      ? await this.fetch<ArrayBuffer>(certificate, {
          responseType: 'arrayBuffer',
          signal,
        })
      : certificate;

    if (signal.aborted) return;

    if (!await keys.setServerCertificate(bytes)) {
      throw new DrmError({
        code: 'core:drm/license-request-failed',
        severity: 'error',
        scope: {
          kind: 'plugin',
          id: DrmPlugin.id,
        },
        message: 'The key system refused the server certificate.',
      });
    }
  }

  private async tryHandshake(keySystem: string | undefined, signal: AbortSignal): Promise<void> {
    if (!this.supported || !keySystem) return;

    if (typeof navigator.requestMediaKeySystemAccess !== 'function') {
      this.emit('unsupported', {
        reason: 'requestMediaKeySystemAccess unavailable at handshake time',
      });

      return;
    }

    try {
      const config = keyConfiguration(keySystem);
      const access = await navigator.requestMediaKeySystemAccess(keySystem, [config]);

      if (signal.aborted) return;

      const keys = await access.createMediaKeys();
      const video = this.player.videoElement;

      if (!video || signal.aborted) return;

      if (this.opts?.certificate !== undefined) {
        await this.installCertificate(keys, signal);
      }

      if (signal.aborted) return;

      await video.setMediaKeys(keys);

      if (signal.aborted) return;

      const encrypted = (event: MediaEncryptedEvent): void => this.openSession(keys, event, signal);
      const waiting = (): void => this.output.waitForKey();

      this.listen(video, 'encrypted', encrypted, { signal });
      this.listen(video, 'waitingforkey', waiting, { signal });
    } catch (err) {
      if (signal.aborted) return;

      this.emit('key:error', {
        sessionId: 'init',
        error: err instanceof Error
          ? err
          : new Error(String(err)),
      });
    }
  }
}

/** Plugin alias for the video {@link DrmPlugin}. Pass to `addPlugin(drmPlugin)`. */
export const drmPlugin = DrmPlugin;
