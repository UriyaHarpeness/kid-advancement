import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActivityMode, ContentItem, GameState, RoundSoFar } from './domain/types';
import { dayOf } from './domain/day';
import { createDefaultGameState, setCharacterGender, switchCharacter } from './domain/defaults';
import { leaveAdventure, stepInAdventure } from './domain/adventureTrail';
import { applyShopItem, canBuy, giveBonus, refundPurchase, undoBonus } from './domain/shop';
import { recordTransaction } from './domain/wallet';
import { knownWords, recordWords } from './domain/wordProgress';
import { computeLevel, getAllowedItems, markDone, selectNextItem, updateReviewQueue } from './domain/progression';
import { loadActiveAdventure, loadActiveSession, loadGameState, saveActiveAdventure, saveActiveSession, saveGameState, type ActiveAdventure } from './storage/storage';
import { getContent, getStoryGroups } from './content';
import { getAdventures } from './content/adventures';
import { inGender, personalizeAdventure, personalizeItem } from './content/personalize';
import { awardStickers, STICKERS } from './content/stickers';
import type { ShopItem } from './content/shopCatalog';
import type { CharacterMood } from './characters/types';
import { characterOf } from './characters';
import { ReadingSessionView, type CompletedItem } from './features/reading/ReadingSessionView';
import { AdventureView, ENDING_COINS } from './features/adventure/AdventureView';
import { RoomView } from './features/room/RoomView';
import { FoodSheet, GrowthSheet, NameSheet } from './features/room/sheets';
import { LibraryView } from './features/library/LibraryView';
import { CustomizeView } from './features/customize/CustomizeView';
import { ShopView } from './features/shop/ShopView';
import { StickersView, type CollectionTab } from './features/stickers/StickersView';
import { ParentGate } from './features/parent/ParentGate';
import { ParentDashboard } from './features/parent/ParentDashboard';
import { Avatar } from './characters/Avatar';
import { Icon, type IconName } from './ui/Icon';
import { Coin, Sheet } from './ui/widgets';
import { Art, type ArtName } from './ui/Art';
import { useScrollReset } from './ui/useScrollReset';
import { Notice, useNotice } from './ui/Notice';
import { Confetti } from './ui/Confetti';
import { playSound, type SoundKind } from './audio/soundEngine';

type Tab = 'room' | 'shop' | 'library' | 'stickers' | 'customize';
type Screen = Tab | 'reading' | 'adventure' | 'round_done' | 'parent_gate' | 'parent_dashboard';

interface Round {
  mode: ActivityMode;
  /** The chosen story, when the round is a story. */
  storyId: string | null;
  item: ContentItem;
  index: number;
  target: number;
  soFar: RoundSoFar;
}

const ROUND_TARGET = 3;

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'room', label: 'הַבַּיִת', icon: 'home' },
  { id: 'library', label: 'סִפּוּרִים', icon: 'book' },
  { id: 'shop', label: 'חֲנוּת', icon: 'shop' },
  { id: 'customize', label: 'עִצּוּב', icon: 'brush' },
  { id: 'stickers', label: 'מַדְבֵּקוֹת', icon: 'star' },
];

const CATALOG = getContent();
const ADVENTURES = getAdventures();
const withItem = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

