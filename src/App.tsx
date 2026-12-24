import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ActivityMode,
  AttemptRecord,
  ContentItem,
  GameState,
  ParentSettings,
  PetAppearance,
} from './domain/types';
import { createDefaultGameState } from './domain/defaults';
import { recordTransaction } from './domain/wallet';
import {
  computeLevel,
  getNextStage,
  selectNextItem,
  updateReviewQueue,
} from './domain/progression';
import {
  loadActiveSession,
  loadGameState,
  saveActiveSession,
  saveGameState,
} from './storage/storage';
import { getApprovedContent, getStoryGroups } from './content';
import { SHOP_CATALOG, type ShopItem } from './content/shopCatalog';
import { RabbitSvg, type RabbitMood } from './pet/RabbitSvg';
import { ReadingSessionView } from './features/reading/ReadingSessionView';
import { LibraryView } from './features/library/LibraryView';
import { CustomizeView } from './features/customize/CustomizeView';
import { ShopView } from './features/shop/ShopView';
import { StickersView } from './features/stickers/StickersView';
import { ParentGate } from './features/parent/ParentGate';
import { ParentDashboard } from './features/parent/ParentDashboard';
import { playSound } from './audio/soundEngine';

type Screen =
  | 'room'
  | 'reading'
  | 'round_done'
  | 'customize'
  | 'shop'
  | 'library'
  | 'stickers'
  | 'parent_gate'
  | 'parent_dashboard';

const ROUND_TARGET = 3;

