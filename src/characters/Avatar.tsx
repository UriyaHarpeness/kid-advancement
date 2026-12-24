import type { GameState } from '../domain/types';
import { characterOf } from './index';
import type { FigureProps } from './types';

type AvatarProps = { state: GameState; level?: number } & Omit<FigureProps, 'appearance' | 'equipped' | 'level'>;

/** Draws whichever companion is active. */
export function Avatar({ state, level = state.pet.level, ...rest }: AvatarProps) {
  const { Figure } = characterOf(state);
  return <Figure appearance={state.appearance} equipped={state.equipped} level={level} {...rest} />;
}
