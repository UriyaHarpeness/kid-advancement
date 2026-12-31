import type { ArtName } from '../ui/Art';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type DifficultySetting = Difficulty | 'mixed';
export type GenderAddressing = 'male' | 'female';
export type ActivityMode = 'mixed' | 'reading_mcq' | 'read_and_do' | 'word_games' | 'story';

export type QuestionType =
  | 'reading_mcq'
  | 'read_and_do'
  | 'story_part'
  | 'sentence_completion'
  | 'riddle'
  | 'true_false'
  | 'match_pairs'
  | 'order_words'
  | 'bare_word'
  | 'odd_one_out'
  | 'rhyme'
  | 'opposite'
  | 'spotlight'
  | 'missing_letter';

export type ReadingSkill =
  | 'comprehension'
  | 'detail'
  | 'sentence_completion'
  | 'riddle'
  | 'negation'
  | 'true_false'
  | 'instruction'
  | 'story'
  | 'matching'
  | 'word_order'
  | 'bare_word'
  | 'odd_one_out'
  | 'rhyme'
  | 'opposite'
  | 'missing_letter';

export type EarStyle = 'upright' | 'lop' | 'half_lop';
export type FurPattern = 'solid' | 'spotted' | 'belly' | 'ear_tips' | 'sparkles';

export interface PetState {
  name: string;
  xp: number;
  level: number;
  lastPlayedAt: string;
  /** When the rabbit was last fed. Hunger is only a gentle cue: nothing ever goes down, and reading is never blocked. */
  lastFedAt?: string;
  /** False until the child picks a name for the rabbit. */
  nameChosen: boolean;
}

export interface PetAppearance {
  furColor: string;
  secondaryColor: string;
  innerEarColor: string;
  eyeColor: string;
  earStyle: EarStyle;
  furPattern: FurPattern;
}

export interface EquippedItems {
  hat: string | null;
  face: string | null;
  body: string | null;
  hand: string | null;
  background: string;
  roomToys: string[];
}

export interface InventoryState {
  ownedItems: string[];
  unlockedStoryIds: string[];
  unlockedStickers: string[];
  /** Adventure endings already read, as `adventure/page`. */
  foundEndings: string[];
  /** The pages the child went through to each ending, by the same key. */
  endingPaths: Record<string, string[]>;
  /** Food waiting to be given to the rabbit: item id to amount. */
  pantry: Record<string, number>;
  /** Bonus coins from a parent that the child has not seen yet. They are already in the wallet. */
  giftCoins: number;
}

export interface WalletTransaction {
  id: string;
  ts: string;
  amount: number;
  reason: string;
  /** What was bought, so that the purchase can be undone. */
  itemId?: string;
}

export interface WalletState {
  balance: number;
  ledger: WalletTransaction[];
}

/** Something in the vowelled spelling that can make a word hard to decode. */
export type LetterPattern =
  | 'shva_start' | 'shva_middle' | 'hataf' | 'soft_letters' | 'sin' | 'vav_vowel' | 'final_letter' | 'stolen_patah' | 'long_word';

export interface ParentSettings {
  difficulty: DifficultySetting;
  activityMode: ActivityMode;
  adaptiveDifficulty: boolean;
  readingDelaySeconds: number | 'auto';
  decodingHelperEnabled: boolean;
  soundEnabled: boolean;
  /** Lets the child tap a word and hear it. */
  wordAudioEnabled: boolean;
  fontScale: number;
  lineHeight: number;
  addressing: GenderAddressing;
  /** Grammatical gender used for the pet in stories and tasks. */
  petGender: GenderAddressing;
  hiddenQuestionIds: string[];
  /** Questions the parent has read and confirmed. */
  reviewedQuestionIds: string[];
  /** When true, only parent-reviewed questions are shown to the child. */
  reviewedOnly: boolean;
  /** Whether finished questions may return once nothing new is left. */
  allowRepeats: boolean;
  /** Full nikud, or none on words that are familiar (auto) or listed (advanced). */
  nikud: 'full' | 'auto' | 'advanced';
  /** Optional skill to practise more often in new questions. */
  focusSkill: ReadingSkill | null;
  /** Chosen by a parent who heard the child read. Null lets the game find one. */
  focusPattern: LetterPattern | null;
}

export interface ClickEvent {
  optionId: string;
  isCorrect: boolean;
  elapsedMsFromStart: number;
  elapsedMsFromUnlock: number;
}

