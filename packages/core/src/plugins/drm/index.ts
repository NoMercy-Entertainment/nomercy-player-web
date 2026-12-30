// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BaseEventMap, BasePlaylistItem, IPlayer } from '../../types';
import { Plugin } from '../../core/plugin';
import { DrmError } from '../../errors';
import { ProtectedOutput } from './protected-output';

/** Options for the {@link DrmPlugin}. */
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

/** Events emitted by the {@link DrmPlugin}. */
export interface DrmEvents {
  'key:error': { sessionId: string; error: Error };
  unsupported: { reason: string };
}

export class DrmPlugin<Item extends BasePlaylistItem = BasePlaylistItem>
  extends Plugin<IPlayer<BaseEventMap<Item>>, DrmOptions, DrmEvents> {
  static override readonly id: string = 'drm';
  static override readonly version: string = '2.0.0';
  static override readonly description: string = 'EME DRM coordination — Widevine / FairPlay / PlayReady with HDCP signaling';

  private supported = false;
  private listening = false;
  /** The keys of the item that plays; the `encrypted` listener outlives an item. */
  private keys: MediaKeys | undefined;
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

    this.on('item', this.onItem);
  }

  private readonly onItem = ({ item }: BaseEventMap['item']): void => {
    this.output.startItem();

    if (!item || !('drm' in item)) return;

    const { drm } = item;

    if (!drm || typeof drm !== 'object') return;

    const system = 'keySystem' in drm && typeof drm.keySystem === 'string'
      ? drm.keySystem
      : this.opts?.keySystem;

    void this.tryHandshake(system);
  };

  /** Resets EME support state on teardown. */
  override dispose(): void {
    this.supported = false;
    this.listening = false;
    this.keys = undefined;
    this.output.startItem();
  }

  async fetchLicense(challenge: ArrayBuffer): Promise<ArrayBuffer> {
    const url = this.opts?.licenseUrl;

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
    });

    return this.opts?.transformLicenseResponse
      ? await this.opts.transformLicenseResponse(buf)
      : buf;
  }

  /** Returns the backend's `mediaKeys` if EME is supported and bound. */
  mediaKeys(): MediaKeys | null {
    if (!this.supported)
      return null;

    return this.player.backend?.()?.mediaElement?.()?.mediaKeys ?? null;
  }

  private openSession(keys: MediaKeys, event: MediaEncryptedEvent): void {
    if (!event.initData) return;

    const session = keys.createSession();

    this.output.open(session);

    const fail = (error: Error): void => {
      this.emit('key:error', {
        sessionId: session.sessionId,
        error: error instanceof Error
          ? error
          : new Error(String(error)),
      });
    };

    const onMessage = (event: Event): void => {
      if (!('message' in event) || !(event.message instanceof ArrayBuffer)) return;

      const exchange = this.exchangeLicense(session, event.message);

      void this.output.during(exchange).catch(fail);
    };

    const onStatus = () => this.output.read(session);

    this.listen(session, 'message', onMessage);
    this.listen(session, 'keystatuseschange', onStatus);
    void session.generateRequest(event.initDataType, event.initData).catch(fail);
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

    this.player.backend?.()?.stopSource?.(error);
  }

  private async exchangeLicense(session: MediaKeySession, challenge: ArrayBuffer): Promise<void> {
    const license = await this.fetchLicense(challenge);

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

  private readonly onEncrypted = (event: MediaEncryptedEvent): void => {
    if (this.keys) {
      this.openSession(this.keys, event);
    }
  };

  private readonly onWaiting = () => this.output.waitForKey();

  private async tryHandshake(keySystem: string | undefined): Promise<void> {
    if (!this.supported || !keySystem) return;

    const nav = navigator;

    if (typeof nav.requestMediaKeySystemAccess !== 'function') {
      this.emit('unsupported', {
        reason: 'requestMediaKeySystemAccess unavailable at handshake time',
      });

      return;
    }

    try {
      const config: MediaKeySystemConfiguration = {
        initDataTypes: keySystem.startsWith('com.apple.fps')
          ? ['skd']
          : ['cenc'],
        audioCapabilities: [{ contentType: 'audio/mp4;codecs="mp4a.40.2"' }],
        videoCapabilities: [{ contentType: 'video/mp4;codecs="avc1.42E01E"' }],
      };
      const access = await nav.requestMediaKeySystemAccess(keySystem, [config]);
      const keys = await access.createMediaKeys();
      const element = this.player.backend?.()?.mediaElement?.();

      if (!element) return;

      await element.setMediaKeys(keys);
      this.keys = keys;

      if (!this.listening) {
        this.listening = true;
        this.listen(element, 'encrypted', this.onEncrypted);
        this.listen(element, 'waitingforkey', this.onWaiting);
      }
    } catch (err) {
      this.emit('key:error', {
        sessionId: 'init',
        error: err instanceof Error
          ? err
          : new Error(String(err)),
      });
    }
  }
}

/** Plugin alias for the {@link DrmPlugin}. Pass to `addPlugin(drmPlugin)`. */
export const drmPlugin = DrmPlugin;
