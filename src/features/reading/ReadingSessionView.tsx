import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveSession,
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
import { loadActiveSession, saveActiveSession } from '../../storage/storage';
import { RabbitSvg, type RabbitMood } from '../../pet/RabbitSvg';
import { playSound } from '../../audio/soundEngine';

interface ReadingSessionViewProps {
  state: GameState;
  item: ContentItem;
  roundIndex: number;
  roundTarget: number;
  onCompleteItem: (result: {
    attempt: AttemptRecord;
    coins: number;
    xp: number;
    storyGroupId?: string | null;
  }) => void;
  onExit: () => void;
}

export function ReadingSessionView({
  state,
  item,
  roundIndex,
  roundTarget,
  onCompleteItem,
  onExit,
}: ReadingSessionViewProps) {
  const [session, setSession] = useState<ActiveSession>(() => {
    const saved = loadActiveSession();
    if (saved && saved.questionId === item.id) {
      return saved;
    }
    const delayMs = computeReadingDelayMs(item, state.settings.readingDelaySeconds);
    const fresh: ActiveSession = {
      questionId: item.id,
      optionsOrder: shuffleArray(item.options.map((o) => o.id)),
      wrongClicks: [],
      startedAt: Date.now(),
      activeElapsedMs: 0,
      delayDurationMs: delayMs,
      delayCompleted: delayMs === 0,
      decodedWords: [],
      clickSequence: [],
    };
    saveActiveSession(fresh);
    return fresh;
  });

  const [solved, setSolved] = useState(false);
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);
  const [decodingWord, setDecodingWord] = useState<{
    word: string;
    parts: string[];
  } | null>(null);
  const isVisibleRef = useRef(true);

  // Sync session to localStorage whenever it changes
  useEffect(() => {
    if (!solved) {
      saveActiveSession(session);
    }
  }, [session, solved]);

  // Active timer that pauses when tab/app is hidden or blurred
  useEffect(() => {
    if (solved) return;

    const handleVisibility = () => {
      isVisibleRef.current = document.visibilityState === 'visible';
    };
    const handleBlur = () => {
      isVisibleRef.current = false;
    };
    const handleFocus = () => {
      isVisibleRef.current = true;
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    const interval = window.setInterval(() => {
      if (!isVisibleRef.current) return;
      setSession((prev) => {
        const nextElapsed = prev.activeElapsedMs + 200;
        const delayCompleted =
          prev.delayCompleted || nextElapsed >= prev.delayDurationMs;
        return {
          ...prev,
          activeElapsedMs: nextElapsed,
          delayCompleted,
        };
      });
    }, 200);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [solved]);

  const orderedOptions = useMemo(() => {
    const byId = new Map(item.options.map((o) => [o.id, o]));
    return session.optionsOrder
      .map((id) => byId.get(id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));
  }, [item.options, session.optionsOrder]);

  const formattedText = formatPetText(item.text, state.pet.name);
  const formattedQuestion = formatPetText(item.question, state.pet.name);
  const formattedHint = item.hintSentence
    ? formatPetText(item.hintSentence, state.pet.name)
    : null;
  const formattedExplanation = item.explanation
    ? formatPetText(item.explanation, state.pet.name)
    : null;

  const isMale = state.settings.addressing === 'male';
  const readFirstText = isMale ? 'קְרָא קֹדֶם...' : 'קִרְאִי קֹדֶם...';
  const tryAgainText = isMale ? 'נַסֵּה עוֹד פַּעַם!' : 'נַסִּי עוֹד פַּעַם!';

  const remainingMs = Math.max(0, session.delayDurationMs - session.activeElapsedMs);
  const delayProgress =
    session.delayDurationMs > 0
      ? Math.min(100, (session.activeElapsedMs / session.delayDurationMs) * 100)
      : 100;

  const wrongCount = session.wrongClicks.length;
  const mood: RabbitMood = solved ? 'happy' : 'reading';

  function handleOptionClick(optionId: string) {
    if (!session.delayCompleted || solved) return;
    if (session.wrongClicks.includes(optionId)) return;

    const opt = item.options.find((o) => o.id === optionId);
    if (!opt) return;

    const clickEvent: ClickEvent = {
      optionId,
      isCorrect: opt.isCorrect,
      elapsedMsFromStart: session.activeElapsedMs,
      elapsedMsFromUnlock: Math.max(
        0,
        session.activeElapsedMs - session.delayDurationMs,
      ),
    };

    const nextClicks = [...session.clickSequence, clickEvent];

    if (opt.isCorrect) {
      playSound('success', state.settings.soundEnabled);
      setSolved(true);
      saveActiveSession(null);

      const firstTryCorrect = session.wrongClicks.length === 0;
      const reward = computeReward(firstTryCorrect);
      setRewardBanner(`+${reward.coins} מַטְבְּעוֹת! ${reward.bonusLabel}`);

      const attempt: AttemptRecord = {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ts: new Date().toISOString(),
        questionId: item.id,
        questionText: formattedQuestion,
        skill: item.skill,
        difficulty: item.difficulty,
        activeDurationMs: session.activeElapsedMs,
        firstTryCorrect,
        clickSequence: nextClicks,
        decodedWords: session.decodedWords,
        suspectedGuess: detectSuspectedGuess(item, nextClicks),
      };

      window.setTimeout(() => {
        onCompleteItem({
          attempt,
          coins: reward.coins,
          xp: reward.xp,
          storyGroupId: item.storyGroupId,
        });
      }, 950);
    } else {
      playSound('wrong', state.settings.soundEnabled);
      setSession((prev) => ({
        ...prev,
        wrongClicks: [...prev.wrongClicks, optionId],
        clickSequence: nextClicks,
      }));
    }
  }

  function openDecoder(word: string, parts: string[]) {
    setDecodingWord({ word, parts });
    if (!session.decodedWords.includes(word)) {
      setSession((prev) => ({
        ...prev,
        decodedWords: [...prev.decodedWords, word],
      }));
    }
  }

  const syllableEntries = item.syllables ? Object.entries(item.syllables) : [];

  return (
    <div className="reading-layout">
      <section className="card pet-stage-compact">
        <div className="stage-header">
          <span className="pill">
            מְשִׂימָה {roundIndex + 1} מִתּוֹךְ {roundTarget}
          </span>
          <button type="button" className="btn-secondary" onClick={onExit}>
            לַחֶדֶר
          </button>
        </div>

        <div className="rabbit-wrap-small">
          <RabbitSvg
            appearance={state.appearance}
            equipped={state.equipped}
            level={state.pet.level}
            mood={mood}
          />
        </div>

        {rewardBanner && <div className="reward-banner">{rewardBanner}</div>}
      </section>

      <section className="card question-card">
        {item.type === 'read_and_do' && (
          <div className="mode-badge">קְרָא וַעֲשֵׂה</div>
        )}
        {item.type === 'story_part' && (
          <div className="mode-badge">סִפּוּר בְּהֶמְשֵׁכִים</div>
        )}

        <p
          className="reading-text"
          style={{
            fontSize: `${1.35 * state.settings.fontScale}rem`,
            lineHeight: state.settings.lineHeight,
          }}
        >
          {formattedText}
        </p>

        {wrongCount >= 2 && formattedHint && (
          <div className="hint-box">
            <strong>רֶמֶז מֵהַטֶּקְסְט:</strong> {formattedHint}
          </div>
        )}

        {wrongCount >= 3 && formattedExplanation && (
          <div className="explanation-box">{formattedExplanation}</div>
        )}

        {state.settings.decodingHelperEnabled && syllableEntries.length > 0 && (
          <div className="decoder-bar">
            <span>עֶזְרַת קְרִיאָה:</span>
            {syllableEntries.map(([word, parts]) => (
              <button
                key={word}
                type="button"
                className="btn-chip"
                onClick={() => openDecoder(word, parts)}
              >
                🔍 {word}
              </button>
            ))}
          </div>
        )}

        <h2
          className="question-prompt"
          style={{
            fontSize: `${1.2 * state.settings.fontScale}rem`,
            lineHeight: state.settings.lineHeight,
          }}
        >
          {formattedQuestion}
        </h2>

        {!session.delayCompleted && (
          <div className="delay-box">
            <div className="delay-label">
              {readFirstText} ({Math.ceil(remainingMs / 1000)})
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${delayProgress}%` }}
              />
            </div>
          </div>
        )}

        {wrongCount > 0 && !solved && (
          <p className="gentle-retry">{tryAgainText}</p>
        )}

        <div className="options-grid">
          {orderedOptions.map((opt) => {
            const isWrong = session.wrongClicks.includes(opt.id);
            const isRightSolved = solved && opt.isCorrect;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={!session.delayCompleted || isWrong || solved}
                className={`option-btn ${isWrong ? 'option-wrong' : ''} ${
                  isRightSolved ? 'option-correct' : ''
                }`}
                onClick={() => handleOptionClick(opt.id)}
              >
                {formatPetText(opt.text, state.pet.name)}
              </button>
            );
          })}
        </div>
      </section>

      {decodingWord && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setDecodingWord(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>פֵּרוּק הֲבָרוֹת</h3>
            <div className="syllables-display">
              {decodingWord.parts.map((part, idx) => (
                <span
                  key={idx}
                  className={idx % 2 === 0 ? 'syl-a' : 'syl-b'}
                >
                  {part}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setDecodingWord(null)}
            >
              סְגֹר
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
