import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from './App';
import { ALL_CONTENT_ITEMS as RAW_ITEMS, formatPetText, getContent } from './content';
import { personalizeItem } from './content/personalize';
import { SHOP_CATALOG } from './content/shopCatalog';
import { applyShopItem } from './domain/shop';
import { createDefaultGameState } from './domain/defaults';
import { loadGameState, saveActiveAdventure, saveActiveSession, saveGameState } from './storage/storage';

/** The items as the default settings show them. */
const ALL_CONTENT_ITEMS = RAW_ITEMS.map((i) => personalizeItem(i, createDefaultGameState().settings));

/** Solves the picture task on screen, tapping its steps in order. */
function solveCurrentTask(): string {
  const prompt = document.querySelector('.question-prompt')?.textContent;
  const item = ALL_CONTENT_ITEMS.find(
    (i) => i.type === 'read_and_do' && formatPetText(i.question, 'קְפִיצִי') === prompt,
  );
  if (!item) throw new Error(`No task matches: ${prompt}`);
  const steps = item.sequence ?? item.options.filter((o) => o.isCorrect).map((o) => o.id);
  for (const id of steps) {
    const label = item.options.find((o) => o.id === id)!.text;
    fireEvent.click(screen.getByRole('button', { name: label }));
  }
  return item.id;
}

async function enterParentArea() {
  fireEvent.click(await screen.findByRole('button', { name: 'אזור הורים' }));
  const [a, b] = document.querySelector('.gate-sum')!.textContent!.split('×').map(Number);
  fireEvent.change(document.querySelector('#gate-input')!, { target: { value: String(a! * b!) } });
  fireEvent.click(screen.getByRole('button', { name: 'כניסה' }));
  // The dashboard loads lazily; wait until its tabs are on screen.
  await screen.findByRole('button', { name: 'שאלות' });
}

