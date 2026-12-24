export type Difficulty = 'easy' | 'medium' | 'hard';
export type DifficultySetting = Difficulty | 'mixed';
export type GenderAddressing = 'male' | 'female';
export type ActivityMode = 'mixed' | 'reading_mcq' | 'read_and_do' | 'story';

export type QuestionType =
  | 'reading_mcq'
  | 'read_and_do'
  | 'story_part'
  | 'sentence_completion'
  | 'riddle'
  | 'true_false';

export type ReadingSkill =
  | 'comprehension'
  | 'detail'
  | 'sentence_completion'
  | 'riddle'
  | 'negation'
  | 'true_false'
  | 'instruction'
  | 'story';

export type EarStyle = 'upright' | 'lop' | 'half_lop';
export type FurPattern = 'solid' | 'spotted' | 'belly' | 'ear_tips' | 'sparkles';

export interface PetState {
  name: string;
  xp: number;
  level: number;
  happiness: number;
  fullness: number;
  energy: number;
  lastPlayedAt: string;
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
}

export interface WalletTransaction {
  id: string;
  ts: string;
  amount: number;
  reason: string;
}

export interface WalletState {
  balance: number;
  ledger: WalletTransaction[];
}

export interface ParentSettings {
  difficulty: DifficultySetting;
  activityMode: ActivityMode;
  adaptiveDifficulty: boolean;
  readingDelaySeconds: number | 'auto';
  decodingHelperEnabled: boolean;
  soundEnabled: boolean;
  fontScale: number;
  lineHeight: number;
  addressing: GenderAddressing;
  hiddenQuestionIds: string[];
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

export interface ProgressState {
  shuffleBags: Record<Difficulty, string[]>;
  dailyMission: DailyMission;
  streak: number;
  reviewQueue: ReviewScheduleItem[];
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
  suspectedGuess: boolean;
}

export interface GameState {
  schemaVersion: number;
  pet: PetState;
  appearance: PetAppearance;
  equipped: EquippedItems;
  inventory: InventoryState;
  wallet: WalletState;
  settings: ParentSettings;
  progress: ProgressState;
  attempts: AttemptRecord[];
}

export interface ContentOption {
  id: string;
  text: string;
  isCorrect: boolean;
  actionTarget?: string;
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
}
