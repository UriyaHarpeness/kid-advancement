const KEY = 'rabbit_reading_game_stale_reload';
const MIN_GAP_MS = 60_000;

/**
 * After a release, a page that is still open asks for screen files that no
 * longer exist. Loading the page again brings the new version. The time check
 * stops a reload loop when the file is missing for another reason.
 */
export function reloadOnStaleBuild(reload: () => void = () => window.location.reload()) {
  window.addEventListener('vite:preloadError', () => {
    try {
      const last = Number(sessionStorage.getItem(KEY) ?? 0);
      if (Date.now() - last < MIN_GAP_MS) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // Without storage there is no loop guard; the error screen has a button.
    }
    reload();
  });
}
