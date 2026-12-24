import { describe, expect, it } from 'vitest';
import { CHARACTERS, characterOf } from '../characters';
import { createDefaultGameState } from '../domain/defaults';
import type { ContentItem, GenderAddressing } from '../domain/types';
import { ALL_ADVENTURES } from './adventures';
import { ALL_CONTENT_ITEMS } from './index';
import { inGender, personalizeAdventure, personalizeItem } from './personalize';
import { STICKERS } from './stickers';
import { checkHebrewNikud, validateContentItems } from './validator';

const textsOf = (i: ContentItem) => [i.text, i.question, i.hintSentence ?? '', i.explanation ?? '', i.starter ?? '', ...(i.clues ?? []), ...i.options.map((o) => o.text)];

describe.each<GenderAddressing>(['male', 'female'])('texts for %s', (gender) => {
  const items = ALL_CONTENT_ITEMS.map((i) => personalizeItem(i, { petGender: gender, addressing: gender }));

  it('are valid, and leave nothing but the name to fill in', () => {
    const state = createDefaultGameState();
    state.settings.petGender = gender;
    const { stageTitles, words, lines } = characterOf(state);
    const others = [
      ...ALL_ADVENTURES.map((a) => personalizeAdventure(a, { petGender: gender })).flatMap((a) => Object.values(a.pages).flatMap((p) => [p.text, p.ending?.title ?? ''])),
      ...STICKERS.flatMap((s) => [inGender(s.title, gender), inGender(s.description, gender)]),
      ...stageTitles,
      ...lines.flat(),
    ];
    expect(validateContentItems(items)).toEqual([]);
    expect(others.flatMap(checkHebrewNikud)).toEqual([]);
    const all = [...items.flatMap(textsOf), ...others, ...Object.values(words)];
    expect(all.filter((t) => /[{}|]/.test(t.replaceAll('{name}', '')))).toEqual([]);
  });

  it('have a hint that can be highlighted', () => {
    const lost = items.filter((i) => i.hintSentence && !i.text.includes(i.hintSentence) && i.question !== i.hintSentence);
    expect(lost.map((i) => i.id)).toEqual([]);
  });
});

it('speaks to a girl in instructions, whatever the pet is', () => {
  const task = ALL_CONTENT_ITEMS.find((i) => i.id === 'd_snack')!;
  expect(personalizeItem(task, { petGender: 'male', addressing: 'female' }).question).toBe('תְּנִי לָאַרְנָב תּוּת.');
  expect(personalizeItem(task, { petGender: 'female', addressing: 'male' }).question).toBe('תֵּן לָאַרְנֶבֶת תּוּת.');
});

it('leaves the shared character definitions as they were', () => {
  characterOf(createDefaultGameState());
  expect(CHARACTERS[0]!.words.grew).toContain('|');
});