export interface ActiveSession {
  questionId: string;
  optionsOrder: string[];
  wrongClicks: string[];
  startedAt: number;
  activeElapsedMs: number;
  delayDurationMs: number;
  delayCompleted: boolean;
  decodedWords: string[];
  clickSequence: ClickEvent[];
  /** Correct steps already done in a multi-step task. */
  stepsDone?: string[];
  /** How many clues of a riddle are open. */
  cluesShown?: number;
  /** Words whose nikud was brought back. */
  revealed?: string[];
  /** The nikud of the whole text was brought back. */
  glasses?: boolean;
  mode?: ActivityMode;
  roundIndex?: number;
  roundTarget?: number;
  /** Answered already, and `soFar` includes it. Only the next question is missing. */
  solved?: boolean;
  /** What the round has collected before this question. */
  soFar?: RoundSoFar;
}

export interface RoundSoFar {
  coins: number;
  stars: number;
  /** The companion grew during the round. */
  levelUp: boolean;
  /** Stickers owned when the round began, to show the new ones at its end. */
  stickersBefore: string[];
  /** The same, for words that are read without nikud. */
  wordsBefore: string[];
}

export interface DailyMission {
  date: string;
  completed: number;
  target: number;
  claimed: boolean;
}

export interface ReviewScheduleItem {
  skill: ReadingSkill;
  nextDueAt: string;
  intervalDays: number;
}

/** How well the child knows one word from `content/bareWords.ts`. */
export interface WordProgress {
  /** Texts and days in which it was read with nikud, without help. */
  texts: number;
  days: number;
  lastDay: string;
  /** Times it was read without nikud. */
  bareReads: number;
}

export interface DoneRecord {
  times: number;
  lastAt: string;
}

export interface ProgressState {
  /** Everything the child has finished, by content id. Decides what is new. */
  done: Record<string, DoneRecord>;
  words: Record<string, WordProgress>;
  dailyMission: DailyMission;
  streak: number;
  reviewQueue: ReviewScheduleItem[];
  /** The page to continue from in each unfinished adventure. */
  bookmarks: Record<string, string>;
  /** All the pages read on the way there. */
  trails: Record<string, string[]>;
  /** Words the child asked for help with during adventures, and when. */
  adventureHelp: Record<string, string>;
}

export interface AttemptRecord {
  id: string;
  ts: string;
  questionId: string;
  questionText: string;
  skill: ReadingSkill;
  difficulty: Difficulty;
  activeDurationMs: number;
  firstTryCorrect: boolean;
  clickSequence: ClickEvent[];
  decodedWords: string[];
  /** Words whose nikud was brought back, by their id in `content/bareWords.ts`. */
  revealedWords?: string[];
  suspectedGuess: boolean;
}

/** The part of the save that belongs to one companion. */
export interface CharacterSave {
  pet: PetState;
  appearance: PetAppearance;
  equipped: EquippedItems;
  /** Kept while it waits; the active one uses the setting. */
  petGender?: GenderAddressing;
}

export interface GameState extends CharacterSave {
  schemaVersion: number;
  /** Id of the companion whose `pet`, `appearance` and `equipped` are below. */
  activeCharacter: string;
  /** The other companions, waiting to return. */
  parkedCharacters: Record<string, CharacterSave>;
  inventory: InventoryState;
  wallet: WalletState;
  settings: ParentSettings;
  progress: ProgressState;
  attempts: AttemptRecord[];
  /** When a parent last saved a backup. */
  lastBackupAt: string | null;
  /** Personal questions written by the parents. */
  customQuestions: ContentItem[];
}

export interface ContentOption {
  id: string;
  text: string;
  isCorrect: boolean;
  /** Shown instead of the text in read-and-do tasks, or beside it when matching. */
  picture?: ArtName;
}

export interface ContentItem {
  id: string;
  status: 'draft' | 'approved';
  difficulty: Difficulty;
  type: QuestionType;
  skill: ReadingSkill;
  world: string;
  commercialPack?: boolean;
  storyGroupId?: string | null;
  storyOrder?: number | null;
  text: string;
  question: string;
  hintSentence?: string;
  explanation?: string;
  syllables?: Record<string, string[]>;
  options: ContentOption[];
  /** Option ids that must be tapped in this order (multi-step tasks). */
  sequence?: string[];
  /** Riddle clues, opened one by one. `text` holds all of them. */
  clues?: string[];
  /** First word of the sentence in a word-order game. */
  starter?: string;
  /** The picture hidden in the dark in a spotlight game. */
  hiddenPicture?: ArtName;
  /** Word with one voweled letter left out, for `missing_letter` items. */
  missingWord?: { before: string; after: string; picture?: ArtName };
}
