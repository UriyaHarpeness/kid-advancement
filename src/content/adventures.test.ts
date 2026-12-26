import { describe, expect, it } from 'vitest';
import { ALL_ADVENTURES, endingKeys, getAdventures, pathTo } from './adventures';
import { checkHebrewNikud } from './validator';

describe('adventures', () => {
  it.each(ALL_ADVENTURES.map((a) => [a.id, a] as const))('%s: every page is reachable and leads to an ending', (_, adventure) => {
    const seen = new Set<string>();
    const queue = ['start'];
    while (queue.length > 0) {
      const id = queue.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const page = adventure.pages[id];
      expect(page, id).toBeDefined();
      // A page either ends the story or offers a real choice.
      expect(Boolean(page!.ending), id).toBe(!page!.choices);
      if (page!.choices) expect(page!.choices.length, id).toBeGreaterThanOrEqual(2);
      queue.push(...(page!.choices ?? []).map(([, to]) => to));
    }
    expect([...seen].sort()).toEqual(Object.keys(adventure.pages).sort());
    expect(endingKeys(adventure).length).toBeGreaterThanOrEqual(4);
  });

  it('has valid nikud everywhere', () => {
    const texts = ALL_ADVENTURES.flatMap((a) => [
      a.title,
      ...Object.values(a.pages).flatMap((p) => [p.text, p.ending?.title ?? '', ...(p.choices ?? []).map(([label]) => label)]),
    ]);
    expect(texts.flatMap(checkHebrewNikud)).toEqual([]);
  });

  it('leaves out trademarked characters when the home pack is off', () => {
    expect(getAdventures(false).some((a) => a.commercialPack)).toBe(false);
    expect(getAdventures(true)).toHaveLength(ALL_ADVENTURES.length);
  });

  it('reconstructs the pages from start to any discovered ending', () => {
    const cave = ALL_ADVENTURES.find((a) => a.id === 'adv_cave')!;
    const pages = pathTo(cave, 'water').map((id) => cave.pages[id]!);
    expect(pages).toHaveLength(3);
    expect(pages[0]).toBe(cave.pages.start);
    expect(pages.at(-1)?.ending?.title).toBe('חָבֵר עִם אֵשׁ');
    expect(pathTo(cave, 'missing')).toEqual([]);
  });
});
