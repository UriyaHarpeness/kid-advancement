import { useState, type ComponentType, type CSSProperties, type PointerEvent } from 'react';
import type { ContentItem, ContentOption, QuestionType } from '../../domain/types';
import { Art } from '../../ui/Art';

export interface BoardProps {
  item: ContentItem;
  /** The options in the order they are shown. */
  options: ContentOption[];
  /** False while the child is still reading. */
  ready: boolean;
  solved: boolean;
  /** Correct steps so far, in order. */
  stepsDone: string[];
  wrongClicks: string[];
  textStyle: CSSProperties;
  fill: (text: string) => string;
  /** Reports a tap. `isLast` means that a correct answer solves the item. */
  onAnswer: (optionId: string, isCorrect: boolean, isLast: boolean) => void;
  /** A tap that is not an answer yet. */
  onTouch: () => void;
}

/** Tapping options: one right answer, or several steps in order. */
function OptionsBoard({ item, options, ready, solved, stepsDone, wrongClicks, fill, onAnswer }: BoardProps) {
  const isPicture = item.options.some((o) => o.picture);
  const isOrder = item.type === 'order_words';
  const { sequence } = item;
  return (
    <div className={isPicture ? 'options pictures' : isOrder ? 'options words' : 'options'}>
      {options.map((opt) => {
        const done = stepsDone.includes(opt.id) || (solved && !sequence && opt.isCorrect);
        const wrong = !sequence && wrongClicks.includes(opt.id);
        const isNext = sequence?.[stepsDone.length] === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            className={`option-btn ${done ? 'right' : ''} ${wrong ? 'wrong' : ''} ${isOrder && !solved && wrongClicks.length >= 2 && isNext ? 'nudge' : ''}`}
            disabled={!ready || done || wrong || solved}
            onClick={() => onAnswer(opt.id, sequence ? isNext : opt.isCorrect, !sequence || stepsDone.length + 1 === sequence.length)}
            aria-label={isPicture ? opt.text : undefined}
          >
            {isPicture && opt.picture ? <Art name={opt.picture} /> : fill(opt.text)}
          </button>
        );
      })}
    </div>
  );
}

function MatchBoard({ item, options, ready, stepsDone, onAnswer, onTouch }: BoardProps) {
  const [picked, setPicked] = useState<{ id: string; side: 'word' | 'picture' } | null>(null);

  function handlePair(id: string, side: 'word' | 'picture') {
    if (!picked || picked.side === side) {
      onTouch();
      setPicked({ id, side });
      return;
    }
    setPicked(null);
    onAnswer(id, picked.id === id, stepsDone.length + 1 === item.options.length);
  }

  return (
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
                disabled={!ready || done}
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
  );
}

function SentenceSoFar({ item, stepsDone, textStyle }: BoardProps) {
  const words = (item.sequence ?? []).map((id) => item.options.find((o) => o.id === id)?.text);
  return (
    <div className="sentence-box" style={textStyle}>
      <p className="sentence" aria-live="polite">
        <span>{item.starter}</span>
        {words.map((word, i) => (
          <span key={i} className={i < stepsDone.length ? 'placed' : 'gap'}>{i < stepsDone.length ? word : ''}</span>
        ))}
      </p>
      {/* Keeps the height of the whole sentence, so the words below never move. */}
      <p className="sentence sentence-room" aria-hidden="true">
        {[item.starter, ...words].map((word, i) => <span key={i}>{word}</span>)}
      </p>
    </div>
  );
}

function StepsSoFar({ item, stepsDone }: BoardProps) {
  if (!item.sequence) return null;
  return (
    <div className="steps" role="img" aria-label={`בוצעו ${stepsDone.length} מתוך ${item.sequence.length} צעדים`}>
      {item.sequence.map((_, i) => (
        <span key={i} className={i < stepsDone.length ? 'filled' : ''}>
          {i < stepsDone.length ? <Art name={item.options.find((o) => o.id === stepsDone[i])!.picture!} /> : i + 1}
        </span>
      ))}
    </div>
  );
}

/**
 * A dark scene with a picture hiding in it. Moving a finger (or the mouse)
 * moves a circle of light, like a flashlight beam; the child finds the
 * picture, reads it, and then taps the matching word below.
 */
