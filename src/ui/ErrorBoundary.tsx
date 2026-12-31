import { Component, type ReactNode } from 'react';

/** Keeps a crash from leaving a blank page. The game is saved after every step, so a reload is safe. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="crash" role="alert">
        <p>אוּפְּס! מַשֶּׁהוּ נִתְקַע. הַכֹּל שָׁמוּר.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          לְהַמְשִׁיךְ לְשַׂחֵק
        </button>
      </main>
    );
  }
}