describe('read-and-do round', () => {
  beforeEach(async () => {
    saveActiveSession(null);
    const state = createDefaultGameState();
    state.settings.readingDelaySeconds = 0;
    state.settings.soundEnabled = false;
    state.pet.nameChosen = true;
    await saveGameState(state);
    // Always pick the first candidate: the worst case for repeating an item.
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('advances to a different task after every correct answer and ends the round', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /קְרָא וַעֲשֵׂה/ }));

    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      seen.push(solveCurrentTask());
      fireEvent.click(screen.getByRole('button', { name: 'הָלְאָה' }));
    }

    expect(new Set(seen).size).toBe(3);
    expect(screen.getByRole('button', { name: 'עוֹד סֶבֶב' })).toBeInTheDocument();
    // Three perfect answers: nine stars, and the stickers earned on the way.
    expect(screen.getByRole('img', { name: '9 כוכבים' })).toBeInTheDocument();
    expect(document.querySelectorAll('.new-sticker')).toHaveLength(2);
  });

  it('keeps the reward even if the child leaves without pressing next', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /קְרָא וַעֲשֵׂה/ }));
    solveCurrentTask();
    await waitFor(async () => expect((await loadGameState()).state.wallet.balance).toBe(15));
  });

  it('asks for a name on first launch and saves it', async () => {
    await saveGameState(createDefaultGameState());
    render(<App />);
    fireEvent.change(await screen.findByLabelText('שם הארנב'), { target: { value: 'פִּיצִי' } });
    fireEvent.click(screen.getByRole('button', { name: 'זֶה הַשֵּׁם!' }));
    await waitFor(async () => expect((await loadGameState()).state.pet.name).toBe('פִּיצִי'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('word games and the rabbit at home', () => {
  const only = async (id: string) => {
    saveActiveSession(null);
    const state = createDefaultGameState();
    state.settings.readingDelaySeconds = 0;
    state.settings.soundEnabled = false;
    state.settings.reviewedOnly = true;
    state.settings.reviewedQuestionIds = [id];
    state.pet.nameChosen = true;
    await saveGameState(state);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /מִשְׂחֲקֵי מִלִּים/ }));
    return ALL_CONTENT_ITEMS.find((i) => i.id === id)!;
  };
  const tap = (selector: string) => fireEvent.click(document.querySelector(selector)!);

  beforeEach(() => saveActiveSession(null));
  afterEach(cleanup);

  it('matches every word with its picture', async () => {
    const item = await only('g_match_mem');
    // A wrong pair is not accepted.
    tap('.match-words [data-option="map"]');
    tap('.match-pictures [data-option="key"]');
    expect(document.querySelectorAll('.match .right')).toHaveLength(0);
    for (const o of item.options) {
      expect(screen.queryByRole('button', { name: 'הָלְאָה' })).not.toBeInTheDocument();
      tap(`.match-pictures [data-option="${o.id}"]`);
      tap(`.match-words [data-option="${o.id}"]`);
    }
    expect(screen.getByRole('button', { name: 'הָלְאָה' })).toBeInTheDocument();
  });

  it('builds a sentence in order', async () => {
    const item = await only('g_order_bear');
    for (const o of item.options) fireEvent.click(screen.getByRole('button', { name: o.text }));
    expect(document.querySelector('.sentence:not(.sentence-room)')).toHaveTextContent('הַדֹּביָשֵׁןכָּלהַחֹרֶףבַּמְּעָרָה.');
    expect(screen.getByRole('button', { name: 'הָלְאָה' })).toBeInTheDocument();
  });

  it('does not move the screen when an answer is right', async () => {
    const item = await only('g_order_bear');
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    for (const o of item.options) fireEvent.click(screen.getByRole('button', { name: o.text }));
    expect(screen.getByRole('button', { name: 'הָלְאָה' })).toHaveFocus();
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
    focus.mockRestore();
  });

  it('opens riddle clues one by one, and another one after a mistake', async () => {
    await only('g_who_bat');
    const open = () => document.querySelectorAll('.clues li:not(.clue-closed)').length;
    expect(open()).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'עוֹד רֶמֶז' }));
    expect(open()).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'יַנְשׁוּף' }));
    expect(open()).toBe(3);
  });

  it('feeds the rabbit from the bowl', async () => {
    const state = createDefaultGameState();
    state.settings.soundEnabled = false;
    state.pet.nameChosen = true;
    await saveGameState(state);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'קערת אוכל: 2' }));
    fireEvent.click(screen.getByRole('button', { name: /גֶּזֶר טָרִי/ }));
    await waitFor(async () => expect((await loadGameState()).state.inventory.pantry.food_carrot).toBe(1));
  });

  it('stops buying a food once the pantry holds six of it', async () => {
    saveActiveSession(null);
    const state = createDefaultGameState();
    state.settings.soundEnabled = false;
    state.pet.nameChosen = true;
    state.wallet.ledger = [{ id: 't', ts: state.pet.lastPlayedAt, amount: 200, reason: 'test' }];
    state.inventory.pantry = { food_carrot: 6 };
    await saveGameState(state);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'חֲנוּת' }));
    const carrot = await screen.findByRole('button', { name: /גֶּזֶר טָרִי/ });
    expect(carrot).toBeDisabled();
    expect(carrot).toHaveTextContent('מָלֵא');
    fireEvent.click(carrot);
    await waitFor(async () => expect((await loadGameState()).state.wallet.balance).toBe(200));
    expect((await loadGameState()).state.inventory.pantry.food_carrot).toBe(6);
  });

  it('shows a gentle hunger hint, and feeding ends it', async () => {
    saveActiveSession(null);
    const state = createDefaultGameState();
    state.settings.soundEnabled = false;
    state.pet.nameChosen = true;
    state.pet.lastFedAt = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    state.inventory.pantry = { food_carrot: 2 };
    await saveGameState(state);
    render(<App />);
    expect(await screen.findByText(/מְקַרְקֶרֶת/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /רעב/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /קערת אוכל/ }));
    // The room bubble asks, and the food sheet repeats it.
    expect(screen.getAllByText(/מְקַרְקֶרֶת/)).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /גֶּזֶר טָרִי/ }));
    await waitFor(async () => expect((await loadGameState()).state.inventory.pantry.food_carrot).toBe(1));
    await waitFor(() => expect(screen.queryByText(/מְקַרְקֶרֶת/)).not.toBeInTheDocument(), { timeout: 4000 });
  });

  it('adds nikud at the caret when naming the rabbit', async () => {
    await saveGameState(createDefaultGameState());
    render(<App />);
    const input = (await screen.findByLabelText('שם הארנב')) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'גד' } });
    input.setSelectionRange(1, 1);
    fireEvent.click(screen.getByRole('button', { name: 'קמץ' }));
    expect(input.value).toBe('ג\u05B8ד');
  });

  const home = async () => {
    const state = createDefaultGameState();
    state.settings.soundEnabled = false;
    state.settings.readingDelaySeconds = 0;
    state.pet.nameChosen = true;
    await saveGameState(state);
    render(<App />);
  };

  it('rewards a new adventure ending once, and not when it is read again', async () => {
    await home();
    fireEvent.click(await screen.findByRole('button', { name: 'הַרְפַּתְקָה' }));
    fireEvent.click(await screen.findByRole('button', { name: /הַמְּעָרָה הַנּוֹצֶצֶת/ }));
    const walk = async () => {
      for (const label of ['לְהִכָּנֵס אֶל הָאוֹר', 'לָתֵת לוֹ מַיִם']) {
        const choice = screen.getByRole('button', { name: label });
        await waitFor(() => expect(choice).toBeEnabled());
        fireEvent.click(choice);
      }
    };
    await walk();
    expect(screen.getByText('סוֹף חָדָשׁ!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'דֶּרֶךְ אַחֶרֶת' }));
    await walk();
    expect(screen.getByText('סוֹף מֻכָּר')).toBeInTheDocument();
    await waitFor(async () => {
      const { state } = await loadGameState();
      expect(state.inventory.foundEndings).toEqual(['adv_cave/water']);
      expect(state.wallet.balance).toBe(20);
    });
  });

  it('plays the story that was chosen in the library, to its end', async () => {
    await home();
    fireEvent.click(await screen.findByRole('button', { name: 'סִפּוּרִים' }));
    fireEvent.click(await screen.findByRole('button', { name: /הֶעָנָן שֶׁהָלַךְ לְאִבּוּד/ }));
    for (const id of ['s_cloud_1', 's_cloud_2', 's_cloud_3', 's_cloud_4']) {
      const item = ALL_CONTENT_ITEMS.find((i) => i.id === id)!;
      expect(document.querySelector('.question-prompt')).toHaveTextContent(item.question);
      fireEvent.click(screen.getByRole('button', { name: item.options.find((o) => o.isCorrect)!.text }));
      fireEvent.click(screen.getByRole('button', { name: 'הָלְאָה' }));
    }
    expect(screen.getByRole('button', { name: 'עוֹד סֶבֶב' })).toBeInTheDocument();
  });

  it('shows known words without nikud, and brings it back on request', async () => {
    saveActiveSession(null);
    const state = createDefaultGameState();
    state.settings.readingDelaySeconds = 0;
    state.settings.soundEnabled = false;
    state.settings.nikud = 'advanced';
    state.settings.reviewedOnly = true;
    state.settings.reviewedQuestionIds = ['w_bear_honey'];
    state.pet.nameChosen = true;
    await saveGameState(state);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /קְרִיאָה וּשְׁאֵלָה/ }));
    const bare = () => document.querySelectorAll('.bare-word');
    const before = bare().length;
    expect(before).toBeGreaterThan(1);
    const id = bare()[0]!.textContent;
    fireEvent.click(bare()[0]!);
    expect(bare().length).toBeLessThan(before);
    expect([...bare()].map((w) => w.textContent)).not.toContain(id);
    fireEvent.click(screen.getByRole('button', { name: 'מִשְׁקְפֵי קֶסֶם' }));
    expect(bare()).toHaveLength(0);
  });

  it('uses the pet gender setting in stories', async () => {
    const state = createDefaultGameState();
    state.settings.soundEnabled = false;
    state.settings.readingDelaySeconds = 0;
    state.settings.petGender = 'female';
    state.pet.name = 'בֶּלָּה';
    state.pet.nameChosen = true;
    await saveGameState(state);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'סִפּוּרִים' }));
    fireEvent.click(await screen.findByRole('button', { name: /הֶעָנָן שֶׁהָלַךְ לְאִבּוּד/ }));
    expect(screen.getByText(/בֶּלָּה מָצְאָה/)).toBeInTheDocument();
  });

  it('resets the game after a confirmation, and keeps the parent settings', async () => {
    const state = createDefaultGameState();
    state.settings.soundEnabled = false;
    state.settings.fontScale = 1.2;
    state.settings.reviewedQuestionIds = ['g_who_bat'];
    state.pet = { ...state.pet, name: 'בֹּדֶק', xp: 95, nameChosen: true };
    state.wallet.ledger = [{ id: 't', ts: state.pet.lastPlayedAt, amount: 75, reason: 'test' }];
    state.inventory.foundEndings = ['adv_cave/water'];
    await saveGameState(state);
    render(<App />);
    await enterParentArea();
    fireEvent.click(screen.getByRole('button', { name: 'הגדרות' }));

    fireEvent.click(screen.getByRole('button', { name: 'איפוס' }));
    fireEvent.click(screen.getByRole('button', { name: 'ביטול' }));
    expect((await loadGameState()).state.pet.xp).toBe(95);

    fireEvent.click(screen.getByRole('button', { name: 'איפוס' }));
    fireEvent.click(screen.getByRole('button', { name: 'כן, לאפס' }));
    // The child is asked to name the new rabbit.
    expect(await screen.findByLabelText('שם הארנב')).toBeInTheDocument();
    await waitFor(async () => {
      const { state: next } = await loadGameState();
      expect(next.pet).toMatchObject({ xp: 0, nameChosen: false });
      expect(next.wallet.balance).toBe(0);
      expect(next.inventory.foundEndings).toEqual([]);
      expect(next.settings).toMatchObject({ fontScale: 1.2, reviewedQuestionIds: ['g_who_bat'] });
    });
  });
});

