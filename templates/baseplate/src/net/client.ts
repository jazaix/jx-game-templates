// THE PAGE'S ONE PLATFORM CLIENT. The config is /jx.config.js (window.__JX_CONFIG__), which the SDK read at load:
// the local key file in development, the platform's generated file on a published host.
import { createJxClient, getConfig, JX_PLAYER_SCHEMA } from '@jazaix/jx-sdk-core';
import { configureJxNetPrecision } from '@jazaix/jx-sdk-react';
import { NETWORK_PRECISION } from '../shared/network.ts';

// The game's wire precision (src/shared/network.ts), set before anything is sent.
configureJxNetPrecision(NETWORK_PRECISION);

let client: ReturnType<typeof createJxClient> | null = null;

/** The client, made on first use and shared by the provider, the join and the pose sender. */
export function getClient() {
  if (!client) {
    const cfg = getConfig();
    client = createJxClient({
      ...cfg,
      // No engineUrl in the config = the local engine beside this page (a dev default; a published host always has one).
      engineUrl: cfg.engineUrl || `https://${window.location.hostname}:4433`,
      // REQUIRED: without the player schema remote players never decode, and the room looks empty with no error.
      schema: [...JX_PLAYER_SCHEMA],
    });
  }
  return client;
}
