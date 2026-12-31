import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';
import { reloadOnStaleBuild } from './staleBuild';

it('shows a way back instead of a blank page', () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
  const Broken = () => {
    throw new Error('broken');
  };
  render(<ErrorBoundary><Broken /></ErrorBoundary>);
  expect(screen.getByRole('button', { name: 'לְהַמְשִׁיךְ לְשַׂחֵק' })).toBeTruthy();
  quiet.mockRestore();
});

it('reloads once for a stale build, without looping', () => {
  sessionStorage.clear();
  const reload = vi.fn();
  reloadOnStaleBuild(reload);
  window.dispatchEvent(new Event('vite:preloadError'));
  window.dispatchEvent(new Event('vite:preloadError'));
  expect(reload).toHaveBeenCalledTimes(1);
});
