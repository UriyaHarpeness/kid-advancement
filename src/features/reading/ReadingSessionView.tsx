import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type {
  ActiveSession,
  ActivityMode,
  AttemptRecord,
  ClickEvent,
  ContentItem,
  GameState,
} from '../../domain/types';
import {
  computeReadingDelayMs,
  computeReward,
  detectSuspectedGuess,
  shuffleArray,
} from '../../domain/progression';
import { formatPetText } from '../../content';
import { SYLLABLES } from '../../content/syllables';
import { loadActiveSession, saveActiveSession } from '../../storage/storage';
import { RabbitSvg } from '../../pet/RabbitSvg';
import { playSound } from '../../audio/soundEngine';
import { Coin, Sheet } from '../../ui/widgets';
import { Icon } from '../../ui/Icon';
import { Art } from '../../ui/Art';
import { speakWord, useHebrewVoice } from '../../audio/speech';

export interface CompletedItem {
  attempt: AttemptRecord;
  coins: number;
  xp: number;
  stars: number;
  storyGroupId?: string | null;
}

interface ReadingSessionViewProps {
  state: GameState;
  item: ContentItem;
  mode: ActivityMode;
  roundIndex: number;
  roundTarget: number;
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
  return isSolved && (item.type === 'match_pairs' || item.type === 'order_words') ? shuffled.reverse() : shuffled;
}

