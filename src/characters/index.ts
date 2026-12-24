import type { GameState } from '../domain/types';
import { rabbit } from './rabbit';
import type { CharacterDef } from './types';

/** Every companion in the game. A new one is a new definition in this list. */
export const CHARACTERS: CharacterDef[] = [rabbit];

/** The companion on screen. One that this version does not know shows the first. */
export function characterOf(state: Pick<GameState, 'activeCharacter'>): CharacterDef {
  return CHARACTERS.find((c) => c.id === state.activeCharacter) ?? CHARACTERS[0]!;
}
