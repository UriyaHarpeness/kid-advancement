import { useEffect, useState, type RefObject } from 'react';
import type { GameState } from '../../domain/types';
import { computeReadingDelayMs } from '../../domain/progression';
import { ENDING_COINS } from '../../domain/rewards';
import { formatPetText } from '../../content';
import { endingKey, endingKeys, type Adventure } from '../../content/adventures';
import { characterOf } from '../../characters';
import { Avatar } from '../../characters/Avatar';
import { Art } from '../../ui/Art';
import { Confetti } from '../../ui/Confetti';
import { Icon } from '../../ui/Icon';
import { Coin } from '../../ui/widgets';
import { Scene } from '../room/Scene';
import { saveActiveAdventure, type ActiveAdventure } from '../../storage/storage';
import { useScrollReset } from '../../ui/useScrollReset';
import { useWakeLock } from '../../ui/useWakeLock';
import { HelpText, WordSheet } from '../reading/WordHelp';

interface AdventureViewProps {
  /** The element that scrolls. */
  scroller: RefObject<HTMLElement | null>;
  state: GameState;
  adventures: Adventure[];
  initialAdventure?: ActiveAdventure | null;
  /** Returns whether this ending is new, and whether the rabbit grew. */
  onEnding: (key: string) => { isNew: boolean; grew: boolean };
  onStep: () => void;
  /** The child chose the way from one page to the next. */
  onChoose: (adventure: Adventure, from: string, to: string) => void;
  onRestart: (adventureId: string) => void;
  onHelpWord?: (word: string) => void;
  onExit: () => void;
}

export function AdventureView({ scroller, state, adventures, initialAdventure, onEnding, onStep, onChoose, onRestart, onHelpWord, onExit }: AdventureViewProps) {
  const [open, setOpen] = useState<Adventure | null>(() => {
    if (!initialAdventure) return null;
    const found = adventures.find((a) => a.id === initialAdventure.adventureId);
    return found && found.pages[initialAdventure.pageId] ? found : null;
  });
  const [pageId, setPageId] = useState(() => initialAdventure?.pageId ?? 'start');
  const [result, setResult] = useState<{ isNew: boolean; grew: boolean } | null>(null);
  const [ready, setReady] = useState(false);
  const [word, setWord] = useState<string | null>(null);
  const { settings } = state;
  const found = state.inventory.foundEndings;
  const page = open?.pages[pageId];
  const text = page ? formatPetText(page.text, state.pet.name) : '';

  useScrollReset(scroller, `${open?.id}/${pageId}`);
  useWakeLock(Boolean(open));

  useEffect(() => {
    if (open && page && !page.ending) saveActiveAdventure({ adventureId: open.id, pageId });
    else saveActiveAdventure(null);
  }, [open, page, pageId]);

  // A short pause, so that a choice is made after reading and not before.
  useEffect(() => {
    setReady(false);
    if (!text) return;
    const timer = window.setTimeout(
      () => setReady(true),
      computeReadingDelayMs({ text, question: '' }, settings.readingDelaySeconds),
    );
    return () => window.clearTimeout(timer);
  }, [text, settings.readingDelaySeconds]);

  const { bookmarks } = state.progress;
  const canContinue = (a: Adventure) => Boolean(a.pages[bookmarks[a.id] ?? '']?.choices);

  function openAt(adventure: Adventure, page: string) {
    onStep();
    setResult(null);
    setPageId(page);
    setOpen(adventure);
  }

  function restart(adventure: Adventure) {
    onRestart(adventure.id);
    openAt(adventure, 'start');
  }

  function choose(to: string) {
    if (!open) return;
    setPageId(to);
    const isEnding = Boolean(open.pages[to]?.ending);
    onChoose(open, pageId, to);
    if (isEnding) setResult(onEnding(endingKey(open.id, to)));
    else onStep();
  }

  if (!open || !page) {
    return (
      <div className="page">
        <header className="screen-head">
          <h1>לְאָן נֵצֵא?</h1>
          <button type="button" className="round-btn" onClick={onExit} aria-label="חזרה לחדר">
            <Icon name="close" />
          </button>
        </header>
        <div className="tiles">
          {adventures.map((a) => {
            const keys = endingKeys(a);
            const count = keys.filter((k) => found.includes(k)).length;
            return (
              <button key={a.id} type="button" className="tile" onClick={() => openAt(a, canContinue(a) ? bookmarks[a.id]! : 'start')}>
                <span className="tile-pic" aria-hidden="true"><Art name={a.cover} /></span>
                <span className="tile-name">{a.title}</span>
                {canContinue(a) && <span className="tile-state">מַמְשִׁיכִים</span>}
                <span className="book-dots" role="img" aria-label={`${count} סופים מתוך ${keys.length}`}>
                  {keys.map((k) => <i key={k} className={found.includes(k) ? 'on' : ''} />)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="reading adventure">
      <header className="reading-head">
        <button type="button" className="round-btn" onClick={() => setOpen(null)} aria-label="חזרה להרפתקאות">
          <Icon name="close" />
        </button>
        <h1>{open.title}</h1>
        <Coin amount={state.wallet.balance} />
      </header>
      {result?.isNew && <Confetti />}
      <div className="reading-body" key={pageId}>
        <section className="text-pane">
          <div className="text-card">
            <p style={{ fontSize: `${1.4 * settings.fontScale}rem`, lineHeight: settings.lineHeight }}>
              <HelpText
                text={text}
                settings={settings}
                onOpen={(w) => {
                  setWord(w);
                  onHelpWord?.(w);
                }}
              />
            </p>
          </div>
          <div className="adventure-stage">
            <Scene id={open.scene} />
            <Avatar state={state} mood={page.ending ? 'happy' : 'idle'} />
            <Art name={page.ending?.art ?? open.cover} className="stage-prop" />
          </div>
        </section>

        {page.ending ? (
          <section className="answer-pane adventure-end">
            <div className="ending-card">
              <Art name={page.ending.art} />
              <span>{result?.isNew ? 'סוֹף חָדָשׁ!' : 'סוֹף מֻכָּר'}<strong>{page.ending.title}</strong></span>
              {result?.isNew && <span className="reward-coins">+<Coin amount={ENDING_COINS} /></span>}
            </div>
            {result?.grew && <p className="done-stage">{characterOf(state).words.grew}</p>}
            <button type="button" className="big-btn" onClick={() => restart(open)}>דֶּרֶךְ אַחֶרֶת</button>
            <button type="button" className="soft-btn" onClick={() => setOpen(null)}>לְכָל הַהַרְפַּתְקָאוֹת</button>
          </section>
        ) : (
          <section className="answer-pane">
            <h2 className="question-prompt">מַה נַּעֲשֶׂה?</h2>
            <div className="options">
              {page.choices?.map(([label, to]) => (
                <button key={to} type="button" className="option-btn" disabled={!ready} onClick={() => choose(to)}>
                  {label}
                </button>
              ))}
            </div>
            {pageId !== 'start' && (
              <button type="button" className="soft-btn restart-btn" onClick={() => restart(open)}>מֵהַהַתְחָלָה</button>
            )}
          </section>
        )}
      </div>
      {word && <WordSheet word={word} settings={settings} onClose={() => setWord(null)} />}
    </div>
  );
}