export function ReadingSessionView(props: ReadingSessionViewProps) {
  const { state, item, mode, roundIndex, roundTarget, onSolved, onNext, onExit } = props;
  const { settings } = state;

  const [session, setSession] = useState<ActiveSession>(() => {
    const saved = loadActiveSession();
    if (saved && saved.questionId === item.id) return saved;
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
    };
  });
  const [reward, setReward] = useState<{ coins: number; stars: number } | null>(null);
  const [openWord, setOpenWord] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ id: string; side: 'word' | 'picture' } | null>(null);
  const voice = useHebrewVoice();
  const solved = reward !== null;
  const solvedRef = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!solvedRef.current) saveActiveSession(session);
  }, [session]);

  useEffect(() => {
    if (solved) nextRef.current?.focus();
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
  const hint = wrongCount >= 2 && !solved && item.hintSentence ? fill(item.hintSentence) : null;
  const isPictureTask = item.type === 'read_and_do';
  const isMatch = item.type === 'match_pairs';
  const isOrder = item.type === 'order_words';
  const cluesShown = solved ? Infinity : (session.cluesShown ?? 1);
  const canSpeak = settings.wordAudioEnabled && voice !== null;

  function clickEvent(optionId: string, isCorrect: boolean): ClickEvent {
    return {
      optionId,
      isCorrect,
      elapsedMsFromStart: session.activeElapsedMs,
      elapsedMsFromUnlock: Math.max(0, session.activeElapsedMs - session.delayDurationMs),
    };
  }

  function handlePair(id: string, side: 'word' | 'picture') {
    if (!session.delayCompleted || solvedRef.current || stepsDone.includes(id)) return;
    if (!picked || picked.side === side) {
      playSound('click', settings.soundEnabled);
      setPicked({ id, side });
      return;
    }
    setPicked(null);
    const isCorrect = picked.id === id;
    answer(id, isCorrect, isCorrect && stepsDone.length + 1 === item.options.length);
  }

  function handleOption(optionId: string) {
    if (!session.delayCompleted || solvedRef.current || stepsDone.includes(optionId)) return;
    const isCorrect = item.sequence
      ? item.sequence[stepsDone.length] === optionId
      : item.options.some((o) => o.id === optionId && o.isCorrect);
    if (!item.sequence && session.wrongClicks.includes(optionId)) return;

    answer(optionId, isCorrect, !item.sequence || stepsDone.length + 1 === item.sequence.length);
  }

  function answer(optionId: string, isCorrect: boolean, isLast: boolean) {
    const clickSequence = [...session.clickSequence, clickEvent(optionId, isCorrect)];

    if (!isCorrect) {
      playSound('wrong', settings.soundEnabled);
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
    saveActiveSession(null);
    playSound('success', settings.soundEnabled);
    const firstTryCorrect = wrongCount === 0;
    const { coins, xp } = computeReward(firstTryCorrect);
    setSession((prev) => ({ ...prev, stepsDone: nextSteps, clickSequence }));
    const stars = Math.max(1, 3 - wrongCount);
    setReward({ coins, stars });
    onSolved({
      attempt: {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ts: new Date().toISOString(),
        questionId: item.id,
        questionText: fill(item.question),
        skill: item.skill,
        difficulty: item.difficulty,
        activeDurationMs: session.activeElapsedMs,
        firstTryCorrect,
        clickSequence,
        decodedWords: session.decodedWords,
        suspectedGuess: detectSuspectedGuess(item, clickSequence),
      },
      coins,
      xp,
      stars,
      storyGroupId: item.storyGroupId,
    });
  }

  function decode(word: string) {
    setOpenWord(word);
    setSession((prev) =>
      prev.decodedWords.includes(word) ? prev : { ...prev, decodedWords: [...prev.decodedWords, word] },
    );
  }

  function renderText(text: string): ReactNode {
    const withHelp = (part: string) =>
      part.split(/([\u0591-\u05EA]+)/).map((word, i) => {
        const hasSyllables = settings.decodingHelperEnabled && SYLLABLES.has(word);
        if (!/[\u05D0-\u05EA]/.test(word) || (!hasSyllables && !canSpeak)) return word;
        // A span, so that the comma after a word never drops to the next line.
        return (
          <span
            key={i}
            role="button"
            tabIndex={hasSyllables ? 0 : -1}
            className={hasSyllables ? 'help-word' : 'tap-word'}
            onClick={() => decode(word)}
            onKeyDown={(e) => e.key === 'Enter' && decode(word)}
          >
            {word}
          </span>
        );
      });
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
          <div className="text-card">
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
              <p style={textStyle}>{renderText(fill(item.text))}</p>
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
          <div className={`reader-rabbit ${solved ? 'jump' : ''}`}>
            <RabbitSvg
              appearance={state.appearance}
              equipped={state.equipped}
              level={state.pet.level}
              mood={solved ? 'happy' : 'reading'}
            />
          </div>
        </section>

        <section className="answer-pane">
          <h2 className="question-prompt" style={{ lineHeight: settings.lineHeight }}>
            {fill(item.question)}
          </h2>

          {isOrder && (
            <p className="sentence" style={textStyle} aria-live="polite">
              <span>{item.starter}</span>
              {item.sequence?.map((id, i) => (
                <span key={id} className={i < stepsDone.length ? 'placed' : 'gap'}>
                  {i < stepsDone.length ? item.options.find((o) => o.id === id)?.text : ''}
                </span>
              ))}
            </p>
          )}

          {item.sequence && !isOrder && (
            <div className="steps" role="img" aria-label={`בוצעו ${stepsDone.length} מתוך ${item.sequence.length} צעדים`}>
              {item.sequence.map((_, i) => (
                <span key={i} className={i < stepsDone.length ? 'filled' : ''}>
                  {i < stepsDone.length ? <Art name={item.options.find((o) => o.id === stepsDone[i])!.picture!} /> : i + 1}
                </span>
              ))}
            </div>
          )}

          <div className="status-line" aria-live="polite">
            {!session.delayCompleted ? (
              <div className="wait">
                <span>{isMale ? 'קְרָא קֹדֶם' : 'קִרְאִי קֹדֶם'}</span>
                <div className="wait-track">
                  <div style={{ width: `${delayPct}%` }} />
                </div>
              </div>
            ) : wrongCount > 0 && !solved ? (
              <span className="retry">
                {isOrder ? 'כִּמְעַט! אֵיזוֹ מִלָּה מַתְאִימָה עַכְשָׁו?'
                  : isMatch ? 'כִּמְעַט! אוּלַי תְּמוּנָה אַחֶרֶת?'
                  : item.clues ? 'כִּמְעַט! הָרְמָזִים יַעַזְרוּ'
                  : hint
                  ? isMale ? 'הִסְתַּכֵּל בַּחֵלֶק הַמֻּדְגָּשׁ' : 'הִסְתַּכְּלִי בַּחֵלֶק הַמֻּדְגָּשׁ'
                  : isMale ? 'כִּמְעַט! חֲזֹר אֶל הַטֶּקְסְט וְנַסֵּה שׁוּב' : 'כִּמְעַט! חִזְרִי אֶל הַטֶּקְסְט וְנַסִּי שׁוּב'}
              </span>
            ) : null}
          </div>

          {isMatch ? (
            <div className="match">
              {(['word', 'picture'] as const).map((side) => (
                <div key={side} className={`match-${side}s`}>
                  {(side === 'word' ? item.options : options).map((opt, i) => {
                    const done = stepsDone.includes(opt.id);
                    const isPicked = picked?.side === side && picked.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`option-btn ${done ? `right pair-${stepsDone.indexOf(opt.id)}` : ''} ${isPicked ? 'picked' : ''}`}
                        disabled={!session.delayCompleted || done}
                        aria-pressed={isPicked}
                        aria-label={side === 'picture' ? `תמונה ${i + 1}` : undefined}
                        data-option={opt.id}
                        onClick={() => handlePair(opt.id, side)}
                      >
                        {side === 'word' ? opt.text : <Art name={opt.picture!} />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
          <div className={isPictureTask ? 'options pictures' : isOrder ? 'options words' : 'options'}>
            {options.map((opt) => {
              const done = stepsDone.includes(opt.id) || (solved && !item.sequence && opt.isCorrect);
              const wrong = !item.sequence && session.wrongClicks.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`option-btn ${done ? 'right' : ''} ${wrong ? 'wrong' : ''} ${isOrder && !solved && wrongCount >= 2 && item.sequence?.[stepsDone.length] === opt.id ? 'nudge' : ''}`}
                  disabled={!session.delayCompleted || done || wrong || solved}
                  onClick={() => handleOption(opt.id)}
                  aria-label={isPictureTask ? opt.text : undefined}
                >
                  {isPictureTask && opt.picture ? <Art name={opt.picture} /> : fill(opt.text)}
                </button>
              );
            })}
          </div>
          )}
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

      {openWord && (
        <Sheet title="נִקְרָא לְאַט" onClose={() => setOpenWord(null)}>
          <div className="syllables">
            {(SYLLABLES.get(openWord) ?? [openWord]).map((part, i) => <span key={i}>{part}</span>)}
          </div>
          {canSpeak && voice && (
            <button type="button" className="big-btn speak-btn" onClick={() => speakWord(openWord, voice)}>
              <Icon name="sound" /> לִשְׁמֹעַ
            </button>
          )}
        </Sheet>
      )}
    </div>
  );
}
