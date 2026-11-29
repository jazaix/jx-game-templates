// HOME (index.html): the platform's 2D landing page, <JxGameHome>, with this game's name on it. The hero, "Playing as
// <name>" with the name box, PLAY (a quick join), the live counts and the room list with Join. (Its all-time board
// stays empty: this game records no scores.) It is not a lobby: nobody stands anywhere, and there is no canvas and no
// game connection on this page.
//
// LIGHT: the platform page comes from its own entry ('@jazaix/jx-sdk-react/game-home', never the main one), so no
// three.js, R3F or Rapier is in this page's chunk. The name picked here is the same stored name the game page reads, so /game never asks again.
import { createRoot } from 'react-dom/client';
import { setJxLaunchSeat } from '@jazaix/jx-sdk';
import { JxGameHome, installJxMobilePage } from '@jazaix/jx-sdk-react/game-home';
import { GAME_SLUG, GAME_TAGLINE, GAME_TITLE } from '../shared/game.ts';
import { GAME_PATH, gameHref } from '../shared/routes.ts';
import './home.css';

interface PageConfig { gameSlug?: string; portalUrl?: string; gameKey?: string; publicLobbyUrl?: string }
const cfg: PageConfig = (window as unknown as { __JX_CONFIG__?: PageConfig }).__JX_CONFIG__ ?? {};

/** PLAY and a room row's Join hand over a room and the seat held in it. The room goes in the link; the seat goes to
 *  the game page through the SDK (this tab's session storage), never through the URL. */
function playHref(ticket: { roomId: string | null; seat: string | null }): string {
  if (ticket.roomId && ticket.seat) setJxLaunchSeat(ticket.roomId, ticket.seat);
  return gameHref({ roomId: ticket.roomId, from: 'home' });
}

// THE PAGE ON A PHONE: no double-tap zoom; a zoomed page always snaps back. HOME scrolls.
installJxMobilePage();
createRoot(document.getElementById('home-root')!).render(
  <JxGameHome
    className="bp-home"
    gameId={cfg.gameSlug || GAME_SLUG}
    // No portalUrl in the config = the local portal beside this page (a dev default; a published host always has one).
    portalUrl={cfg.portalUrl || `${window.location.protocol}//${window.location.hostname}:3000`}
    engineUrl={cfg.publicLobbyUrl || undefined}
    gameKey={cfg.gameKey || undefined}
    title={GAME_TITLE.toUpperCase()}
    tagline={GAME_TAGLINE}
    playLabel="PLAY"
    playHref={playHref}
    prefetch={[GAME_PATH]}
    footer={<>{GAME_TITLE} is a Jazaix game. Every number here is live.</>}
  />,
);
