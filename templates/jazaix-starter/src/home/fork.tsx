// FORK THIS GAME: the Jazaix Starter is published as a game people can play by link, so they can see what they get
// before they make their own. On its own home this block says how: the starter's source, and the one command that
// makes a new game from it. A game made from the starter has its own slug (src/shared/game.ts), so the block never
// shows there: delete this file and its line in main.tsx whenever you like.
import { game } from 'virtual:jx-game';
import './fork.css';

/** The slug of the published starter: the only game that shows this block. */
export const STARTER_SLUG = 'jazaix-starter';
/** The starter's source, in the public templates repository (Jazaix's own, on GitHub). */
export const STARTER_SOURCE = 'https://github.com/jazaix/jx-game-templates/tree/main/templates/jazaix-starter';
/** The command that makes a new game from the starter. */
export const STARTER_COMMAND = 'jx create mygame --from starter';

/** True for the published starter alone. Pure. */
export function isTheStarter(slug: string): boolean {
  return slug === STARTER_SLUG;
}

export function ForkThis() {
  return (
    <section className="bp-fork" aria-label="Fork this game" data-testid="fork-this-game">
      <h2 className="bp-fork-title">Make your own game from this one</h2>
      <p className="bp-fork-text">
        {/* the name is jx.json's (virtual:jx-game): no page code names the game */}
        This is {game.name}: a floor, a sky, a spawn pad, chat and a room script. Every new Jazaix game starts here.
      </p>
      <a className="bp-fork-link" href={STARTER_SOURCE} target="_blank" rel="noopener noreferrer">Fork this game</a>
      <code className="bp-fork-command">{STARTER_COMMAND}</code>
    </section>
  );
}
