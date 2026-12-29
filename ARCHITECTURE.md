# Architecture & Extension Guide — אַרְנַב הַקְּרִיאָה

Compact reference for future work on this repo (keeps context loading fast and cheap).

## Stack & Commands
- React 19, TypeScript, Vite 6, `vite-plugin-pwa`, Vitest, `idb`.
- `npm run typecheck` — TypeScript check (`tsc -b`).
- `npx vitest run` — full test suite (also run `VITE_HOME_PACK=off npx vitest run` before release).
- `npm run build` — production build.
- GitHub Pages deploys automatically on push to `main`.

## Non-Negotiable Product Rules
1. **Child UI**: 100% Hebrew with full nikud (except words intentionally shown bare by `wordProgress.ts`).
2. **Parent UI**: plain Hebrew without nikud.
3. **No punishment**: no coin deduction, no stat decay, no blocking. Child plays autonomously.
4. **No repeats**: finished items (`state.progress.done`) never return unless `settings.allowRepeats` is explicitly enabled.
5. **Released IDs**: never rename/delete an ID in `src/content/releasedIds.json`; always append new content/adventure ending IDs there.
6. **Commercial pack**: trademarked characters must have `commercialPack: true` so `VITE_HOME_PACK=off` excludes them.
7. **Storage isolation**: all keys start with `rabbit_reading_game` (IndexedDB `rabbit_reading_game_db_v1`, localStorage `rabbit_reading_game_active_session_v1` / `rabbit_reading_game_active_adventure_v1`).

## Directory Map
- `src/App.tsx` — top-level state, screen routing, round lifecycle, sheets.
- `src/domain/`
  - `types.ts` — all TypeScript interfaces (`GameState`, `ContentItem`, `ParentSettings`, etc.).
  - `defaults.ts` — `createDefaultGameState`, `mergeWithDefaults` (fills missing fields automatically; new optional/defaulted fields need no DB migration), `switchCharacter`.
  - `activities.ts` — registry of `QuestionType` -> `ActivityMode` & rules.
  - `progression.ts` — `selectNextItem`, `computeAdaptiveDifficulty`, `updateReviewQueue`, `computeLevel`.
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
- `src/characters/` — `CHARACTERS` list (`rabbit.ts`, `puppy.ts`, `dragon.ts`), `characterOf()`, `Avatar.tsx`.
- `src/pet/` — SVG companions (`RabbitSvg.tsx`, `PuppySvg.tsx`, `DragonSvg.tsx`, shared `outfits.tsx`, `colorUtils.ts`).
- `src/features/` — `room/`, `reading/` (`ReadingSessionView`, `boards.tsx`, `WordHelp.tsx`), `adventure/`, `library/`, `shop/`, `customize/`, `stickers/`, `parent/` (`ParentDashboard`, `QuestionsPanel`, `CustomQuestionForm`, `SettingsPanel`, `WalletPanel`, `BackupPanel`).
- `src/ui/` — `Art.tsx` (SVG icons), `Notice.tsx`, `NikudBar.tsx`, `Confetti.tsx`, `useWakeLock.ts`, `widgets.tsx`.

## Text Gender And Species
- `{male|female}` in texts follows the **companion** (`petGender`). Never use it to address the child in a question.
- To address the child in `read_and_do`, `order_words`, `match_pairs`: write the male imperative and list its female form in `TO_A_GIRL` (`personalize.ts`).
- `{הָאַרְנָב|הָאַרְנֶבֶת}` (also with ל, ו, וה) becomes the active species. A rabbit outside braces stays a rabbit.

## How To Add Common Features
- **New questions / stories**: add to a pack in `src/content/`, register new story IDs in `STORIES` (`src/content/index.ts`), append all new IDs to `src/content/releasedIds.json`, run `npx vitest run src/content`.
- **New activity type**: add to `QuestionType` & `ReadingSkill` (`types.ts`), register in `ACTIVITIES` (`activities.ts`), `BOARDS` (`boards.tsx`), and `SKILL_LABELS` (`labels.ts`).
- **New companion**: create `src/pet/<Name>Svg.tsx` (root class `rabbit-rig rabbit-mood-${mood}`; use `outfits.tsx` for clothes and growth stages, see `DragonSvg.tsx`) + `src/characters/<name>.ts` with `label` and `species`, add to `CHARACTERS`. `characters.test.tsx` then checks clothes, stages and texts.
- **New shop item / background**: add to `SHOP_CATALOG` (`shopCatalog.ts`); if wearable, draw it in `src/pet/outfits.tsx` (`New*`, used by rabbit and dragon) and in `PuppySvg.tsx`; if background, add palette in `src/features/room/Scene.tsx`; if toy, add sound in `TOY_SOUNDS` (`RoomView.tsx`).
- **New GameState field**: add to `types.ts` and `createDefaultGameState()` in `defaults.ts` (`mergeWithDefaults` handles older saves automatically).
