import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type {
  ActiveSession,
  ActivityMode,
  ClickEvent,
  ContentItem,
  GameState,
  RoundSoFar,
} from '../../domain/types';
import type { CompletedItem } from '../../domain/rewards';
import {
  computeReadingDelayMs,
  computeReward,
  detectSuspectedGuess,
  mistakePauseMs,
  shuffleArray,
} from '../../domain/progression';
import { ACTIVITIES } from '../../domain/activities';
import { chooseBareWords } from '../../domain/wordProgress';
import { findBareWord } from '../../content/bareWords';
import { formatPetText } from '../../content';
import { loadActiveSession, saveActiveSession } from '../../storage/storage';
import { Avatar } from '../../characters/Avatar';
import { playSound } from '../../audio/soundEngine';
import { Coin } from '../../ui/widgets';
import { Icon } from '../../ui/Icon';
import { Art } from '../../ui/Art';
import { useWakeLock } from '../../ui/useWakeLock';
import { BOARDS, type BoardProps } from './boards';
import { HelpText, WordSheet } from './WordHelp';

interface ReadingSessionViewProps {
  state: GameState;
  item: ContentItem;
  mode: ActivityMode;
  roundIndex: number;
  roundTarget: number;
  /** Kept with the open question, so a reload does not lose it. */
  soFar: RoundSoFar;
  /** Called once, as soon as the item is solved, so the reward is never lost. */
  onSolved: (result: CompletedItem) => void;
  onNext: () => void;
  onExit: () => void;
}

const TICK_MS = 200;

/** Never leaves words or pictures in the solved order. */
function shuffleOptions(item: ContentItem): string[] {
  const ids = item.options.map((o) => o.id);
  const shuffled = shuffleArray(ids);
  const isSolved = shuffled.every((id, i) => id === ids[i]);
  return isSolved && ACTIVITIES[item.type].hideSolvedOrder ? shuffled.reverse() : shuffled;
}

