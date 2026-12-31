# Architecture & Extension Guide — אַרְנַב הַקְּרִיאָה

Compact reference for future work on this repo (keeps context loading fast and cheap).

## Stack & Commands
- React 19, TypeScript, Vite 6, `vite-plugin-pwa`, Vitest, `idb`.
- `npm run typecheck` — TypeScript check (`tsc -b`).
- `npx vitest run` — full test suite (also run `VITE_HOME_PACK=off npx vitest run` before release).
- `npm run build` — production build.
- `npm run e2e` — Playwright against the built game (iPhone WebKit, Android landscape Chromium). `SHOTS=/some/dir` also saves screenshots. First time: `npx playwright install chromium webkit`. Runs in CI and before every deploy.
- GitHub Pages deploys automatically on push to `main`.

## Non-Negotiable Product Rules
1. **Child UI**: 100% Hebrew with full nikud (except words intentionally shown bare by `wordProgress.ts`).
2. **Parent UI**: plain Hebrew without nikud.
3. **No punishment**: no coin deduction, no stat decay. The only wait is the short reading time and the short stop after a mistake; `readingDelaySeconds = 0` turns both off. Child plays autonomously.
4. **No repeats**: finished items (`state.progress.done`) never return unless `settings.allowRepeats` is explicitly enabled.
5. **Released IDs**: never rename/delete an ID in `src/content/releasedIds.json`; always append new content/adventure ending IDs there.
6. **Commercial pack**: trademarked characters must have `commercialPack: true` so `VITE_HOME_PACK=off` excludes them.
7. **Storage isolation**: all keys start with `rabbit_reading_game` (IndexedDB `rabbit_reading_game_db_v1`, localStorage `rabbit_reading_game_active_session_v1` / `rabbit_reading_game_active_adventure_v1` / `rabbit_reading_game_cloud_v1`).

## Directory Map
- `src/App.tsx` — top-level state, screen routing, sheets. Rules live in `src/domain/`. Every change of the save goes through `update()`, which also tells the cloud; `put()` is only for a save taken from the cloud.
- `src/domain/`
  - `types.ts` — all TypeScript interfaces (`GameState`, `ContentItem`, `ParentSettings`, etc.).
  - `defaults.ts` — `createDefaultGameState`, `mergeWithDefaults` (fills missing fields automatically; new optional/defaulted fields need no DB migration), `switchCharacter`.
  - `activities.ts` — registry of `QuestionType` -> `ActivityMode` & rules.
  - `progression.ts` — `selectNextItem`, `computeAdaptiveDifficulty`, `updateReviewQueue`, `computeLevel`, `growthStep` (a star per 200 XP after stage 8, derived from XP), `computeReward(mistakes)` (15/10/6/3 coins), `mistakePauseMs`.
  - `rewards.ts` — pure state changes: `applyCompletedItem`, `applyEnding`, `applyFeeding`, `claimDaily`.
  - `round.ts` — `openRound`, `advanceRound`. `daily.ts` — today's mission (3 **questions**, not rounds; a new adventure ending counts too).
  - `letterPatterns.ts` — what makes a vowelled word hard (shva, hataf...). Derived from `attempts[].decodedWords`, nothing is saved. A weak pattern, or `settings.focusPattern`, makes `selectNextItem` prefer rich texts. New pattern: `LetterPattern`, `TESTS`, `PATTERN_LABELS`.
  - `hardWords.ts` — derives hard words from `attempts` + `progress.adventureHelp`.
  - `wordProgress.ts` — tracks bare-word (no-nikud) mastery.
  - `shop.ts` & `wallet.ts` — purchase, refund, parent bonus, ledger balance.
  - `adventureTrail.ts` — saves exact adventure path for "My Book" & resume bookmarks.
  - `week.ts` — 7-day summaries & backup reminder logic.
- `src/content/`
  - `index.ts` — combines all content packs + `STORIES` registry + `getContent()`.
  - `builders.ts` — `ask()`, `story()`, `asHomePack()`.
  - `adventures.ts` — branching adventures (`ALL_ADVENTURES`, `pathTo`, `endingKeys`).
  - `shopCatalog.ts` — `SHOP_CATALOG`, `PANTRY_LIMIT`, `BOUGHT_TEXT`.
  - `stickers.ts` — `STICKERS` & `awardStickers()`.
  - `personalize.ts` — `{name}` and `{זכר|נקבה}` substitution (`inGender`, `personalizeItem`).
  - `validator.ts` — mechanical nikud & schema checks (tested in `validator.test.ts`).