describe('parent area', () => {
  beforeEach(async () => {
    saveActiveSession(null);
    const state = createDefaultGameState();
    state.settings.soundEnabled = false;
    state.pet = { ...state.pet, name: 'בֹּדֶק', nameChosen: true };
    await saveGameState(state);
    render(<App />);
    await enterParentArea();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('says whether the backup code was copied', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('blocked'));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    fireEvent.click(screen.getByRole('button', { name: 'גיבוי' }));
    const copy = screen.getByRole('button', { name: 'העתקת קוד גיבוי' });
    fireEvent.click(copy);
    expect(await screen.findByText('קוד הגיבוי הועתק')).toBeInTheDocument();
    expect(JSON.parse(writeText.mock.calls[0]![0] as string).pet.name).toBe('בֹּדֶק');
    fireEvent.click(copy);
    expect(await screen.findByText(/הדפדפן לא אפשר להעתיק/)).toBeInTheDocument();
  });

  it('restores a backup file, and can take it back', async () => {
    const backup = createDefaultGameState();
    backup.pet = { ...backup.pet, name: 'גִּבּוּי', nameChosen: true };
    const file = new File([], 'backup.json');
    file.text = () => Promise.resolve(JSON.stringify(backup));
    fireEvent.click(screen.getByRole('button', { name: 'גיבוי' }));
    fireEvent.change(screen.getByLabelText('בחירת קובץ גיבוי'), { target: { files: [file] } });
    fireEvent.click(await screen.findByRole('button', { name: 'שחזור הגיבוי' }));
    expect(screen.getByText('הגיבוי שוחזר')).toBeInTheDocument();
    await waitFor(async () => expect((await loadGameState()).state.pet.name).toBe('גִּבּוּי'));
    fireEvent.click(screen.getByRole('button', { name: 'ביטול' }));
    await waitFor(async () => expect((await loadGameState()).state.pet.name).toBe('בֹּדֶק'));
  });

  it('finds a question, approves it, and can take it back', async () => {
    fireEvent.click(screen.getByRole('button', { name: 'שאלות' }));
    const rows = () => document.querySelectorAll('article').length;
    fireEvent.change(screen.getByLabelText('חיפוש בשאלות'), { target: { value: 'רכבת ינשוף' } });
    const found = rows();
    expect(found).toBeGreaterThan(0);
    expect(found).toBeLessThan(20);
    fireEvent.click(screen.getAllByRole('button', { name: 'אישור' })[0]!);
    expect(rows()).toBe(found - 1);
    fireEvent.click(screen.getByRole('button', { name: 'ביטול' }));
    expect(rows()).toBe(found);
    fireEvent.click(screen.getByRole('button', { name: 'ניקוי הסינון' }));
    expect(screen.getByText(`מוצגות ${getContent().length} מתוך ${getContent().length}`)).toBeInTheDocument();
    expect(rows()).toBe(30);
    fireEvent.click(screen.getByRole('button', { name: /הצגת עוד שאלות/ }));
    expect(rows()).toBe(60);
  });
});