function applyCompletedItem(prev: GameState, result: CompletedItem, items: ContentItem[]): GameState {
  const { attempt } = result;
  const xp = prev.pet.xp + result.xp;
  const attempts = [...prev.attempts, attempt];
  const done = markDone(prev.progress.done, attempt.questionId, attempt.ts);
  const streak = prev.progress.streak + 1;
  const daily =
    prev.progress.dailyMission.date === dayOf()
      ? prev.progress.dailyMission
      : { date: dayOf(), completed: 0, target: 3, claimed: false };

  let { unlockedStoryIds } = prev.inventory;
  const story = getStoryGroups(items).find((s) => s.id === result.storyGroupId);
  // A chapter that the parent hid cannot be read, so it does not hold the story back.
  const allowed = new Set(getAllowedItems(items, prev.settings).map((i) => i.id));
  if (story?.parts.every((p) => done[p.id] || !allowed.has(p.id))) {
    unlockedStoryIds = withItem(unlockedStoryIds, story.id);
  }

  return {
    ...prev,
    pet: {
      ...prev.pet,
      xp,
      level: computeLevel(xp).level,
      lastPlayedAt: attempt.ts,
    },
    wallet: recordTransaction(prev.wallet, {
      id: `tx_${attempt.id}`,
      ts: attempt.ts,
      amount: result.coins,
      reason: `השלמת שאלה: ${attempt.questionId}`,
    }),
    inventory: { ...prev.inventory, unlockedStoryIds },
    progress: {
      ...prev.progress,
      done,
      words: recordWords(prev.progress.words, result.item, { ...result, day: dayOf() }),
      dailyMission: { ...daily, completed: daily.completed + 1 },
      streak,
      reviewQueue: updateReviewQueue(prev.progress.reviewQueue, attempt.skill, attempt.firstTryCorrect),
    },
    attempts,
  };
}

/** Only a new ending is rewarded, so rereading stays free of pressure. */
function applyEnding(prev: GameState, key: string): GameState {
  if (prev.inventory.foundEndings.includes(key)) return prev;
  const xp = prev.pet.xp + 15;
  const ts = new Date().toISOString();
  const { dailyMission } = prev.progress;
  const daily = dailyMission.date === dayOf() ? dailyMission : { date: dayOf(), completed: 0, target: 3, claimed: false };
  return {
    ...prev,
    pet: { ...prev.pet, xp, level: computeLevel(xp).level, lastPlayedAt: ts },
    wallet: recordTransaction(prev.wallet, { id: `tx_end_${key}`, ts, amount: ENDING_COINS, reason: `סוף חדש בהרפתקה: ${key}` }),
    inventory: { ...prev.inventory, foundEndings: [...prev.inventory.foundEndings, key] },
    progress: { ...prev.progress, dailyMission: { ...daily, completed: daily.completed + 1 } },
  };
}

function applyFeeding(prev: GameState, item: ShopItem): GameState {
  const left = (prev.inventory.pantry[item.id] ?? 0) - 1;
  if (left < 0) return prev;
  return {
    ...prev,
    pet: {
      ...prev.pet,
      lastFedAt: new Date().toISOString(),
    },
    inventory: { ...prev.inventory, pantry: { ...prev.inventory.pantry, [item.id]: left } },
  };
}

/** The next question of the round, or its end when enough was solved or nothing new is left. */
function advanceRound(round: Round, items: ContentItem[], state: GameState): { round: Round; over: boolean } {
  const index = round.index + 1;
  const item = index < round.target ? selectNextItem(items, state, round.mode, round.storyId) : null;
  return item ? { round: { ...round, item, index }, over: false } : { round: { ...round, target: index }, over: true };
}

const newRound = (state: GameState): RoundSoFar => ({
  coins: 0,
  stars: 0,
  levelUp: false,
  stickersBefore: state.inventory.unlockedStickers,
  wordsBefore: knownWords(state.progress.words),
});

