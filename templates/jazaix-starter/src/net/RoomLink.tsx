// THE ADDRESS BAR IS THE ROOM'S LINK. Once the client is in a room (the one a link named, or the one the engine
// picked for a quick join), the URL becomes /game?room=<id>: copy it to bring someone into the same room, and a reload
// comes back to it. replaceState only: no navigation, no history entry, no request.
//
// `started` is Play. Until then the link keeps the `from` of the platform page the player came through (the loading
// screen still reads it); from Play on the link is the room id alone (net/join.ts roomUrl).
import { useEffect } from 'react';
import { useJxState } from '@jazaix/jx-sdk-react';
import { roomUrl } from './join.ts';

export function RoomLink({ started }: { started: boolean }) {
  const { status, roomId } = useJxState() as { status: string; roomId: string | null };
  useEffect(() => {
    if (status !== 'connected' || !roomId) return;
    const next = roomUrl(roomId, window.location.search, window.location.pathname, started);
    if (next !== window.location.pathname + window.location.search) {
      try { window.history.replaceState(window.history.state, '', next + window.location.hash); } catch { /* no history: the link stays as it was */ }
    }
  }, [status, roomId, started]);
  return null;
}