it('keeps what the round collected after a reload', async () => {
  saveActiveSession(null);
  const state = createDefaultGameState();
  state.settings.readingDelaySeconds = 0;
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: /קְרָא וַעֲשֵׂה/ }));
  solveCurrentTask();
  fireEvent.click(screen.getByRole('button', { name: 'הָלְאָה' }));
  await waitFor(async () => expect((await loadGameState()).state.wallet.balance).toBe(15));
  cleanup();
  render(<App />);
  await waitFor(() => expect(document.querySelector('.question-prompt')).toBeInTheDocument());
  for (let i = 0; i < 2; i++) {
    solveCurrentTask();
    fireEvent.click(screen.getByRole('button', { name: 'הָלְאָה' }));
  }
  expect(screen.getByRole('img', { name: '9 כוכבים' })).toBeInTheDocument();
  cleanup();
});

it('collects finished stories and adventure endings in the personal book', async () => {
  saveActiveSession(null);
  const state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  state.inventory.unlockedStoryIds = ['story_forest_map'];
  state.inventory.foundEndings = ['adv_cave/water'];
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'סִפּוּרִים' }));
  fireEvent.click(screen.getByRole('button', { name: 'הַסֵּפֶר שֶׁלִּי' }));
  expect(screen.getByRole('button', { name: /הַמַּפָּה הַסּוֹדִית בַּיַּעַר/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /חָבֵר עִם אֵשׁ/ }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'הַבָּא' }));
  fireEvent.click(screen.getByRole('button', { name: 'הַבָּא' }));
  expect(screen.getByRole('button', { name: 'סוֹף' })).toBeInTheDocument();
  cleanup();
});

