import { expect, it } from 'vitest';
import type { Adventure } from '../content/adventures';
import { createDefaultGameState } from './defaults';
import { leaveAdventure, pagesToEnding, stepInAdventure } from './adventureTrail';

const page = (text: string, ...to: string[]) => ({ text, choices: to.map((t) => [t, t]) });
const adventure = {
  id: 'adv',
  pages: { start: page('0', 'end', 'long'), long: page('1', 'end', 'other'), other: page('2', 'end'), end: { text: '3', ending: { title: 'x', art: 'star' } } },
} as unknown as Adventure;

it('keeps the way the child really went, not the shortest one', () => {
  let state = createDefaultGameState();
  expect(pagesToEnding(state, adventure, 'end')).toEqual(['0', '3']);
  state = stepInAdventure(state, adventure, 'start', 'long');
  state = stepInAdventure(state, adventure, 'long', 'other');
  expect(state.progress.bookmarks).toEqual({ adv: 'other' });
  state = stepInAdventure(state, adventure, 'other', 'end');
  expect(state.progress).toMatchObject({ bookmarks: {}, trails: {} });
  expect(pagesToEnding(state, adventure, 'end')).toEqual(['0', '1', '2', '3']);
});

it('continues a place that was saved without its way, and starts over cleanly', () => {
  let state = createDefaultGameState();
  state.progress.bookmarks = { adv: 'long' };
  state = stepInAdventure(state, adventure, 'long', 'other');
  expect(state.progress.trails.adv).toEqual(['start', 'long', 'other']);
  state = stepInAdventure(leaveAdventure(state, 'adv'), adventure, 'start', 'end');
  expect(pagesToEnding(state, adventure, 'end')).toEqual(['0', '3']);
});