/** Where the picture hides, fixed per question so a re-render or a rotation never moves it. */
function hidingPlace(id: string) {
  const n = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  // Always at mid height, so a low screen does not cut it off.
  return { x: n % 2 ? 24 : 76, y: 50 };
}

function SpotlightBoard(props: BoardProps) {
  const { item, onTouch } = props;
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  function move(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({
      x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
    });
  }

  const hidden = hidingPlace(item.id);
  // The beam starts on the other side, so the child has to search.
  const x = pos?.x ?? 100 - hidden.x;
  const y = pos?.y ?? 100 - hidden.y;
  return (
    <div className="spotlight">
      <div
        className="spotlight-scene"
        onPointerMove={move}
        onPointerDown={(e) => {
          move(e);
          onTouch();
        }}
        role="img"
        aria-label="סְצֵנָה חֲשֵׁכָה עִם פָּנָס"
      >
        {item.hiddenPicture && (
          <span className="spotlight-find" style={{ left: `${hidden.x}%`, top: `${hidden.y}%` }}>
            <Art name={item.hiddenPicture} />
          </span>
        )}
        <div
          className="spotlight-dark"
          style={{
            background: `radial-gradient(circle at ${x}% ${y}%, transparent 0 58px, rgba(7, 8, 26, 0.95) 102px)`,
          }}
        />
      </div>
      <OptionsBoard {...props} />
    </div>
  );
}

/**
 * A big voweled word with one letter missing (and an optional picture beside
 * it). When the child taps the right voweled letter, it pops into the slot.
 */
function MissingLetterBoard(props: BoardProps) {
  const { item, solved } = props;
  const mw = item.missingWord;
  const answer = item.options.find((o) => o.isCorrect)?.text ?? '';
  return (
    <div className="missing-letter">
      {mw && (
        <div className="missing-word-box" aria-live="polite">
          {mw.picture && <Art name={mw.picture} className="missing-word-pic" />}
          <span className="missing-word-text">
            {mw.before}
            <span className={`missing-slot ${solved ? 'filled' : ''}`}>{solved ? answer : ''}</span>
            {mw.after}
          </span>
        </div>
      )}
      <OptionsBoard {...props} />
    </div>
  );
}

interface BoardDef {
  Board: ComponentType<BoardProps>;
  /** Shown between the question and the board. */
  Above?: ComponentType<BoardProps>;
  /** Replaces the usual words after a mistake. */
  retry?: string;
}

const options: BoardDef = { Board: OptionsBoard };

/** How each kind of activity looks. Its rules are in `domain/activities.ts`. */
export const BOARDS: Record<QuestionType, BoardDef> = {
  reading_mcq: options,
  sentence_completion: options,
  true_false: options,
  riddle: options,
  story_part: options,
  read_and_do: { Board: OptionsBoard, Above: StepsSoFar },
  match_pairs: { Board: MatchBoard, retry: 'כִּמְעַט! אוּלַי תְּמוּנָה אַחֶרֶת?' },
  bare_word: { Board: OptionsBoard, retry: 'כִּמְעַט! לְחִיצָה עַל הַמִּלָּה מַחְזִירָה אֶת הַנִּקּוּד' },
  order_words: { Board: OptionsBoard, Above: SentenceSoFar, retry: 'כִּמְעַט! אֵיזוֹ מִלָּה מַתְאִימָה עַכְשָׁו?' },
  odd_one_out: { Board: OptionsBoard, retry: 'כִּמְעַט! אֵיזוֹ מִלָּה לֹא שַׁיֶּכֶת לַקְּבוּצָה?' },
  rhyme: { Board: OptionsBoard, retry: 'כִּמְעַט! אֵיזוֹ מִלָּה נִגְמֶרֶת בְּאוֹתוֹ צְלִיל?' },
  opposite: { Board: OptionsBoard, retry: 'כִּמְעַט! מָה הֲכִי שׁוֹנֶה?' },
  spotlight: { Board: SpotlightBoard, retry: 'כִּמְעַט! מָה רוֹאִים בְּאוֹר הַפָּנָס?' },
  missing_letter: { Board: MissingLetterBoard, retry: 'כִּמְעַט! אֵיזֶה נִקּוּד מַתְאִים לָאוֹת?' },
};