it('confirms a shop purchase with price and remaining coins', async () => {
  saveActiveSession(null);
  saveActiveAdventure(null);
  const state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  state.wallet.ledger = [{ id: 't', ts: state.pet.lastPlayedAt, amount: 50, reason: 'test' }];
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'חֲנוּת' }));
  fireEvent.click(screen.getByRole('button', { name: /תּוּת יַעַר/ }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByText('38')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'בִּטּוּל' }));
  expect((await loadGameState()).state.wallet.balance).toBe(50);
  fireEvent.click(screen.getByRole('button', { name: /תּוּת יַעַר/ }));
  fireEvent.click(screen.getByRole('button', { name: 'קְנִיָּה' }));
  await waitFor(async () => expect((await loadGameState()).state.wallet.balance).toBe(38));
  cleanup();
});

it('resumes an unfinished adventure after a reload', async () => {
  saveActiveSession(null);
  saveActiveAdventure(null);
  const state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.settings.readingDelaySeconds = 0;
  state.pet.nameChosen = true;
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'הַרְפַּתְקָה' }));
  fireEvent.click(await screen.findByRole('button', { name: /הַמְּעָרָה הַנּוֹצֶצֶת/ }));
  const choice = screen.getByRole('button', { name: 'לְהִכָּנֵס אֶל הָאוֹר' });
  await waitFor(() => expect(choice).toBeEnabled());
  fireEvent.click(choice);
  expect(screen.getByText(/קְרִיסְטָלִים/)).toBeInTheDocument();
  cleanup();
  render(<App />);
  expect(await screen.findByText(/קְרִיסְטָלִים/)).toBeInTheDocument();
  saveActiveAdventure(null);
  cleanup();
});