export function ReadingSessionView(props: ReadingSessionViewProps) {
  const { state, item, mode, roundIndex, roundTarget, soFar, onSolved, onNext, onExit } = props;
  const { settings } = state;

  const [session, setSession] = useState<ActiveSession>(() => {
    const saved = loadActiveSession();
    if (saved && saved.questionId === item.id && !saved.solved) return saved;
    const delayMs = computeReadingDelayMs(item, settings.readingDelaySeconds);
    return {
      questionId: item.id,
      optionsOrder: shuffleOptions(item),
      wrongClicks: [],
      startedAt: Date.now(),
      activeElapsedMs: 0,
      delayDurationMs: delayMs,
      delayCompleted: delayMs === 0,
      decodedWords: [],
      clickSequence: [],
      stepsDone: [],
      mode,
      roundIndex,
      roundTarget,
      soFar,
    };
  });
  // Chosen once, so the text does not change under the child's eyes.
  const [bareWords] = useState(() => chooseBareWords(item, state));
  const revealed = session.revealed ?? [];
  const stillBare = session.glasses ? [] : bareWords.filter((id) => !revealed.includes(id));
  const [reward, setReward] = useState<{ coins: number; stars: number } | null>(null);
  const [openWord, setOpenWord] = useState<string | null>(null);
  const solved = reward !== null;
  /** Length of the stop after the last mistake, or 0. */
  const [pause, setPause] = useState(0);
  const solvedRef = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);

  useWakeLock(true);

  useEffect(() => {
    if (pause === 0) return;
    const timer = window.setTimeout(() => setPause(0), pause);
    return () => window.clearTimeout(timer);
  }, [pause]);

  useEffect(() => {
    if (!solvedRef.current) saveActiveSession(session);
  }, [session]);

  useEffect(() => {
    // Without preventScroll the browser runs after the panel while it is still sliding in.
    if (solved) nextRef.current?.focus({ preventScroll: true });
  }, [solved]);

  // Counts only time in which the game is really on screen.
  useEffect(() => {
    if (solved) return;
    let focused = true;
    const onBlur = () => (focused = false);
    const onFocus = () => (focused = true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(() => {
      if (!focused || document.visibilityState !== 'visible') return;
      setSession((prev) => {
        const activeElapsedMs = prev.activeElapsedMs + TICK_MS;
        return {
          ...prev,
          activeElapsedMs,
          delayCompleted: prev.delayCompleted || activeElapsedMs >= prev.delayDurationMs,
        };
      });
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [solved]);

  const options = useMemo(
    () => session.optionsOrder.flatMap((id) => item.options.filter((o) => o.id === id)),
    [item.options, session.optionsOrder],
  );

  const fill = (text: string) => formatPetText(text, state.pet.name);
  const isMale = settings.addressing === 'male';
  const stepsDone = session.stepsDone ?? [];
  const wrongCount = session.wrongClicks.length;
  const text = fill(item.text);
  const question = fill(item.question);
  const hintSentence = wrongCount >= 2 && item.hintSentence ? fill(item.hintSentence) : null;
  // Only a hint that can really be highlighted. In a task it is the instruction itself.
  const hint = hintSentence && (text.includes(hintSentence) || question === hintSentence) ? hintSentence : null;
  const { Board, Above, retry } = BOARDS[item.type];
  const cluesShown = session.cluesShown ?? 1;

  function clickEvent(optionId: string, isCorrect: boolean): ClickEvent {
    return {
      optionId,
      isCorrect,
      elapsedMsFromStart: session.activeElapsedMs,
      elapsedMsFromUnlock: Math.max(0, session.activeElapsedMs - session.delayDurationMs),
    };
  }

  function answer(optionId: string, isCorrect: boolean, isLast: boolean) {
    if (!session.delayCompleted || pause > 0 || solvedRef.current || stepsDone.includes(optionId)) return;
    const clickSequence = [...session.clickSequence, clickEvent(optionId, isCorrect)];

    if (!isCorrect) {
      playSound('wrong', settings.soundEnabled);
      // Parents who turned waiting off get none here either.
      if (settings.readingDelaySeconds !== 0) {
        const [before, now] = [clickSequence.at(-2), clickSequence.at(-1)!];
        const quick = now.elapsedMsFromUnlock - (before?.elapsedMsFromUnlock ?? 0) < 1500;
        setPause(mistakePauseMs(wrongCount + 1, quick, item.type === 'match_pairs' || item.type === 'order_words'));
      }
      setSession((prev) => ({
        ...prev,
        wrongClicks: [...prev.wrongClicks, optionId],
        clickSequence,
        // A mistake in a riddle opens another clue.
        cluesShown: (prev.cluesShown ?? 1) + 1,
      }));
      return;
    }

    const nextSteps = [...stepsDone, optionId];
    if (!isLast) {
      playSound('click', settings.soundEnabled);
      // A picture that was tapped too early may be right for the next step.
      setSession((prev) => ({ ...prev, stepsDone: nextSteps, clickSequence }));
      return;
    }

    solvedRef.current = true;
    playSound('success', settings.soundEnabled);
    const firstTryCorrect = wrongCount === 0;
    const { coins, xp } = computeReward(wrongCount);
    setSession((prev) => ({ ...prev, stepsDone: nextSteps, clickSequence }));
    const stars = Math.max(1, 3 - wrongCount);
    setReward({ coins, stars });
    onSolved({
      attempt: {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ts: new Date().toISOString(),
        questionId: item.id,
        questionText: question,
        skill: item.skill,
        difficulty: item.difficulty,
        activeDurationMs: session.activeElapsedMs,
        firstTryCorrect,
        clickSequence,
        decodedWords: session.decodedWords,
        revealedWords: revealed,
        suspectedGuess: detectSuspectedGuess(item, clickSequence),
      },
      coins,
      xp,
      stars,
      storyGroupId: item.storyGroupId,
      item,
      shownText: item.clues ? item.clues.slice(0, cluesShown).join(' ') : item.text,
      bare: bareWords,
      helped: [...revealed, ...session.decodedWords.flatMap((w) => findBareWord(w)?.id ?? [])],
      glasses: session.glasses ?? false,
    });
  }

  function decode(word: string) {
    setOpenWord(word);
    setSession((prev) =>
      prev.decodedWords.includes(word) ? prev : { ...prev, decodedWords: [...prev.decodedWords, word] },
    );
  }

  function reveal(id: string) {
    playSound('click', settings.soundEnabled);
    setSession((prev) => ({ ...prev, revealed: [...(prev.revealed ?? []), id] }));
  }

  function renderText(text: string): ReactNode {
    const withHelp = (part: string) => <HelpText text={part} settings={settings} onOpen={decode} bare={stillBare} onReveal={reveal} />;
    const at = hint ? text.indexOf(hint) : -1;
    if (!hint || at < 0) return withHelp(text);
    return (
      <>
        {withHelp(text.slice(0, at))}
        <mark>{withHelp(hint)}</mark>
        {withHelp(text.slice(at + hint.length))}
      </>
    );
  }

  const textStyle: CSSProperties = {
    fontSize: `${1.4 * settings.fontScale}rem`,
    lineHeight: settings.lineHeight,
  };
  const delayPct = session.delayDurationMs
    ? Math.min(100, (session.activeElapsedMs / session.delayDurationMs) * 100)
    : 100;

  const board: BoardProps = {
    item,
    options,
    ready: session.delayCompleted && pause === 0,
    solved,
    stepsDone,
    wrongClicks: session.wrongClicks,
    textStyle,
    fill,
    onAnswer: answer,
    onTouch: () => playSound('click', settings.soundEnabled),
  };

  return (
    <div className="reading">
      <header className="reading-head">
        <button type="button" className="round-btn" onClick={onExit} aria-label="חזרה לחדר">
          <Icon name="close" />
        </button>
        <div className="trail" role="img" aria-label={`משימה ${roundIndex + 1} מתוך ${roundTarget}`}>
          {Array.from({ length: roundTarget }, (_, i) => (
            <span key={i} className={i < roundIndex || (i === roundIndex && solved) ? 'done' : i === roundIndex ? 'now' : ''}>
              <Art name="carrot" />
            </span>
          ))}
        </div>
        <Coin amount={state.wallet.balance} />
      </header>

      <div className="reading-body">
        <section className="text-pane">
          <div className={`text-card ${pause > 0 ? 'look-again' : ''}`}>
            {item.clues ? (
              <ol className="clues" style={textStyle}>
                {item.clues.map((clue, i) =>
                  i < cluesShown ? (
                    <li key={i}><Art name="search" /><span>{renderText(fill(clue))}</span></li>
                  ) : (
                    <li key={i} className="clue-closed"><Art name="search" /><span aria-label="רמז סגור">?</span></li>
                  ),
                )}
              </ol>
            ) : (
              <p style={textStyle} className={item.type === 'bare_word' ? 'one-word' : undefined}>{renderText(text)}</p>
            )}
            {bareWords.length > 0 && (
              <button type="button" className={`soft-btn glasses-btn ${stillBare.length === 0 ? 'keep-room' : ''}`} onClick={() => setSession((prev) => ({ ...prev, glasses: true }))}>
                <Art name="sunglasses" /> מִשְׁקְפֵי קֶסֶם
              </button>
            )}
            {item.clues && cluesShown < item.clues.length && (
              <button
                type="button"
                className="soft-btn"
                onClick={() => setSession((prev) => ({ ...prev, cluesShown: (prev.cluesShown ?? 1) + 1 }))}
              >
                עוֹד רֶמֶז
              </button>
            )}
          </div>
          <div className="reader-rabbit">
            <Avatar state={state} mood={solved ? 'happy' : 'reading'} />
          </div>
        </section>

        <section className="answer-pane">
          <h2 className="question-prompt" style={{ lineHeight: settings.lineHeight }}>
            {hint === question ? <mark>{question}</mark> : question}
          </h2>

          {Above && <Above {...board} />}

          <div className="status-line" aria-live="polite">
            {!session.delayCompleted ? (
              <div className="wait">
                <span>{isMale ? 'קְרָא קֹדֶם' : 'קִרְאִי קֹדֶם'}</span>
                <div className="wait-track">
                  <div style={{ width: `${delayPct}%` }} />
                </div>
              </div>
            ) : wrongCount > 0 ? (
              <span className={`retry ${solved ? 'keep-room' : ''}`}>
                {retry ? retry
                  : item.clues ? 'כִּמְעַט! הָרְמָזִים יַעַזְרוּ'
                  : hint
                  ? isMale ? 'הִסְתַּכֵּל בַּחֵלֶק הַמֻּדְגָּשׁ' : 'הִסְתַּכְּלִי בַּחֵלֶק הַמֻּדְגָּשׁ'
                  : isMale ? 'כִּמְעַט! חֲזֹר אֶל הַטֶּקְסְט וְנַסֵּה שׁוּב' : 'כִּמְעַט! חִזְרִי אֶל הַטֶּקְסְט וְנַסִּי שׁוּב'}
              </span>
            ) : null}
          </div>

          <Board {...board} />
        </section>
      </div>

      {reward && (
        <footer className="reward" role="status">
          <div className="reward-top">
            <span className="stars" role="img" aria-label={`${reward.stars} כוכבים`}>
              {[1, 2, 3].map((n) => (
                <span key={n} className={n <= reward.stars ? 'on' : ''}>★</span>
              ))}
            </span>
            <span className="reward-coins">+<Coin amount={reward.coins} /></span>
          </div>
          {item.explanation && <p>{fill(item.explanation)}</p>}
          <button ref={nextRef} type="button" className="big-btn" onClick={onNext}>
            הָלְאָה
          </button>
        </footer>
      )}

      {openWord && <WordSheet word={openWord} settings={settings} onClose={() => setOpenWord(null)} />}
    </div>
  );
}