- `src/characters/` — `CHARACTERS` list (`rabbit.ts`, `puppy.ts`, `dragon.ts`; each has its own `words`, `reactions` and `stageTitles`), `characterGender`/`setCharacterGender` (each companion keeps its own gender), `characterOf()`, `Avatar.tsx`.
- `src/pet/` — SVG companions (`RabbitSvg.tsx`, `PuppySvg.tsx`, `DragonSvg.tsx`, shared `outfits.tsx`, `colorUtils.ts`).
- `src/features/` — `room/`, `reading/` (`ReadingSessionView`, `boards.tsx`, `WordHelp.tsx`), `adventure/`, `library/`, `shop/`, `customize/`, `stickers/`, `parent/` (`ParentDashboard`, `QuestionsPanel`, `CustomQuestionForm`, `SettingsPanel`, `WalletPanel`, `BackupPanel`).
- `src/storage/` — `storage.ts` (IndexedDB, backup), `cloud.ts` + `useCloud.ts` (optional sync to one file in a **private** GitHub repo).
  - Never overwrites blindly: writes carry the file's `sha`, and when both sides moved on a parent chooses in `CloudPanel`. The token stays in localStorage, never in the save. A newer save is not taken in the middle of reading.
- `src/ui/` — `Art.tsx` (SVG icons), `Notice.tsx`, `NikudBar.tsx`, `Confetti.tsx`, `useWakeLock.ts`, `widgets.tsx`.

## Failure Handling
- `src/ui/staleBuild.ts` reloads once when an open page asks for a chunk that a new release removed. `src/ui/ErrorBoundary.tsx` shows a reload button instead of a blank page.
- `storage.ts` reads the save twice. If it still fails, the old save is copied to `game_state_unread_<time>` before anything is written over it.
- `nikudRegressions.test.ts` lists nikud mistakes that shipped once. `validator.ts` only checks the shape of nikud, so passing it does not prove a word is right. Add every newly found mistake to the list.

## Text Gender And Species
- `{male|female}` in texts follows the **companion** (`petGender`). Never use it to address the child in a question.
- To address the child in `read_and_do`, `order_words`, `match_pairs`: write the male imperative and list its female form in `TO_A_GIRL` (`personalize.ts`).
- `{הָאַרְנָב|הָאַרְנֶבֶת}` (also with ל, ו, וה) becomes the active species. A rabbit outside braces stays a rabbit.

## How To Add Common Features
- **New questions / stories**: add to a pack in `src/content/`, register new story IDs in `STORIES` (`src/content/index.ts`), append all new IDs to `src/content/releasedIds.json`, run `npx vitest run src/content`.
- **New activity type**: add to `QuestionType` & `ReadingSkill` (`types.ts`), register in `ACTIVITIES` (`activities.ts`), `BOARDS` (`boards.tsx`), and `SKILL_LABELS` (`labels.ts`).
- **Picture games**: `picAsk()` in `builders.ts` makes reading questions answered by tapping a picture (`options[].picture`, rendered by `OptionsBoard`). `spot()` in `gamesPack.ts` makes `spotlight` items: a picture hides in a dark scene (`hiddenPicture`) and pointer movement moves a circle of light over it (`SpotlightBoard` in `boards.tsx`), then the child taps the matching word. `soundGame()` in `builders.ts` makes `rhyme`/`opposite` word games. `missingLetter()` in `missingLetterPack.ts` makes `missing_letter` items (`missingWord: { before, after, picture? }`, rendered by `MissingLetterBoard`). New pictures are entries in `PICTURES` (`src/ui/Art.tsx`); the `ArtName` type carries them to match games, tasks and the shop.
- **Lazy screens**: `AdventureView`, `LibraryView`, `CustomizeView`, `ShopView`, `StickersView` and `ParentDashboard` load via `React.lazy` in `App.tsx` (wrapped in `LazyView`); the room and reading loop stay eager. Tests that open those screens must await their content (`findBy*`).
- **New companion**: create `src/pet/<Name>Svg.tsx` (root class `rabbit-rig rabbit-mood-${mood}`; use `outfits.tsx` for clothes and growth stages, see `DragonSvg.tsx`) + `src/characters/<name>.ts` with `label` and `species`, add to `CHARACTERS`. `characters.test.tsx` then checks clothes, stages and texts.
- **New shop item / background**: add to `SHOP_CATALOG` (`shopCatalog.ts`); if wearable, draw it in `src/pet/outfits.tsx` (`New*`, used by rabbit and dragon) and in `PuppySvg.tsx`; if background, add palette in `src/features/room/Scene.tsx`; if toy, add sound in `TOY_SOUNDS` (`RoomView.tsx`).
- **New GameState field**: add to `types.ts` and `createDefaultGameState()` in `defaults.ts` (`mergeWithDefaults` handles older saves automatically).