export function App() {
  const allItems = useMemo(() => getApprovedContent(true), []);
  const [state, setState] = useState<GameState>(() => createDefaultGameState());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState<Screen>('room');
  const [activeMode, setActiveMode] = useState<ActivityMode>('mixed');
  const [currentItem, setCurrentItem] = useState<ContentItem | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [mood, setMood] = useState<RabbitMood>('idle');
  const [roomToast, setRoomToast] = useState<string | null>(null);

  const persistState = useCallback((updater: (prev: GameState) => GameState) => {
    setState((prev) => {
      const next = updater(prev);
      void saveGameState(next).then((res) => {
        if (res.storageWarning) setStorageWarning(res.storageWarning);
      });
      return next;
    });
  }, []);

  useEffect(() => {
    let active = true;
    loadGameState().then(({ state: loaded, storageWarning: warn }) => {
      if (!active) return;
      setState(loaded);
      setStorageWarning(warn);
      setActiveMode(loaded.settings.activityMode);

      // Restore active reading session if user rotated or reloaded mid-question
      const savedSession = loadActiveSession();
      if (savedSession) {
        const found = allItems.find((i) => i.id === savedSession.questionId);
        if (found) {
          setCurrentItem(found);
          setScreen('reading');
        }
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [allItems]);

  function triggerMood(nextMood: RabbitMood, message?: string) {
    setMood(nextMood);
    if (message) setRoomToast(message);
    window.setTimeout(() => {
      setMood('idle');
    }, 1200);
  }

  function startReading(mode?: ActivityMode) {
    const chosen = mode ?? state.settings.activityMode;
    setActiveMode(chosen);
    const next = selectNextItem(allItems, state, chosen);
    if (!next) return;
    saveActiveSession(null);
    setCurrentItem(next);
    setRoundIndex(0);
    setScreen('reading');
  }

  function handleCompleteItem(result: {
    attempt: AttemptRecord;
    coins: number;
    xp: number;
    storyGroupId?: string | null;
  }) {
    const today = new Date().toISOString().slice(0, 10);
    let leveledUp = false;

    persistState((prev) => {
      const nextXp = prev.pet.xp + result.xp;
      const nextStage = computeLevel(nextXp);
      if (nextStage.level > prev.pet.level) {
        leveledUp = true;
      }

      const nextWallet = recordTransaction(prev.wallet, {
        id: `tx_${result.attempt.id}`,
        ts: result.attempt.ts,
        amount: result.coins,
        reason: `השלמת שאלה: ${result.attempt.questionId}`,
      });

      const nextAttempts = [...prev.attempts, result.attempt];
      const nextReviewQueue = updateReviewQueue(
        prev.progress.reviewQueue,
        result.attempt.skill,
        result.attempt.firstTryCorrect,
      );

      const sameDay = prev.progress.dailyMission.date === today;
      const nextMission = sameDay
        ? {
            ...prev.progress.dailyMission,
            completed: prev.progress.dailyMission.completed + 1,
          }
        : { date: today, completed: 1, target: 3, claimed: false };

      const nextStreak = prev.progress.streak + 1;

      // Unlock story if all parts of storyGroupId have been completed
      const unlockedStoryIds = [...prev.inventory.unlockedStoryIds];
      if (result.storyGroupId && !unlockedStoryIds.includes(result.storyGroupId)) {
        const story = getStoryGroups(allItems).find(
          (s) => s.id === result.storyGroupId,
        );
        const answeredIds = new Set(nextAttempts.map((a) => a.questionId));
        if (story && story.parts.every((p) => answeredIds.has(p.id))) {
          unlockedStoryIds.push(result.storyGroupId);
        }
      }

      // Unlock stickers
      const unlockedStickers = [...prev.inventory.unlockedStickers];
      if (!unlockedStickers.includes('first_read')) {
        unlockedStickers.push('first_read');
      }
      if (nextStreak >= 3 && !unlockedStickers.includes('streak_3')) {
        unlockedStickers.push('streak_3');
      }
      if (
        unlockedStoryIds.length > 0 &&
        !unlockedStickers.includes('story_hero')
      ) {
        unlockedStickers.push('story_hero');
      }

      return {
        ...prev,
        pet: {
          ...prev.pet,
          xp: nextXp,
          level: nextStage.level,
          happiness: Math.min(100, prev.pet.happiness + 5),
          lastPlayedAt: result.attempt.ts,
        },
        wallet: nextWallet,
        inventory: {
          ...prev.inventory,
          unlockedStoryIds,
          unlockedStickers,
        },
        progress: {
          ...prev.progress,
          dailyMission: nextMission,
          streak: nextStreak,
          reviewQueue: nextReviewQueue,
        },
        attempts: nextAttempts,
      };
    });

    if (leveledUp) {
      playSound('levelUp', state.settings.soundEnabled);
    }

    const nextIdx = roundIndex + 1;
    if (nextIdx >= ROUND_TARGET) {
      setRoundIndex(nextIdx);
      setCurrentItem(null);
      setScreen('round_done');
    } else {
      const next = selectNextItem(allItems, state, activeMode);
      setRoundIndex(nextIdx);
      setCurrentItem(next);
      if (!next) setScreen('round_done');
    }
  }

  function handleClaimDailyMission() {
    if (
      state.progress.dailyMission.claimed ||
      state.progress.dailyMission.completed < state.progress.dailyMission.target
    ) {
      return;
    }
    playSound('levelUp', state.settings.soundEnabled);
    persistState((prev) => ({
      ...prev,
      wallet: recordTransaction(prev.wallet, {
        id: `tx_daily_${prev.progress.dailyMission.date}`,
        ts: new Date().toISOString(),
        amount: 20,
        reason: 'תיבת משימה יומית',
      }),
      progress: {
        ...prev.progress,
        dailyMission: { ...prev.progress.dailyMission, claimed: true },
      },
    }));
    triggerMood('happy', 'פָּתַחְתָּ אֶת תֵּבַת הָאוֹצָר! +20 מַטְבְּעוֹת!');
  }

  function handleBuyOrEquip(item: ShopItem) {
    if (item.category === 'food') {
      if (state.wallet.balance < item.price) return;
      playSound('eat', state.settings.soundEnabled);
      persistState((prev) => ({
        ...prev,
        pet: {
          ...prev.pet,
          fullness: Math.min(100, prev.pet.fullness + 15),
          happiness: Math.min(100, prev.pet.happiness + 10),
        },
        wallet: recordTransaction(prev.wallet, {
          id: `tx_food_${item.id}_${Date.now()}`,
          ts: new Date().toISOString(),
          amount: -item.price,
          reason: `מזון: ${item.id}`,
        }),
      }));
      setScreen('room');
      triggerMood('eating', `יָאמִי! ${state.pet.name} אָהַב אֶת זֶה!`);
      return;
    }

    const owned = state.inventory.ownedItems.includes(item.id);
    if (!owned && state.wallet.balance < item.price) return;

    playSound('click', state.settings.soundEnabled);
    persistState((prev) => {
      const nextWallet = owned
        ? prev.wallet
        : recordTransaction(prev.wallet, {
            id: `tx_buy_${item.id}`,
            ts: new Date().toISOString(),
            amount: -item.price,
            reason: `קנייה: ${item.id}`,
          });

      const nextOwned = owned
        ? prev.inventory.ownedItems
        : [...prev.inventory.ownedItems, item.id];

      const nextStickers = prev.inventory.unlockedStickers.includes('fashion_star')
        ? prev.inventory.unlockedStickers
        : [...prev.inventory.unlockedStickers, 'fashion_star'];

      const nextEquipped = { ...prev.equipped };
      if (item.category === 'hat') {
        nextEquipped.hat = prev.equipped.hat === item.id ? null : item.id;
      } else if (item.category === 'face') {
        nextEquipped.face = prev.equipped.face === item.id ? null : item.id;
      } else if (item.category === 'body') {
        nextEquipped.body = prev.equipped.body === item.id ? null : item.id;
      } else if (item.category === 'hand') {
        nextEquipped.hand = prev.equipped.hand === item.id ? null : item.id;
      } else if (item.category === 'background') {
        nextEquipped.background = item.id;
      } else if (item.category === 'toy') {
        nextEquipped.roomToys = prev.equipped.roomToys.includes(item.id)
          ? prev.equipped.roomToys.filter((t) => t !== item.id)
          : [...prev.equipped.roomToys, item.id];
      }

      return {
        ...prev,
        wallet: nextWallet,
        inventory: {
          ...prev.inventory,
          ownedItems: nextOwned,
          unlockedStickers: nextStickers,
        },
        equipped: nextEquipped,
      };
    });
  }

  function handleToggleFullscreen() {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }

  if (loading) {
    return (
      <main className="app-shell">
        <section className="card">
          <h1>אַרְנַב הַקְּרִיאָה</h1>
          <p>טוֹעֵן...</p>
        </section>
      </main>
    );
  }

  const stage = computeLevel(state.pet.level ? state.pet.xp : 0);
  const nextStage = getNextStage(stage.level);
  const bgItem = SHOP_CATALOG.find((i) => i.id === state.equipped.background);
  const roomBg = bgItem?.bgColor ?? '#e9f6e5';

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div className="brand-title">
          <strong>{state.pet.name}</strong>
          <span className="pill">
            שָׁלָב {stage.level}: {stage.title}
          </span>
        </div>
        <div className="top-actions">
          <span className="pill">💰 {state.wallet.balance}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="השתקה"
            onClick={() =>
              persistState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  soundEnabled: !prev.settings.soundEnabled,
                },
              }))
            }
          >
            {state.settings.soundEnabled ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="מסך מלא"
            onClick={handleToggleFullscreen}
          >
            ⛶
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setScreen('parent_gate')}
          >
            הוֹרִים
          </button>
        </div>
      </header>

      {screen === 'room' && (
        <>
          <section className="card room-stage" style={{ backgroundColor: roomBg }}>
            <div className="xp-row">
              <span>⭐ {state.pet.xp} XP</span>
              {nextStage && (
                <span className="muted-text">
                  עוֹד {Math.max(0, nextStage.minXp - state.pet.xp)} לַשָּׁלָב הַבָּא
                </span>
              )}
            </div>

            <div className="rabbit-wrap-large">
              <RabbitSvg
                appearance={state.appearance}
                equipped={state.equipped}
                level={stage.level}
                mood={mood}
                onPet={() => {
                  playSound('click', state.settings.soundEnabled);
                  triggerMood('petted', `${state.pet.name} אוֹהֵב לִטּוּפִים!`);
                }}
                onNoseTap={() => {
                  playSound('sneeze', state.settings.soundEnabled);
                  triggerMood('sneeze', 'אַפְּצִ׳י חָמוּד!');
                }}
                onEarTap={() => {
                  playSound('click', state.settings.soundEnabled);
                  triggerMood('happy', 'הָאֹזְנַיִם מְנַפְנְפוֹת!');
                }}
              />
            </div>

            {state.equipped.roomToys.length > 0 && (
              <div className="toy-shelf">
                {state.equipped.roomToys.map((toyId) => {
                  const toy = SHOP_CATALOG.find((i) => i.id === toyId);
                  if (!toy) return null;
                  return (
                    <button
                      key={toy.id}
                      type="button"
                      className="toy-btn"
                      onClick={() => {
                        playSound('success', state.settings.soundEnabled);
                        triggerMood('happy', `${state.pet.name} מְשַׂחֵק בְּ${toy.name}!`);
                      }}
                    >
                      {toy.emoji}
                    </button>
                  );
                })}
              </div>
            )}

            {roomToast && <div className="toast-pill">{roomToast}</div>}
          </section>

          <section className="card">
            <h2 className="section-title">בּוֹא נִקְרָא!</h2>
            <div className="mode-grid">
              <button
                type="button"
                className="btn-primary btn-large"
                onClick={() => startReading('mixed')}
              >
                🌟 מְשֻׁלָּב (הַכֹּל)
              </button>
              <button
                type="button"
                className="btn-primary btn-large"
                onClick={() => startReading('reading_mcq')}
              >
                📖 קְרִיאָה וּשְׁאֵלָה (פָּשׁוּט)
              </button>
              <button
                type="button"
                className="btn-secondary btn-large"
                onClick={() => startReading('read_and_do')}
              >
                🎯 קְרָא וַעֲשֵׂה
              </button>
              <button
                type="button"
                className="btn-secondary btn-large"
                onClick={() => startReading('story')}
              >
                📚 סִפּוּר בְּהֶמְשֵׁכִים
              </button>
            </div>
          </section>

          <section className="card daily-mission-bar">
            <div>
              <strong>מְשִׂימָה יוֹמִית:</strong>{' '}
              {Math.min(
                state.progress.dailyMission.completed,
                state.progress.dailyMission.target,
              )}{' '}
              / {state.progress.dailyMission.target} מְשִׂימוֹת
            </div>
            {state.progress.dailyMission.completed >=
              state.progress.dailyMission.target &&
              !state.progress.dailyMission.claimed && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleClaimDailyMission}
                >
                  🎁 פְּתַח תֵּבַת אוֹצָר (+20)
                </button>
              )}
          </section>

          <nav className="nav-grid">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('customize')}
            >
              🎨 עִצּוּב
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('shop')}
            >
              🛍️ חֲנוּת
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('library')}
            >
              📚 סִפְרִיָּה
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('stickers')}
            >
              ⭐ מַדְבֵּקוֹת
            </button>
          </nav>
        </>
      )}

      {screen === 'reading' && currentItem && (
        <ReadingSessionView
          key={currentItem.id}
          state={state}
          item={currentItem}
          roundIndex={roundIndex}
          roundTarget={ROUND_TARGET}
          onCompleteItem={handleCompleteItem}
          onExit={() => {
            saveActiveSession(null);
            setScreen('room');
          }}
        />
      )}

      {screen === 'round_done' && (
        <section className="card round-done-card">
          <h2>כָּל הַכָּבוֹד! סִיַּמְתָּ סֶבֶב! 🎉</h2>
          <p>{state.pet.name} גֵּאֶה בְּךָ מְאֹד!</p>
          <div className="btn-row">
            <button
              type="button"
              className="btn-primary"
              onClick={() => startReading(activeMode)}
            >
              עוֹד סֶבֶב קָצָר
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setScreen('room')}
            >
              חֲזָרָה לַחֶדֶר
            </button>
          </div>
        </section>
      )}

      {screen === 'customize' && (
        <CustomizeView
          state={state}
          onUpdateAppearance={(appearance: PetAppearance) =>
            persistState((prev) => ({ ...prev, appearance }))
          }
          onUpdateName={(name: string) =>
            persistState((prev) => ({ ...prev, pet: { ...prev.pet, name } }))
          }
          onBack={() => setScreen('room')}
        />
      )}

      {screen === 'shop' && (
        <ShopView
          state={state}
          onBuyOrEquip={handleBuyOrEquip}
          onBack={() => setScreen('room')}
        />
      )}

      {screen === 'library' && (
        <LibraryView
          state={state}
          items={allItems}
          onBack={() => setScreen('room')}
        />
      )}

      {screen === 'stickers' && (
        <StickersView state={state} onBack={() => setScreen('room')} />
      )}

      {screen === 'parent_gate' && (
        <ParentGate
          onUnlock={() => setScreen('parent_dashboard')}
          onCancel={() => setScreen('room')}
        />
      )}

      {screen === 'parent_dashboard' && (
        <ParentDashboard
          state={state}
          allItems={allItems}
          storageWarning={storageWarning}
          onUpdateSettings={(settings: ParentSettings) =>
            persistState((prev) => ({ ...prev, settings }))
          }
          onImportState={(nextState: GameState) => {
            persistState(() => nextState);
            setScreen('room');
          }}
          onClose={() => setScreen('room')}
        />
      )}
    </main>
  );
}
