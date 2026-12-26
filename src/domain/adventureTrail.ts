import { endingKey, pathTo, type Adventure } from '../content/adventures';
import type { GameState } from './types';

/** The pages read so far, up to and including `page`. */
function trailUpTo(state: GameState, adventure: Adventure, page: string): string[] {
  const trail = state.progress.trails[adventure.id];
  // Places saved before trails were kept have only their page.
  return trail?.at(-1) === page ? trail : pathTo(adventure, page);
}

/** Moves to the next page. An ending keeps the whole way to it for the child's own book. */
export function stepInAdventure(prev: GameState, adventure: Adventure, from: string, to: string): GameState {
  const trail = [...trailUpTo(prev, adventure, from), to];
  if (adventure.pages[to]?.ending) {
    const state = leaveAdventure(prev, adventure.id);
    const endingPaths = { ...prev.inventory.endingPaths, [endingKey(adventure.id, to)]: trail };
    return { ...state, inventory: { ...state.inventory, endingPaths } };
  }
  const { bookmarks, trails } = prev.progress;
  return {
    ...prev,
    progress: { ...prev.progress, bookmarks: { ...bookmarks, [adventure.id]: to }, trails: { ...trails, [adventure.id]: trail } },
  };
}

/** Forgets the place in an adventure, so it begins again. */
export function leaveAdventure(prev: GameState, id: string): GameState {
  const { [id]: _page, ...bookmarks } = prev.progress.bookmarks;
  const { [id]: _trail, ...trails } = prev.progress.trails;
  return { ...prev, progress: { ...prev.progress, bookmarks, trails } };
}

/** The way the child went, or the shortest one for an ending found before ways were kept. */
export function pagesToEnding(state: GameState, adventure: Adventure, ending: string): string[] {
  const saved = state.inventory.endingPaths[endingKey(adventure.id, ending)];
  const path = saved?.every((id) => adventure.pages[id]) ? saved : pathTo(adventure, ending);
  return path.map((id) => adventure.pages[id]!.text);
}
