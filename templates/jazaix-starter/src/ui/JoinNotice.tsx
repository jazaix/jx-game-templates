// The one piece of game UI: what the page says when the room could not be joined. Everything else on screen is the
// platform's HUD. Plain words and a way out (HOME, where PLAY finds another room).
import { HOME_PATH } from '../shared/routes.ts';

export function JoinNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="bp-notice" role="alert" data-testid="join-notice">
      <span>{message}</span>
      <a href={HOME_PATH}>Back to home</a>
    </div>
  );
}
