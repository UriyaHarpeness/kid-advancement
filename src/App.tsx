import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ActivityMode, GameState, RoundSoFar } from './domain/types';
import { dailyOf, dailyReady } from './domain/daily';
import { applyCompletedItem, applyEnding, applyFeeding, claimDaily, withItem, type CompletedItem } from './domain/rewards';
import { advanceRound, emptyRound, openRound, ROUND_TARGET, type Round } from './domain/round';
import { createDefaultGameState, setCharacterGender, switchCharacter } from './domain/defaults';
import { leaveAdventure, stepInAdventure } from './domain/adventureTrail';
import { applyShopItem, canBuy, giveBonus, refundPurchase, undoBonus } from './domain/shop';
import { countWords, growthStep } from './domain/progression';
import { loadActiveAdventure, loadActiveSession, loadGameState, saveActiveAdventure, saveActiveSession, saveGameState, type ActiveAdventure } from './storage/storage';
import { getContent } from './content';
import { useCloud } from './storage/useCloud';
import { getAdventures } from './content/adventures';
import { inGender, personalizeAdventure, personalizeItem } from './content/personalize';
import { awardStickers } from './content/stickers';
import type { ShopItem } from './content/shopCatalog';
import type { CharacterMood } from './characters/types';
import { characterOf } from './characters';
import { ReadingSessionView } from './features/reading/ReadingSessionView';
import { RoundDone } from './features/reading/RoundDone';
import { RoomView } from './features/room/RoomView';
import { DailySheet, GiftSheet } from './features/room/DailySheet';
import { FoodSheet, GrowthSheet, NameSheet } from './features/room/sheets';
import type { CollectionTab } from './features/stickers/StickersView';
import { ParentGate } from './features/parent/ParentGate';
import { Icon, type IconName } from './ui/Icon';
import { Sheet } from './ui/widgets';
import type { ArtName } from './ui/Art';
import { useScrollReset } from './ui/useScrollReset';
import { Notice, useNotice } from './ui/Notice';
import { playSound, type SoundKind } from './audio/soundEngine';

const AdventureView = lazy(() => import('./features/adventure/AdventureView').then((m) => ({ default: m.AdventureView })));
const LibraryView = lazy(() => import('./features/library/LibraryView').then((m) => ({ default: m.LibraryView })));
const CustomizeView = lazy(() => import('./features/customize/CustomizeView').then((m) => ({ default: m.CustomizeView })));
const ShopView = lazy(() => import('./features/shop/ShopView').then((m) => ({ default: m.ShopView })));
const StickersView = lazy(() => import('./features/stickers/StickersView').then((m) => ({ default: m.StickersView })));
const ParentDashboard = lazy(() => import('./features/parent/ParentDashboard').then((m) => ({ default: m.ParentDashboard })));

/** Heavy secondary screens load on demand; the room and the reading loop stay eager. */
function LazyView({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}

type Tab = 'room' | 'shop' | 'library' | 'stickers' | 'customize';
type Screen = Tab | 'reading' | 'adventure' | 'round_done' | 'parent_gate' | 'parent_dashboard';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'room', label: 'הַבַּיִת', icon: 'home' },
  { id: 'library', label: 'סִפּוּרִים', icon: 'book' },
  { id: 'shop', label: 'חֲנוּת', icon: 'shop' },
  { id: 'customize', label: 'עִצּוּב', icon: 'brush' },
  { id: 'stickers', label: 'מַדְבֵּקוֹת', icon: 'star' },
];

const CATALOG = getContent();
const ADVENTURES = getAdventures();

