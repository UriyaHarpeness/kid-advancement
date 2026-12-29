import { useRef, useState } from 'react';
import type { ContentItem, Difficulty } from '../../domain/types';
import { CUSTOM_PREFIX } from '../../domain/progression';
import { NikudBar } from '../../ui/NikudBar';

interface CustomQuestionFormProps {
  onAdd: (item: ContentItem) => void;
}

/** Lets a parent add personal reading questions (about family, trips, friends) with nikud helper. */
export function CustomQuestionForm({ onAdd }: CustomQuestionFormProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [question, setQuestion] = useState('');
  const [correct, setCorrect] = useState('');
  const [wrong1, setWrong1] = useState('');
  const [wrong2, setWrong2] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [activeField, setActiveField] = useState<'text' | 'question' | 'correct' | 'wrong1' | 'wrong2'>('text');

  const textRef = useRef<HTMLInputElement>(null);
  const questionRef = useRef<HTMLInputElement>(null);
  const correctRef = useRef<HTMLInputElement>(null);
  const wrong1Ref = useRef<HTMLInputElement>(null);
  const wrong2Ref = useRef<HTMLInputElement>(null);

  const refs = { text: textRef, question: questionRef, correct: correctRef, wrong1: wrong1Ref, wrong2: wrong2Ref };
  const values = { text, question, correct, wrong1, wrong2 };
  const setters = { text: setText, question: setQuestion, correct: setCorrect, wrong1: setWrong1, wrong2: setWrong2 };

  const ready = Boolean(text.trim() && question.trim() && correct.trim() && wrong1.trim() && wrong2.trim());

  if (!open) {
    return (
      <div className="panel">
        <div className="set-split">
          <span>
            <strong>שאלה אישית מהבית</strong>
            <small className="muted-text" style={{ display: 'block' }}>למשל על המשפחה, חברים או טיול שעשיתם.</small>
          </span>
          <button type="button" className="soft-btn" onClick={() => setOpen(true)}>הוספת שאלה</button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        const id = `${CUSTOM_PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        onAdd({
          id,
          status: 'approved',
          difficulty,
          type: 'reading_mcq',
          skill: 'comprehension',
          world: 'home',
          text: text.trim(),
          question: question.trim(),
          options: [
            { id: 'a', text: correct.trim(), isCorrect: true },
            { id: 'b', text: wrong1.trim(), isCorrect: false },
            { id: 'c', text: wrong2.trim(), isCorrect: false },
          ],
        });
        setText('');
        setQuestion('');
        setCorrect('');
        setWrong1('');
        setWrong2('');
        setOpen(false);
      }}
    >
      <div className="set-split">
        <h3>הוספת שאלה אישית</h3>
        <button type="button" className="chip" onClick={() => setOpen(false)}>סגירה</button>
      </div>
      <p className="muted-text">אפשר להיעזר בסרגל הניקוד למטה לשדה הפעיל.</p>
      <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
        <input ref={textRef} className="set-input" style={{ width: '100%' }} placeholder="טקסט קצר לקריאה" aria-label="טקסט השאלה" value={text} onFocus={() => setActiveField('text')} onChange={(e) => setText(e.target.value)} />
        <input ref={questionRef} className="set-input" style={{ width: '100%' }} placeholder="השאלה" aria-label="נוסח השאלה" value={question} onFocus={() => setActiveField('question')} onChange={(e) => setQuestion(e.target.value)} />
        <input ref={correctRef} className="set-input" style={{ width: '100%' }} placeholder="התשובה הנכונה" aria-label="התשובה הנכונה" value={correct} onFocus={() => setActiveField('correct')} onChange={(e) => setCorrect(e.target.value)} />
        <input ref={wrong1Ref} className="set-input" style={{ width: '100%' }} placeholder="תשובה לא נכונה 1" aria-label="תשובה לא נכונה 1" value={wrong1} onFocus={() => setActiveField('wrong1')} onChange={(e) => setWrong1(e.target.value)} />
        <input ref={wrong2Ref} className="set-input" style={{ width: '100%' }} placeholder="תשובה לא נכונה 2" aria-label="תשובה לא נכונה 2" value={wrong2} onFocus={() => setActiveField('wrong2')} onChange={(e) => setWrong2(e.target.value)} />
        <NikudBar inputRef={refs[activeField]} value={values[activeField]} onChange={setters[activeField]} />
        <div className="set-split">
          <select aria-label="רמת קושי לשאלה אישית" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
            <option value="easy">קל</option>
            <option value="medium">בינוני</option>
            <option value="hard">מאתגר</option>
          </select>
          <button type="submit" className="soft-btn" disabled={!ready}>שמירת שאלה</button>
        </div>
      </div>
    </form>
  );
}