export function App() {
  const [state, setState] = useState<GameState>(() => createDefaultGameState());
  // Always the latest state, so choosing the next item never uses stale answers.
  const stateRef = useRef(state);
  const { petGender, addressing } = state.settings;
  const { species } = characterOf(state);
  const allItems = useMemo(
    () => [...CATALOG, ...state.customQuestions].map((i) => personalizeItem(i, { petGender, addressing }, species)),
    [petGender, addressing, species, state.customQuestions],
  );
  const adventures = useMemo(() => ADVENTURES.map((a) => personalizeAdventure(a, { petGender }, species)), [petGender, species]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState<Screen>('room');
  const [round, setRound] = useState<Round | null>(null);
  const [savedAdventure, setSavedAdventure] = useState<ActiveAdventure | null>(null);
  const [sheet, setSheet] = useState<'name' | 'growth' | 'food' | 'daily_won' | 'daily_info' | null>(null);
  const [feeding, setFeeding] = useState<ArtName | null>(null);
  const [collectionTab, setCollectionTab] = useState<CollectionTab>('stickers');
  const { notice, notify, clear: clearNotice } = useNotice();
  const screenRef = useRef<HTMLDivElement>(null);
  useScrollReset(screenRef, `${screen}/${round?.item.id}`);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [toast, setToast] = useState<string | null>(null);
  const moodTimer = useRef<number | undefined>(undefined);
  const feedTimer = useRef<number | undefined>(undefined);

  const update = useCallback((change: (prev: GameState) => GameState) => {
    const next = awardStickers(change(stateRef.current));
    stateRef.current = next;
    setState(next);
    void saveGameState(next).then((res) => setStorageWarning(res.storageWarning));
  }, []);

  useEffect(() => {
    let active = true;
    void loadGameState().then(({ state: loaded, storageWarning: warning }) => {
      if (!active) return;
      stateRef.current = loaded;
      setState(loaded);
      setStorageWarning(warning);
      // Return to the open question after a rotation or a reload.
      const saved = loadActiveSession();
      const raw = saved && [...CATALOG, ...loaded.customQuestions].find((i) => i.id === saved.questionId);
      if (saved && raw) {
        const item = personalizeItem(raw, loaded.settings, characterOf(loaded).species);
        const open: Round = {
          mode: saved.mode ?? 'mixed',
          storyId: saved.mode === 'story' ? (item.storyGroupId ?? null) : null,
          item,
          index: saved.roundIndex ?? 0,
          target: saved.roundTarget ?? ROUND_TARGET,
          soFar: saved.soFar ?? newRound(loaded),
        };
        // Closed between the answer and the next question.
        const next = saved.solved
          ? advanceRound(open, [...CATALOG, ...loaded.customQuestions].map((i) => personalizeItem(i, loaded.settings, characterOf(loaded).species)), loaded)
          : { round: open, over: false };
        if (next.over) saveActiveSession(null);
        setRound(next.round);
        setScreen(next.over ? 'round_done' : 'reading');
      } else {
        const adv = loadActiveAdventure();
        const foundAdv = adv && ADVENTURES.find((a) => a.id === adv.adventureId);
        if (!loaded.settings.reviewedOnly && adv && foundAdv && foundAdv.pages[adv.pageId] && !foundAdv.pages[adv.pageId]?.ending) {
          setSavedAdventure(adv);
          setScreen('adventure');
        }
      }
      setLoading(false);
      // Asks the browser not to clear the save when space runs low.
      void navigator.storage?.persist?.().catch(() => undefined);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(moodTimer.current);
      window.clearTimeout(feedTimer.current);
    },
    [],
  );

  const toChild = (text: string) => inGender(text, addressing);
  const sound = (kind: Parameters<typeof playSound>[0]) => playSound(kind, stateRef.current.settings.soundEnabled);

  function react(nextMood: CharacterMood, message: string, kind?: SoundKind) {
    sound(kind ?? (nextMood === 'sneeze' ? 'sneeze' : nextMood === 'eating' ? 'eat' : 'click'));
    setMood(nextMood);
    setToast(message);
    window.clearTimeout(moodTimer.current);
    moodTimer.current = window.setTimeout(() => {
      setMood('idle');
      setToast(null);
    }, 1800);
  }

  function openCollection(tab: CollectionTab) {
    setCollectionTab(tab);
    setScreen('stickers');
  }

  function startRound(mode: ActivityMode, storyId?: string) {
    const item = selectNextItem(allItems, stateRef.current, mode, storyId);
    if (!item) {
      setScreen('room');
      react('idle', 'אֵין כָּאן מְשִׂימוֹת חֲדָשׁוֹת כָּרֶגַע');
      return;
    }
    saveActiveSession(null);
    let target = ROUND_TARGET;
    if (mode === 'story') {
      // A story round runs to the end of the story.
      const parts = getStoryGroups(getAllowedItems(allItems, stateRef.current.settings)).find((s) => s.id === item.storyGroupId)?.parts ?? [];
      target = Math.max(1, parts.length - parts.findIndex((p) => p.id === item.id));
    }
    setRound({
      mode,
      storyId: mode === 'story' ? (item.storyGroupId ?? null) : null,
      item,
      index: 0,
      target,
      soFar: newRound(stateRef.current),
    });
    setScreen('reading');
  }

  function handleSolved(result: CompletedItem) {
    const before = computeLevel(stateRef.current.pet.xp).level;
    update((prev) => applyCompletedItem(prev, result, allItems));
    const grew = computeLevel(stateRef.current.pet.xp).level > before;
    if (!round) return;
    const soFar: RoundSoFar = {
      ...round.soFar,
      coins: round.soFar.coins + result.coins,
      stars: round.soFar.stars + result.stars,
      levelUp: round.soFar.levelUp || grew,
    };
    setRound({ ...round, soFar });
    // Kept until the next question opens, so a reload here does not lose the round.
    const open = loadActiveSession();
    saveActiveSession(open && { ...open, solved: true, soFar });
  }

  function handleNext() {
    if (!round) return;
    const next = advanceRound(round, allItems, stateRef.current);
    setRound(next.round);
    if (!next.over) return;
    saveActiveSession(null);
    setScreen('round_done');
    sound(round.soFar.levelUp ? 'levelUp' : 'success');
  }

  function handleShop(item: ShopItem) {
    const buying = canBuy(stateRef.current, item);
    update((prev) => applyShopItem(prev, item));
    sound(buying ? 'success' : 'click');
  }

  function feed(item: ShopItem) {
    setSheet(null);
    if (feedTimer.current !== undefined) return;
    update((prev) => applyFeeding(prev, item));
    setFeeding(item.art);
    // The rabbit starts chewing when the food reaches its mouth.
    feedTimer.current = window.setTimeout(() => {
      feedTimer.current = undefined;
      setFeeding(null);
      react('eating', 'יָאמִי!');
    }, 750);
  }

  function claimDaily() {
    const daily = stateRef.current.progress.dailyMission;
    const isToday = daily.date === dayOf();
    if (!isToday || daily.claimed || daily.completed < daily.target) {
      sound('click');
      setSheet('daily_info');
      return;
    }
    update((prev) => ({
      ...prev,
      wallet: recordTransaction(prev.wallet, {
        id: `tx_daily_${daily.date}`, ts: new Date().toISOString(), amount: 20, reason: 'תיבת משימה יומית',
      }),
      progress: { ...prev.progress, dailyMission: { ...daily, claimed: true } },
    }));
    sound('levelUp');
    setSheet('daily_won');
  }

  function rename(name: string) {
    update((prev) => ({ ...prev, pet: { ...prev.pet, name, nameChosen: true } }));
  }

  if (loading) {
    return <main className="app splash">אַרְנַב הַקְּרִיאָה</main>;
  }

  const isTab = TABS.some((t) => t.id === screen);
  const stage = computeLevel(state.pet.xp);
  const character = characterOf(state);
  const newWords = round ? knownWords(state.progress.words).filter((id) => !round.soFar.wordsBefore.includes(id)) : [];

  return (
    <main className={`app ${isTab ? 'with-tabs' : ''}`}>
      <div className="screen" ref={screenRef}>
        {screen === 'room' && (
          <RoomView
            state={state}
            mood={mood}
            toast={toast}
            feeding={feeding}
            onReact={react}
            onOpenFood={() => setSheet('food')}
            onPlay={(mode) => startRound(mode)}
            onAdventure={() => {
              // Adventures are not on the parent's review list, so that setting closes them.
              if (state.settings.reviewedOnly) return react('idle', 'הַהַרְפַּתְקָאוֹת סְגוּרוֹת כָּרֶגַע');
              setScreen('adventure');
            }}
            onOpenGrowth={() => setSheet('growth')}
            onOpenName={() => setSheet('name')}
            onOpenParents={() => setScreen('parent_gate')}
            onToggleSound={() =>
              update((prev) => ({
                ...prev,
                settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
              }))
            }
            onClaimDaily={claimDaily}
          />
        )}

        {screen === 'reading' && round && (
          <ReadingSessionView
            key={`${round.item.id}-${round.index}`}
            state={state}
            item={round.item}
            mode={round.mode}
            roundIndex={round.index}
            roundTarget={round.target}
            soFar={round.soFar}
            onSolved={handleSolved}
            onNext={handleNext}
            onExit={() => {
              saveActiveSession(null);
              setScreen('room');
            }}
          />
        )}

        {screen === 'adventure' && (
          <AdventureView
            scroller={screenRef}
            state={state}
            adventures={adventures}
            initialAdventure={savedAdventure}
            onStep={() => sound('click')}
            onChoose={(adventure, from, to) => update((prev) => stepInAdventure(prev, adventure, from, to))}
            onRestart={(id) => update((prev) => leaveAdventure(prev, id))}
            onHelpWord={(word) =>
              update((prev) => {
                const { [word]: _old, ...others } = prev.progress.adventureHelp;
                const adventureHelp = Object.fromEntries([...Object.entries(others).slice(-19), [word, new Date().toISOString()]]);
                return { ...prev, progress: { ...prev.progress, adventureHelp } };
              })
            }
            onEnding={(key) => {
              const before = stateRef.current;
              update((prev) => applyEnding(prev, key));
              const grew = stateRef.current.pet.level > before.pet.level;
              sound(grew ? 'levelUp' : 'success');
              return { isNew: !before.inventory.foundEndings.includes(key), grew };
            }}
            onExit={() => {
              setSavedAdventure(null);
              saveActiveAdventure(null);
              setScreen('room');
            }}
          />
        )}

        {screen === 'round_done' && round && (
          <div className="round-end">
            <div className="done-rays" aria-hidden="true" />
            <Confetti />
            <h1>{round.soFar.levelUp ? character.words.grew : toChild('{סִיַּמְתָּ|סִיַּמְתְּ} סֶבֶב!')}</h1>
            {round.soFar.levelUp && <p className="done-stage">{character.stageTitles[stage.level - 1]}</p>}
            <div className="done-rabbit">
              <Avatar state={state} level={stage.level} mood="happy" />
            </div>
            <div className="done-carrots" role="img" aria-label={`${round.target} משימות הושלמו`}>
              {Array.from({ length: round.target }, (_, i) => <Art key={i} name="carrot" />)}
            </div>
            <div className="done-loot">
              <span className="done-stars" role="img" aria-label={`${round.soFar.stars} כוכבים`}>
                {Array.from({ length: round.soFar.stars }, (_, i) => (
                  <Art key={i} name="star" style={{ animationDelay: `${i * 0.12}s` }} />
                ))}
              </span>
              <span className="reward-coins">+<Coin amount={round.soFar.coins} /></span>
            </div>
            {STICKERS.filter((s) => state.inventory.unlockedStickers.includes(s.id) && !round.soFar.stickersBefore.includes(s.id)).map((s) => (
              <button key={s.id} type="button" className="new-sticker" onClick={() => openCollection('stickers')}>
                <Art name={s.art} />
                <span>מַדְבֵּקָה חֲדָשָׁה!<strong>{toChild(s.title)}</strong></span>
              </button>
            ))}
            {newWords.length > 0 && (
              <button type="button" className="new-sticker" onClick={() => openCollection('words')}>
                <Art name="sunglasses" />
                <span>קוֹרְאִים בְּלִי נִקּוּד!<strong>{newWords.join(', ')}</strong></span>
              </button>
            )}
            <button type="button" className="big-btn" onClick={() => startRound(round.mode)}>
              עוֹד סֶבֶב
            </button>
            <button type="button" className="soft-btn" onClick={() => setScreen('room')}>
              הַבַּיְתָה
            </button>
          </div>
        )}

        {screen === 'customize' && (
          <CustomizeView
            state={state}
            onUpdateAppearance={(appearance) => update((prev) => ({ ...prev, appearance }))}
            onSwitchCharacter={(next) => {
              sound('click');
              update((prev) => switchCharacter(prev, next));
            }}
            onPetGender={(petGender) => {
              sound('click');
              update((prev) => ({ ...prev, settings: { ...prev.settings, petGender } }));
            }}
            onOpenName={() => setSheet('name')}
          />
        )}
        {screen === 'shop' && <ShopView state={state} onBuyOrEquip={handleShop} />}
        {screen === 'library' && <LibraryView state={state} items={allItems} adventures={adventures} onPlayStory={(id) => startRound('story', id)} />}
        {screen === 'stickers' && <StickersView state={state} tab={collectionTab} onTab={setCollectionTab} />}
        {screen === 'parent_gate' && (
          <ParentGate onUnlock={() => setScreen('parent_dashboard')} onCancel={() => setScreen('room')} />
        )}
        {screen === 'parent_dashboard' && (
          <ParentDashboard
            state={state}
            allItems={allItems}
            adventures={adventures}
            onBonus={(amount) => {
              const { state: next, txId } = giveBonus(stateRef.current, amount);
              update(() => next);
              notify(amount === 1 ? 'נוסף מטבע אחד' : `נוספו ${amount} מטבעות`, () => update((prev) => undoBonus(prev, txId)));
            }}
            onUndoBonus={(txId) => {
              update((prev) => undoBonus(prev, txId));
              notify('הבונוס בוטל');
            }}
            onBackedUp={(lastBackupAt) => update((prev) => ({ ...prev, lastBackupAt }))}
            onAddCustom={(item) => {
              update((prev) => ({
                ...prev,
                customQuestions: [...prev.customQuestions, item],
                settings: { ...prev.settings, reviewedQuestionIds: withItem(prev.settings.reviewedQuestionIds, item.id) },
              }));
              notify('השאלה האישית נוספה');
            }}
            onDeleteCustom={(id) => {
              update((prev) => ({
                ...prev,
                customQuestions: prev.customQuestions.filter((q) => q.id !== id),
                settings: { ...prev.settings, reviewedQuestionIds: prev.settings.reviewedQuestionIds.filter((q) => q !== id) },
              }));
              notify('השאלה נמחקה');
            }}
            onRefund={(purchase) => {
              update((prev) => refundPurchase(prev, purchase.tx.id));
              notify(`הקנייה בוטלה, ${-purchase.tx.amount} מטבעות הוחזרו`);
            }}
            storageWarning={storageWarning}
            notify={notify}
            onUpdateSettings={(change) => update((prev) => ({ ...prev, settings: change(prev.settings) }))}
            onCharacterGender={(c, g) => update((prev) => setCharacterGender(prev, c, g))}
            onRename={rename}
            onImportState={(next) => {
              saveActiveSession(null);
              saveActiveAdventure(null);
              setSavedAdventure(null);
              setRound(null);
              const before = stateRef.current;
              update(() => next);
              setScreen('room');
              notify('הגיבוי שוחזר', () => update(() => before));
            }}
            onReset={() => {
              saveActiveSession(null);
              saveActiveAdventure(null);
              setSavedAdventure(null);
              setRound(null);
              update((prev) => ({ ...createDefaultGameState(), settings: prev.settings, customQuestions: prev.customQuestions }));
              setScreen('room');
            }}
            onClose={() => setScreen('room')}
          />
        )}
      </div>

      {isTab && (
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.id} type="button" className={screen === t.id ? 'active' : ''} aria-current={screen === t.id ? 'page' : undefined} onClick={() => setScreen(t.id)}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}

      {sheet === 'food' && (
        <FoodSheet
          state={state}
          onFeed={feed}
          onShop={() => {
            setSheet(null);
            setScreen('shop');
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'growth' && <GrowthSheet state={state} onClose={() => setSheet(null)} />}
      {(sheet === 'daily_won' || sheet === 'daily_info') && (() => {
        const daily = state.progress.dailyMission;
        const isToday = daily.date === dayOf();
        const done = isToday ? Math.min(daily.completed, daily.target) : 0;
        const left = Math.max(0, daily.target - done);
        const won = sheet === 'daily_won';
        return (
          <Sheet title={won ? 'מַתָּנָה יוֹמִית!' : 'הַמַּתָּנָה הַיּוֹמִית'} onClose={() => setSheet(null)}>
            <div className="buy-confirm">
              {won && <Confetti />}
              <span className="buy-pic" aria-hidden="true">
                <Art name={won ? 'gift' : isToday && daily.claimed ? 'done' : 'gift'} />
              </span>
              {won ? (
                <>
                  <p className="sheet-note">{toChild('{קָרָאתָ|קָרָאת} שְׁלוֹשָׁה סִבּוּבִים הַיּוֹם!')}</p>
                  <span className="reward-coins">+<Coin amount={20} /></span>
                </>
              ) : isToday && daily.claimed ? (
                <p className="sheet-note">{toChild('{כְּבָר פָּתַחְתָּ|כְּבָר פָּתַחְתְּ} אֶת הַמַּתָּנָה שֶׁל הַיּוֹם! מָחָר תְּחַכֶּה מַתָּנָה חֲדָשָׁה.')}</p>
              ) : (
                <>
                  <div className="daily-steps" style={{ transform: 'scale(1.6)', margin: '8px 0' }} aria-hidden="true">
                    {Array.from({ length: daily.target }, (_, i) => (
                      <span key={i} className={i < done ? 'on' : ''}><Art name="carrot" /></span>
                    ))}
                  </div>
                  <p className="sheet-note">
                    {left === 1
                      ? 'עוֹד סִבּוּב קְרִיאָה אֶחָד וְהַמַּתָּנָה תִּפָּתַח!'
                      : `עוֹד ${left} סִבּוּבֵי קְרִיאָה וְהַמַּתָּנָה תִּפָּתַח!`}
                  </p>
                </>
              )}
              <button type="button" className="big-btn" onClick={() => setSheet(null)}>
                {won ? 'יֵשׁ! תּוֹדָה!' : 'הֵבַנְתִּי!'}
              </button>
            </div>
          </Sheet>
        );
      })()}
      {screen === 'room' && !state.pet.nameChosen && sheet !== 'name' && <NameSheet state={state} onSave={rename} />}
      {screen === 'room' && state.pet.nameChosen && !sheet && state.inventory.giftCoins > 0 && (
        <Sheet title="מַתָּנָה מֵהַהוֹרִים!">
          <div className="buy-confirm">
            <Confetti />
            <span className="buy-pic" aria-hidden="true"><Art name="gift" /></span>
            <span className="reward-coins">+<Coin amount={state.inventory.giftCoins} /></span>
            <button
              type="button"
              className="big-btn"
              onClick={() => {
                sound('success');
                update((prev) => ({ ...prev, inventory: { ...prev.inventory, giftCoins: 0 } }));
              }}
            >
              תּוֹדָה!
            </button>
          </div>
        </Sheet>
      )}
      {sheet === 'name' && (
        <NameSheet
          state={state}
          onClose={() => setSheet(null)}
          onSave={(name) => {
            rename(name);
            setSheet(null);
          }}
        />
      )}
      <Notice notice={notice} onClear={clearNotice} />
      {storageWarning && screen === 'parent_gate' && (
        <Sheet title="שמירה" onClose={() => setStorageWarning(null)}>
          <p>{storageWarning}</p>
        </Sheet>
      )}
    </main>
  );
}