/** Long enough for a beginner to read it. A tap closes it sooner. */
const toastMs = (message: string) => Math.min(10_000, 2000 + countWords(message) * 1200);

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
  const toastTimer = useRef<number | undefined>(undefined);
  const feedTimer = useRef<number | undefined>(undefined);

  const put = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
    void saveGameState(next).then((res) => setStorageWarning(res.storageWarning));
  }, []);
  const cloud = useCloud({
    ready: !loading,
    stateRef,
    canAdopt: () => screen !== 'reading' && screen !== 'adventure',
    adopt: put,
  });
  const { changed } = cloud;
  const update = useCallback((change: (prev: GameState) => GameState) => {
    put(awardStickers(change(stateRef.current)));
    changed();
  }, [put, changed]);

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
          soFar: saved.soFar ?? emptyRound(loaded),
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
      window.clearTimeout(toastTimer.current);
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
    moodTimer.current = window.setTimeout(() => setMood('idle'), 1800);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), toastMs(message));
  }

  function hideToast() {
    window.clearTimeout(toastTimer.current);
    setToast(null);
  }

  function openCollection(tab: CollectionTab) {
    setCollectionTab(tab);
    setScreen('stickers');
  }

  function startRound(mode: ActivityMode, storyId?: string) {
    const next = openRound(mode, allItems, stateRef.current, storyId);
    if (!next) {
      setScreen('room');
      react('idle', 'אֵין כָּאן מְשִׂימוֹת חֲדָשׁוֹת כָּרֶגַע');
      return;
    }
    saveActiveSession(null);
    setRound(next);
    setScreen('reading');
  }

  function handleSolved(result: CompletedItem) {
    const before = growthStep(stateRef.current.pet.xp);
    update((prev) => applyCompletedItem(prev, result, allItems));
    const after = growthStep(stateRef.current.pet.xp);
    const grew = after.level > before.level || after.stars > before.stars;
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

  function openDaily() {
    const ready = dailyReady(dailyOf(stateRef.current));
    if (ready) update(claimDaily);
    sound(ready ? 'levelUp' : 'click');
    setSheet(ready ? 'daily_won' : 'daily_info');
  }

  function rename(name: string) {
    update((prev) => ({ ...prev, pet: { ...prev.pet, name, nameChosen: true } }));
  }

  if (loading) {
    return <main className="app splash">אַרְנַב הַקְּרִיאָה</main>;
  }

  const isTab = TABS.some((t) => t.id === screen);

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
            onClaimDaily={openDaily}
            onToastRead={hideToast}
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
          <LazyView>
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
          </LazyView>
        )}

        {screen === 'round_done' && round && (
          <RoundDone state={state} round={round} toChild={toChild} onCollection={openCollection} onAgain={() => startRound(round.mode)} onHome={() => setScreen('room')} />
        )}

        {screen === 'customize' && (
          <LazyView>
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
          </LazyView>
        )}
        {screen === 'shop' && (
          <LazyView>
            <ShopView state={state} onBuyOrEquip={handleShop} />
          </LazyView>
        )}
        {screen === 'library' && (
          <LazyView>
            <LibraryView state={state} items={allItems} adventures={adventures} onPlayStory={(id) => startRound('story', id)} />
          </LazyView>
        )}
        {screen === 'stickers' && (
          <LazyView>
            <StickersView state={state} tab={collectionTab} onTab={setCollectionTab} />
          </LazyView>
        )}
        {screen === 'parent_gate' && (
          <ParentGate onUnlock={() => setScreen('parent_dashboard')} onCancel={() => setScreen('room')} />
        )}
        {screen === 'parent_dashboard' && (
          <LazyView>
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
              cloud={cloud}
            />
          </LazyView>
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
      {(sheet === 'daily_won' || sheet === 'daily_info') && (
        <DailySheet daily={dailyOf(state)} won={sheet === 'daily_won'} toChild={toChild} onClose={() => setSheet(null)} />
      )}
      {screen === 'room' && !state.pet.nameChosen && sheet !== 'name' && <NameSheet state={state} onSave={rename} />}
      {screen === 'room' && state.pet.nameChosen && !sheet && state.inventory.giftCoins > 0 && (
        <GiftSheet
          amount={state.inventory.giftCoins}
          onTake={() => {
            sound('success');
            update((prev) => ({ ...prev, inventory: { ...prev.inventory, giftCoins: 0 } }));
          }}
        />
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
