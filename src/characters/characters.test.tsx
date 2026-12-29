import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { SHOP_CATALOG } from '../content/shopCatalog';
import { ALL_ADVENTURES } from '../content/adventures';
import { ALL_CONTENT_ITEMS } from '../content';
import { personalizeAdventure, personalizeItem } from '../content/personalize';
import { checkHebrewNikud } from '../content/validator';
import { characterGender, createDefaultGameState, setCharacterGender, switchCharacter } from '../domain/defaults';
import { applyShopItem } from '../domain/shop';
import { Avatar } from './Avatar';
import { CHARACTERS } from './index';

afterEach(cleanup);

/** Ids that React makes for gradients differ between renders. */
const draw = (state: ReturnType<typeof createDefaultGameState>, level = 3) => {
  const { container } = render(<Avatar state={state} level={level} mood="idle" />);
  return container.innerHTML.replace(/(id="|url\(#)[^")]+/g, '');
};

describe.each(CHARACTERS.map((c) => [c.id, c] as const))('%s', (_, character) => {
  const start = switchCharacter(createDefaultGameState(), character);
  start.wallet = { balance: 9999, ledger: [{ id: 't', ts: '', amount: 9999, reason: '' }] };

  it.each(SHOP_CATALOG.filter((i) => ['hat', 'face', 'body', 'hand'].includes(i.category)).map((i) => [i.id, i] as const))('shows %s when it is worn', (_id, item) => {
    expect(draw(applyShopItem(start, item))).not.toBe(draw(start));
  });

  it('looks different at every stage, except the second and third', () => {
    const looks = [1, 2, 4, 5, 6, 7, 8].map((level) => draw(start, level));
    expect(new Set(looks).size).toBe(looks.length);
  });

  it('is never called a rabbit unless it is one, with valid nikud', () => {
    for (const petGender of ['male', 'female'] as const) {
      const genders = { petGender, addressing: 'male' as const };
      const items = ALL_CONTENT_ITEMS.map((i) => personalizeItem(i, genders, character.species));
      const pages = ALL_ADVENTURES.flatMap((a) => Object.values(personalizeAdventure(a, genders, character.species).pages));
      const texts = [...items.flatMap((i) => [i.text, i.question, ...i.options.map((o) => o.text)]), ...pages.map((p) => p.text)];
      expect(texts.flatMap(checkHebrewNikud)).toEqual([]);
      const give = items.find((i) => i.id === 't_cold_neck')!.question.normalize('NFC');
      expect(give.includes('אַרְנ'.normalize('NFC'))).toBe(character.id === 'rabbit');
    }
  });
});

it('keeps growth, name, look and gender of each companion apart', () => {
  const [rabbit, puppy, dragon] = CHARACTERS as [typeof CHARACTERS[0], typeof CHARACTERS[0], typeof CHARACTERS[0]];
  let state = createDefaultGameState();
  state.pet = { ...state.pet, name: 'א', xp: 300 };
  state = setCharacterGender(state, rabbit, 'female');
  state = setCharacterGender(state, dragon, 'male');
  expect(characterGender(state, rabbit.id)).toBe('female');
  expect(characterGender(state, dragon.id)).toBe('male');
  state = switchCharacter(state, dragon);
  expect(state.pet.xp).toBe(0);
  expect(state.settings.petGender).toBe('male');
  state.pet = { ...state.pet, name: 'ב', xp: 70 };
  state = switchCharacter(switchCharacter(state, puppy), rabbit);
  expect(state).toMatchObject({ pet: { name: 'א', xp: 300 }, settings: { petGender: 'female' } });
  state = switchCharacter(state, dragon);
  expect(state).toMatchObject({ pet: { name: 'ב', xp: 70 }, settings: { petGender: 'male' } });
});