it('keeps the place in an adventure after closing it', async () => {
  saveActiveSession(null);
  saveActiveAdventure(null);
  const state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.settings.readingDelaySeconds = 0;
  state.pet.nameChosen = true;
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'הַרְפַּתְקָה' }));
  fireEvent.click(await screen.findByRole('button', { name: /הַמְּעָרָה הַנּוֹצֶצֶת/ }));
  const choice = screen.getByRole('button', { name: 'לְהִכָּנֵס אֶל הָאוֹר' });
  await waitFor(() => expect(choice).toBeEnabled());
  fireEvent.click(choice);
  await waitFor(async () => expect((await loadGameState()).state.progress.bookmarks).toHaveProperty('adv_cave'));
  // A closed and reopened game that only has the save, as after a restore from a backup.
  cleanup();
  saveActiveAdventure(null);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'הַרְפַּתְקָה' }));
  fireEvent.click(screen.getByRole('button', { name: /הַמְּעָרָה הַנּוֹצֶצֶת.*מַמְשִׁיכִים/ }));
  expect(screen.getByText(/קְרִיסְטָלִים/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'מֵהַהַתְחָלָה' }));
  expect(screen.getByRole('button', { name: 'לְהִכָּנֵס אֶל הָאוֹר' })).toBeInTheDocument();
  saveActiveAdventure(null);
  cleanup();
});

it('gives a bonus that waits for the child, and refunds a purchase', async () => {
  saveActiveSession(null);
  saveActiveAdventure(null);
  let state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  state.wallet = { balance: 200, ledger: [{ id: 't', ts: state.pet.lastPlayedAt, amount: 200, reason: 'test' }] };
  const hat = SHOP_CATALOG.find((i) => i.category === 'hat' && i.price <= 200)!;
  state = applyShopItem(state, hat);
  await saveGameState(state);
  render(<App />);
  await enterParentArea();
  expect(screen.getByRole('heading', { name: 'הרפתקאות' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'ארנק' }));
  fireEvent.click(screen.getByRole('button', { name: /^ביטול הקנייה של/ }));
  fireEvent.click(screen.getByRole('button', { name: 'בונוס של 20 מטבעות' }));
  await waitFor(async () => {
    const saved = (await loadGameState()).state;
    expect(saved.wallet.balance).toBe(220);
    expect(saved.inventory.ownedItems).not.toContain(hat.id);
  });
  cleanup();
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'תּוֹדָה!' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(async () => expect((await loadGameState()).state.inventory.giftCoins).toBe(0));
  cleanup();
});

