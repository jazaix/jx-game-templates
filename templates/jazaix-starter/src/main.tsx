// THE GAME PAGE'S ENTRY (game.html). The boot error overlay first, so an import-time crash below still shows.
import { bootErrorOverlay } from '@jazaix/jx-sdk-react/boot-error-overlay-install';
import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { initJxLook, installJxMobilePage } from '@jazaix/jx-sdk-react';
import App from './App.tsx';
// Sizing, not styling: without a full-height root the canvas renders in a strip.
import './index.css';

// THE PAGE ON A PHONE: no double-tap zoom anywhere on the page, before anything renders.
installJxMobilePage();
// THE PLATFORM LOOK: frozen once for this page, before the Canvas exists (it patches the tone-mapping shader chunk,
// so it must run before any shader program is built).
initJxLook();

class OverlayBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error, info: { componentStack?: string }) {
    // The boundary has already unmounted the game: nothing is left to cover, so this always shows.
    bootErrorOverlay.fatal(`React render error: ${err.message}`, `${err.stack ?? ''}\n\n${info.componentStack ?? ''}`);
  }
  render() { return this.state.err ? null : this.props.children; }
}

// No strict-mode wrapper, on purpose: it double-invokes mount effects in development, and the local player builds its
// own physics world on mount, so a double mount means two worlds and a body that answers to whichever won.
createRoot(document.getElementById('root')!).render(
  <OverlayBoundary>
    <App />
  </OverlayBoundary>,
);
