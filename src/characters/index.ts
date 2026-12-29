import type { GameState } from '../domain/types';
import { inGender } from '../content/personalize';
import type { RabbitLine } from '../content/rabbitTalk';
import { dragon } from './dragon';
import { puppy } from './puppy';
import { rabbit } from './rabbit';
import type { CharacterDef } from './types';

/** Every companion in the game. A new one is a new definition in this list. */
export const CHARACTERS: CharacterDef[] = [rabbit, puppy, dragon];

/** The companion on screen. One that this version does not know shows the first. */
export function characterOf(state: Pick<GameState, 'activeCharacter' | 'settings'>): CharacterDef {
  const def = CHARACTERS.find((c) => c.id === state.activeCharacter) ?? CHARACTERS[0]!;
  const pet = (text: string) => inGender(text, state.settings.petGender);
  const line = (l: RabbitLine): RabbitLine => (typeof l === 'string' ? pet(l) : [pet(l[0]), pet(l[1])]);
  const { askName, namePlaceholder, grew, howItGrows, plain } = def.words;
  return {
    ...def,
    stageTitles: def.stageTitles.map(pet),
    words: { askName: pet(askName), namePlaceholder: pet(namePlaceholder), grew: pet(grew), howItGrows: pet(howItGrows), plain: pet(plain) },
    reactions: {
      pet: def.reactions.pet.map(pet),
      nose: def.reactions.nose.map(pet),
      ears: def.reactions.ears.map(pet),
    },
    lines: def.lines.map(line),
    momentLines: (now, hour) => def.momentLines(now, hour).map(line),
  };
}