it('shows the round summary after a reload between the last answer and the next button', async () => {
  saveActiveSession(null);
  saveActiveAdventure(null);
  const state = createDefaultGameState();
  state.settings.readingDelaySeconds = 0;
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: /קְרָא וַעֲשֵׂה/ }));
  const first = solveCurrentTask();
  await waitFor(async () => expect((await loadGameState()).state.attempts).toHaveLength(1));
  cleanup();
  render(<App />);
  // Goes straight to the second question, never back to the solved one.
  await waitFor(() => expect(screen.getByRole('img', { name: 'משימה 2 מתוך 3' })).toBeInTheDocument());
  expect(solveCurrentTask()).not.toBe(first);
  fireEvent.click(screen.getByRole('button', { name: 'הָלְאָה' }));
  solveCurrentTask();
  await waitFor(async () => expect((await loadGameState()).state.attempts).toHaveLength(3));
  cleanup();
  render(<App />);
  expect(await screen.findByRole('img', { name: '9 כוכבים' })).toBeInTheDocument();
  expect((await loadGameState()).state.wallet.balance).toBe(45);
  // The summary is shown once.
  cleanup();
  render(<App />);
  expect(await screen.findByRole('button', { name: 'אזור הורים' })).toBeInTheDocument();
  cleanup();
});

it('gives any sum as a bonus, and can take it back while it waits', async () => {
  saveActiveSession(null);
  const state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  await saveGameState(state);
  render(<App />);
  await enterParentArea();
  fireEvent.click(screen.getByRole('button', { name: 'ארנק' }));
  const input = screen.getByRole('textbox', { name: 'סכום אחר' });
  const add = screen.getByRole('button', { name: 'הוספה' });
  for (const bad of ['', '0', '1001', '-']) {
    fireEvent.change(input, { target: { value: bad } });
    expect(add).toBeDisabled();
  }
  fireEvent.change(input, { target: { value: '37' } });
  fireEvent.click(add);
  expect(input).toHaveValue('');
  await waitFor(async () => expect((await loadGameState()).state.wallet.balance).toBe(37));
  fireEvent.click(screen.getByRole('button', { name: 'ביטול בונוס של 37' }));
  await waitFor(async () => expect((await loadGameState()).state).toMatchObject({ wallet: { balance: 0 }, inventory: { giftCoins: 0 } }));
  cleanup();
});

it('opens a story whose only unread chapter was hidden by the parent', async () => {
  saveActiveSession(null);
  const state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  const parts = ALL_CONTENT_ITEMS.filter((i) => i.storyGroupId === 'story_forest_map');
  state.settings.hiddenQuestionIds = [parts.at(-1)!.id];
  for (const p of parts.slice(0, -1)) state.progress.done[p.id] = { times: 1, lastAt: '' };
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'סִפּוּרִים' }));
  fireEvent.click(screen.getByRole('button', { name: /הַמַּפָּה הַסּוֹדִית בַּיַּעַר/ }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  cleanup();
});

it('switches between companions and saves custom parent questions', async () => {
  saveActiveSession(null);
  const state = createDefaultGameState();
  state.settings.soundEnabled = false;
  state.pet.nameChosen = true;
  await saveGameState(state);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'עִצּוּב' }));
  fireEvent.click(await screen.findByRole('button', { name: 'כְּלַבְלַב' }));
  await waitFor(async () => expect((await loadGameState()).state.activeCharacter).toBe('puppy'));

  fireEvent.click(screen.getByRole('button', { name: 'הַבַּיִת' }));
  await enterParentArea();
  fireEvent.click(screen.getByRole('button', { name: 'שאלות' }));
  fireEvent.click(screen.getByRole('button', { name: 'הוספת שאלה' }));
  fireEvent.change(screen.getByLabelText('טקסט השאלה'), { target: { value: 'סַבָּא הֵבִיא עֻגָּה.' } });
  fireEvent.change(screen.getByLabelText('נוסח השאלה'), { target: { value: 'מִי הֵבִיא עֻגָּה?' } });
  fireEvent.change(screen.getByLabelText('התשובה הנכונה'), { target: { value: 'סַבָּא' } });
  fireEvent.change(screen.getByLabelText('תשובה לא נכונה 1'), { target: { value: 'סָבְתָא' } });
  fireEvent.change(screen.getByLabelText('תשובה לא נכונה 2'), { target: { value: 'דּוֹד' } });
  fireEvent.click(screen.getByRole('button', { name: 'שמירת שאלה' }));
  await waitFor(async () => expect((await loadGameState()).state.customQuestions).toHaveLength(1));
  cleanup();
});
