// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  BaseEventMap,
  BasePlaylistItem,
  DrmConfig,
  IPlayer,
} from '../../types';
import { Plugin } from '../../core/plugin';
import { DrmError } from '../../errors';
import { ProtectedOutput } from './protected-output';

/** Options for the {@link DrmPlugin}. */
export type DrmOptions = DrmConfig | (Omit<DrmConfig, 'keySystem'> & {
  scheme: string;
  keySystem?: string;
});

/** Events emitted by the {@link DrmPlugin}. */
export interface DrmEvents {
  'key:error': { sessionId: string; error: Error };
  unsupported: { reason: string };
}

function keyConfiguration(keySystem: string): MediaKeySystemConfiguration {
  return {
    initDataTypes: keySystem.startsWith('com.apple.fps')
      ? ['skd']
      : ['cenc'],
    audioCapabilities: [{ contentType: 'audio/mp4;codecs="mp4a.40.2"' }],
    videoCapabilities: [{ contentType: 'video/mp4;codecs="avc1.42E01E"' }],
  };
}

/** Gets a license for each item with `drm`. A failure emits `key:error`; no EME emits `unsupported`. */
export class DrmPlugin<Item extends BasePlaylistItem = BasePlaylistItem>
  extends Plugin<IPlayer<BaseEventMap<Item>>, DrmOptions, DrmEvents> {
  static override readonly id: string = 'drm';
  static override readonly version: string = '2.0.0';
  static override readonly description: string = 'EME DRM coordination — Widevine / FairPlay / PlayReady with HDCP signaling';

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
    this.on('item', this.onItem);
  }

  private readonly onItem = ({ item }: BaseEventMap['item']): void => {
    this.leaveItem();

    if (!item || !('drm' in item)) return;

    const { drm } = item;

    if (!drm || typeof drm !== 'object') return;

    const system = 'keySystem' in drm && typeof drm.keySystem === 'string'
      ? drm.keySystem
      : this.opts?.keySystem ?? this.opts?.scheme;

    this.itemRequests = this.abortable();
    void this.tryHandshake(system, this.itemRequests.signal);
  };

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

  /** Fetches a license from the license server, signed by the request signer when there is one. */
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
    const sign = this.opts?.customSignRequest ?? this.opts?.signRequest;

    if (sign && typeof Request !== 'undefined') {
      const req = new Request(url, {
        method: 'POST',
        body: transformedChallenge,
      });
      const signed = await sign(req);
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

    return this.player.backend?.()?.mediaElement?.()?.mediaKeys ?? null;
  }

  private openSession(keys: MediaKeys, event: MediaEncryptedEvent, signal: AbortSignal): void {
    const { initData, initDataType } = event;

    if (!initData || signal.aborted) return;

    const request = `${initDataType}:${new Uint8Array(initData).join(',')}`;
    const session = this.output.open(keys, request);

    if (!session) return;

    const active = (): boolean => !signal.aborted && this.output.owns(request, session);

    const fail = (error: Error): void => {
      if (!active()) return;

      this.output.close(request);

      this.emit('key:error', {
        sessionId: session.sessionId,
        error: error instanceof Error
          ? error
          : new Error(String(error)),
      });
    };

    const onMessage = (message: Event): void => {
      if (!active()) return;

      if (!('message' in message) || !(message.message instanceof ArrayBuffer)) return;

      const exchange = this.exchangeLicense(session, message.message, active);

      void this.output.during(exchange, signal).catch(fail);
    };

    const onStatus = (): void => this.output.read(request, session);

    this.listen(session, 'message', onMessage, { signal });
    this.listen(session, 'keystatuseschange', onStatus, { signal });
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

    this.player.backend?.()?.stopSource?.(error);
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
      const element = this.player.backend?.()?.mediaElement?.();

      if (!element || signal.aborted) return;

      if (this.opts?.certificate !== undefined) {
        await this.installCertificate(keys, signal);
      }

      if (signal.aborted) return;

      await element.setMediaKeys(keys);

      if (signal.aborted) return;

      const onEncrypted = (event: MediaEncryptedEvent): void =>
        this.openSession(keys, event, signal);
      const onWaiting = (): void => this.output.waitForKey();

      this.listen(element, 'encrypted', onEncrypted, { signal });
      this.listen(element, 'waitingforkey', onWaiting, { signal });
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

/** Plugin alias for the {@link DrmPlugin}. Pass to `addPlugin(drmPlugin)`. */
export const drmPlugin = DrmPlugin;
