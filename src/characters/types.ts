import type { ComponentType } from 'react';
import type { RabbitLine } from '../content/rabbitTalk';
import type { Species } from '../content/personalize';
import type { EquippedItems, GameState, PetAppearance } from '../domain/types';

export type CharacterMood = 'idle' | 'reading' | 'happy' | 'eating' | 'sneeze' | 'petted';

export interface FigureProps {
  appearance: PetAppearance;
  equipped: EquippedItems;
  level: number;
  mood: CharacterMood;
  onPet?: () => void;
  onNoseTap?: () => void;
  onEarTap?: () => void;
}

type ColorKey = 'furColor' | 'secondaryColor' | 'innerEarColor' | 'eyeColor';
type ShapeKey = 'earStyle' | 'furPattern';

/** Everything that makes one companion different from another. */
export interface CharacterDef {
  /** Stored in the save, so it must never change. */
  id: string;
  Figure: ComponentType<FigureProps>;
  defaultName: string;
  suggestedNames: string[];
  defaultAppearance: PetAppearance;
  /** One title for each growth stage. Texts here may hold both genders, as `{male|female}`. */
  stageTitles: string[];
  /** Texts that name the kind of animal, so that grammar stays right. */
  words: {
    askName: string;
    namePlaceholder: string;
    grew: string;
    howItGrows: string;
    /** For the parent area and screen readers, without nikud. */
    plain: string;
  };
  /** On the button that chooses it. */
  label: string;
  /** Short reactions when the child taps the body, nose, or ears/horns. */
  reactions: {
    pet: string[];
    nose: string[];
    ears: string[];
  };
  /** How texts that were written about the rabbit name it. The rabbit itself needs none. */
  species?: Species;
  lines: RabbitLine[];
  momentLines: (state: GameState, hour: number) => RabbitLine[];
  colors: { key: ColorKey; label: string; colors: string[] }[];
  shapes: { key: ShapeKey; title: string; options: [id: string, label: string][] }[];
}
